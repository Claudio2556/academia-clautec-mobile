/* Academia Clautec — hub-abertura.js (exclusivo da tela inicial mobile) */
(function(){
'use strict';
window.CLAUTEC_MOBILE = true;

const $=s=>document.querySelector(s);
const folha=$('#folha'),veu=$('#veu'),btn=$('#btnFerramentas'),btnSim=$('#btnSimuladores');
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

/* Bottom sheet unificada (Simuladores = 4 itens | Ferramentas = 3 itens) */
function focaveis(){return [...folha.querySelectorAll('a,button')].filter(e=>!e.disabled);}
function renderizarFolha(modo){
  const retEnc=encodeURIComponent(PAGINA_ATUAL);
  const isSim=(modo==='simuladores');
  const titulo=isSim?'Simuladores':'Ferramentas';
  const sub=isSim?'Pratique na bancada, lavadora e multímetro':'Orçamento, contas rápidas e cronômetro';
  const itensHtml=isSim
    ? '<nav class="ferramentas">'+
        '<a href="'+BASE+'bancada-eletrica.html?retorno='+retEnc+'"><span>ϟ</span><b>Bancada Elétrica</b><small>QDC, DR, DPS e circuitos</small></a>'+
        '<a href="'+BASE+'bancada-eletrica.html?curso=lavadora&amp;retorno='+retEnc+'"><span>◎</span><b>Bancada Lavadora</b><small>Válvula, bomba e placa</small></a>'+
        '<a href="'+BASE+'menu-lavadora.html"><span>⚙</span><b>Ciclo &amp; Defeitos</b><small>Ciclo normal e defeitos</small></a>'+
        '<a href="'+BASE+'multimetro.html"><span>◉</span><b>Multímetro</b><small>Simulador de medições</small></a>'+
      '</nav>'
    : '<nav class="ferramentas cols-3">'+
        '<a href="'+BASE+'simulador-precificacao.html"><span>R$</span><b>Precificação</b><small>Orçamento e MEI</small></a>'+
        '<button type="button" data-ferramenta="calculadora"><span>▦</span><b>Calculadora</b><small>Contas rápidas</small></button>'+
        '<button type="button" data-ferramenta="cronometro"><span>◷</span><b>Cronômetro</b><small>Tempo de teste</small></button>'+
      '</nav>';

  folha.dataset.modo=modo;
  folha.innerHTML=
    '<div id="alca" class="alca" aria-hidden="true"><span></span></div>'+
    '<h2 id="folhaTitulo">'+titulo+'</h2>'+
    '<p class="folha-sub">'+sub+'</p>'+
    itensHtml+
    '<button id="btnFecharFolha" class="fechar-folha" type="button">✖&nbsp; Fechar</button>';

  const btnFechar=folha.querySelector('#btnFecharFolha');
  if(btnFechar)btnFechar.addEventListener('click',()=>fecharFolha());

  const btnCron=folha.querySelector('[data-ferramenta="cronometro"]');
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
  const btnCalc=folha.querySelector('[data-ferramenta="calculadora"]');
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
  folha.querySelectorAll('a[href*="multimetro.html"]').forEach(a=>{
    a.addEventListener('click',()=>{
      try{
        sessionStorage.setItem('multimetro_retorno_url',PAGINA_ATUAL);
        sessionStorage.setItem('multimetro_retorno_titulo',document.title.split('—')[0].trim()||'Academia Clautec');
      }catch(e){}
    });
  });
  folha.querySelectorAll('a[href*="simulador-precificacao.html"]').forEach(a=>{
    a.addEventListener('click',()=>{
      try{sessionStorage.setItem('precificacao_retorno_url',PAGINA_ATUAL);}catch(e){}
    });
  });
}

function abrirFolha(modo='ferramentas'){
  ultimoFoco=document.activeElement;
  renderizarFolha(modo);
  veu.hidden=false;folha.hidden=false;
  folha.classList.remove('fechando');
  if(btn)btn.setAttribute('aria-expanded',modo==='ferramentas'?'true':'false');
  if(btnSim)btnSim.setAttribute('aria-expanded',modo==='simuladores'?'true':'false');
  history.pushState({folha:true},'');
  requestAnimationFrame(()=>focaveis()[0]?.focus());
}
function fecharFolha(voltarHistorico=true){
  if(folha.hidden)return;
  folha.classList.add('fechando');
  if(btn)btn.setAttribute('aria-expanded','false');
  if(btnSim)btnSim.setAttribute('aria-expanded','false');
  setTimeout(()=>{folha.hidden=true;veu.hidden=true;folha.style.transform='';
    ultimoFoco?.focus?.();},220);
  if(voltarHistorico&&history.state?.folha)history.back();
}
if(btn)btn.addEventListener('click',()=>abrirFolha('ferramentas'));
if(btnSim)btnSim.addEventListener('click',()=>abrirFolha('simuladores'));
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

/* Arrastar para baixo pela alça (ou pelo topo da folha quando scrollTop === 0) */
folha.addEventListener('pointerdown',e=>{
  const naAlca=!!e.target.closest('.alca');
  if(!naAlca&&(e.target.closest('a,button')||folha.scrollTop>0))return;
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

/* Salvar retorno automático para Multímetro e Precificação nos cards da página */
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

/* Sair: modal próprio (evita bloqueio de confirm() em WebView) + retorno real aos cursos */
let modalSairVeu=null;
function criarModalSair(){
  if(modalSairVeu)return modalSairVeu;
  modalSairVeu=document.createElement('div');
  modalSairVeu.className='modal-sair-veu';
  modalSairVeu.hidden=true;
  modalSairVeu.innerHTML=
    '<div class="modal-sair" role="alertdialog" aria-modal="true" aria-labelledby="modalSairTitulo" aria-describedby="modalSairDesc">'+
      '<h3 id="modalSairTitulo">Sair da Academia Clautec?</h3>'+
      '<p id="modalSairDesc">Você pode voltar às aulas quando quiser.</p>'+
      '<div class="modal-sair-acoes">'+
        '<button type="button" class="btn-cancelar-sair" id="btnCancelarSair">Cancelar</button>'+
        '<button type="button" class="btn-confirmar-sair" id="btnConfirmarSair">✖ Sair</button>'+
      '</div>'+
    '</div>';
  document.body.appendChild(modalSairVeu);
  modalSairVeu.addEventListener('click',e=>{if(e.target===modalSairVeu)fecharModalSair();});
  modalSairVeu.querySelector('#btnCancelarSair').addEventListener('click',fecharModalSair);
  modalSairVeu.querySelector('#btnConfirmarSair').addEventListener('click',executarSaida);
  return modalSairVeu;
}
function fecharModalSair(){
  if(!modalSairVeu||modalSairVeu.hidden)return;
  modalSairVeu.hidden=true;
  ultimoFoco?.focus?.();
}
function abrirModalSair(){
  ultimoFoco=document.activeElement;
  const m=criarModalSair();
  m.hidden=false;
  requestAnimationFrame(()=>m.querySelector('#btnCancelarSair')?.focus());
}
function executarSaida(){
  fecharModalSair();
  if(folha&&!folha.hidden){
    folha.hidden=true;
    if(veu)veu.hidden=true;
    if(btn)btn.setAttribute('aria-expanded','false');
    if(history.state?.folha)history.replaceState(null,'');
  }
  if(window.Android && typeof window.Android.sair==='function'){
    window.Android.sair();
    return;
  }
  try{window.close();}catch(e){}
  const urlInicio=BASE+'index.html';
  setTimeout(()=>{
    document.body.innerHTML=
      '<main style="min-height:100dvh;display:grid;place-items:center;text-align:center;padding:24px;font-family:system-ui;background:#161c26;color:#eef2f7"><div><div style="font-size:44px;margin-bottom:8px">👋</div><h1 style="font-size:22px;letter-spacing:0;margin:0 0 10px">Até a próxima aula.</h1><p style="color:#9aa7b8;font-size:14px;margin:0 0 20px">Use o botão Voltar (◀) ou Home do celular para fechar o aplicativo.</p><a href="'+urlInicio+'" style="display:inline-block;padding:13px 22px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-weight:700;text-decoration:none">⬅ Voltar aos cursos</a></div></main>';
  },250);
}
document.addEventListener('keydown',e=>{
  if(modalSairVeu&&!modalSairVeu.hidden&&(['Escape','BrowserBack','GoBack'].includes(e.key)||e.keyCode===10009)){
    e.preventDefault();fecharModalSair();
  }
});
const btnSair=$('#btnSair');
const btnSairFolha=$('#btnSairFolha');
if(btnSair)btnSair.addEventListener('click',abrirModalSair);
if(btnSairFolha)btnSairFolha.addEventListener('click',abrirModalSair);
})();
