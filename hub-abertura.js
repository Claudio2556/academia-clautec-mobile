/* Academia Clautec — hub-abertura.js (exclusivo da tela inicial mobile) */
(function(){
'use strict';
window.CLAUTEC_MOBILE = true;

const $=s=>document.querySelector(s);
const folha=$('#folha'),veu=$('#veu'),btn=$('#btnFerramentas');
let ultimoFoco=null,arrasto=null;
const BASE=location.pathname.indexOf('/cursos/')!==-1?'../../':'./';
const PAGINA_ATUAL=(function(){
  const p=location.pathname.replace(/\\/g,'/');
  const idx=p.indexOf('/cursos/');
  if(idx!==-1)return p.slice(idx+1);
  return p.split('/').pop()||'index.html';
})();

/* Service Worker: mantém manifest/offline existentes */
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  window.addEventListener('load',()=>navigator.serviceWorker.register(BASE+'sw.js').catch(()=>{}));
}

/* Instalação PWA */
let promptInstalar=null;const btnInstalar=$('#btnInstalar');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstalar=e;if(btnInstalar)btnInstalar.hidden=false;});
if(btnInstalar){
  btnInstalar.addEventListener('click',async()=>{
    if(!promptInstalar)return;
    promptInstalar.prompt();
    await promptInstalar.userChoice;
    promptInstalar=null;
    btnInstalar.hidden=true;
  });
}

/* Bottom sheet */
function focaveis(){return [...folha.querySelectorAll('a,button')].filter(e=>!e.disabled);}
function abrirFolha(){
  ultimoFoco=document.activeElement;veu.hidden=false;folha.hidden=false;
  folha.classList.remove('fechando');btn.setAttribute('aria-expanded','true');
  history.pushState({folha:true},'');
  requestAnimationFrame(()=>focaveis()[0]?.focus());
}
function fecharFolha(voltarHistorico=true){
  if(folha.hidden)return;
  folha.classList.add('fechando');btn.setAttribute('aria-expanded','false');
  setTimeout(()=>{folha.hidden=true;veu.hidden=true;folha.style.transform='';
    ultimoFoco?.focus?.();},220);
  if(voltarHistorico&&history.state?.folha)history.back();
}
btn.addEventListener('click',abrirFolha);
const btnSim=$('#btnSimuladores');
if(btnSim)btnSim.addEventListener('click',abrirFolha);
veu.addEventListener('click',()=>fecharFolha());
window.addEventListener('popstate',()=>{if(!folha.hidden)fecharFolha(false);});

document.addEventListener('keydown',e=>{
  if(folha.hidden)return;
  if(['Escape','BrowserBack','GoBack'].includes(e.key)||e.keyCode===10009){e.preventDefault();fecharFolha();}
  if(e.key==='Tab'){
    const f=focaveis(),i=f.indexOf(document.activeElement);
    if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus();}
    else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}
  }
  if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){
    const f=focaveis(),i=f.indexOf(document.activeElement);if(i<0)return;e.preventDefault();
    const passo=(e.key==='ArrowDown'||e.key==='ArrowRight')?1:-1;
    f[(i+passo+f.length)%f.length].focus();
  }
});

/* Arrastar para baixo pela alça (ou pelo topo da folha) */
folha.addEventListener('pointerdown',e=>{
  if(e.target.closest('a,button')&&!e.target.closest('.alca'))return;
  arrasto={y:e.clientY,dy:0};folha.setPointerCapture?.(e.pointerId);folha.style.transition='none';
});
folha.addEventListener('pointermove',e=>{
  if(!arrasto)return;
  arrasto.dy=Math.max(0,e.clientY-arrasto.y);
  folha.style.transform=`translate(-50%,${arrasto.dy}px)`;
});
function fimArrasto(){
  if(!arrasto)return;
  const fechar=arrasto.dy>90;
  arrasto=null;
  folha.style.transition='';folha.style.transform='';
  if(fechar)fecharFolha();
}
folha.addEventListener('pointerup',fimArrasto);
folha.addEventListener('pointercancel',fimArrasto);

/* Ferramentas reais da plataforma (ClautecArena + ClautecCalc + retorno seguro) */
const btnCron=$('[data-ferramenta="cronometro"]');
if(btnCron){
  btnCron.addEventListener('click',()=>{
    fecharFolha();
    setTimeout(()=>{
      if(window.ClautecArena && typeof window.ClautecArena.alternar==='function'){
        window.ClautecArena.alternar(true);
      }
    },230);
  });
}

const btnCalc=$('[data-ferramenta="calculadora"]');
if(btnCalc){
  btnCalc.addEventListener('click',()=>{
    fecharFolha();
    setTimeout(()=>{
      if(window.ClautecCalc && typeof window.ClautecCalc.abrir==='function'){
        window.ClautecCalc.abrir();
      }
    },230);
  });
}

/* Salvar retorno automático para Multímetro e Precificação em qualquer tela */
document.querySelectorAll('a[href*="multimetro.html"]').forEach(a=>{
  a.addEventListener('click',()=>{
    try{
      sessionStorage.setItem('multimetro_retorno_url',PAGINA_ATUAL);
      sessionStorage.setItem('multimetro_retorno_titulo',document.title.split('—')[0].trim()||'Academia Clautec');
    }catch(e){}
  });
});

document.querySelectorAll('a[href*="simulador-precificacao.html"]').forEach(a=>{
  a.addEventListener('click',()=>{
    try{
      sessionStorage.setItem('precificacao_retorno_url',PAGINA_ATUAL);
    }catch(e){}
  });
});

/* Sair: confirmação evita toque acidental; em PWA standalone tenta fechar */
function sair(){
  if(!confirm('Sair da Academia Clautec?'))return;
  if(window.Android && typeof window.Android.sair==='function'){
    window.Android.sair();
    return;
  }
  try{window.close();}catch(e){}
  setTimeout(()=>{
    document.body.innerHTML=
      '<main style="min-height:100dvh;display:grid;place-items:center;text-align:center;padding:24px;font-family:system-ui;background:#161c26;color:#eef2f7"><div><div style="font-size:44px;margin-bottom:8px">👋</div><h1 style="font-size:22px;letter-spacing:0;margin:0 0 10px">Até a próxima aula.</h1><p style="color:#9aa7b8;font-size:14px;margin:0 0 20px">Use o botão Voltar (◀) ou Home do celular para fechar o aplicativo.</p><button onclick="location.reload()" style="padding:13px 22px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-weight:700;cursor:pointer">⬅ Voltar aos cursos</button></div></main>';
  },250);
}
$('#btnSair').addEventListener('click',sair);
$('#btnSairFolha').addEventListener('click',sair);
})();
