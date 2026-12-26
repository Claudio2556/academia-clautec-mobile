/* interruptor-simples-modulo.js — Interruptor simples de embutir (tecla basculante)
   Fiel à foto: suporte vertical branco com furos de fixação, módulo central,
   tecla basculante e terminais laterais. CSS escopado em .int-simples-modulo.
   Uso: InterruptorSimplesModulo.montarInterruptorSVG({width,height,onToggle,onHotspotClick,canInteract})
   Retorna {group, svg, syncEstado({ligado})} */
(function(root){'use strict';var NS='http://www.w3.org/2000/svg',css=false;
var CSS=['.int-simples-modulo .int-svg{width:100%;height:100%;display:block;overflow:visible}',
'.int-simples-modulo .hotspot{cursor:pointer;transition:filter .14s ease}',
'.int-simples-modulo .hotspot:hover{filter:drop-shadow(0 0 7px rgba(56,189,248,.92))}',
'.int-simples-modulo #intTecla{transition:transform .16s ease;transform-origin:165px 280px}',
'.int-simples-modulo #intIndicador{transition:opacity .16s ease}'].join('\n');
var INNER=[
'<defs>',
'<linearGradient id="intPlate" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#cfd2d4"/><stop offset="22%" stop-color="#f4f5f5"/><stop offset="58%" stop-color="#e3e5e6"/><stop offset="100%" stop-color="#b9bcbe"/></linearGradient>',
'<linearGradient id="intBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#c9ccce"/><stop offset="35%" stop-color="#f7f8f8"/><stop offset="100%" stop-color="#c2c5c7"/></linearGradient>',
'<linearGradient id="intTeclaG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d7d9da"/><stop offset="30%" stop-color="#ffffff"/><stop offset="72%" stop-color="#eceeee"/><stop offset="100%" stop-color="#c6c9cb"/></linearGradient>',
'<filter id="intShadow" x="-20%" y="-10%" width="140%" height="125%"><feDropShadow dx="2" dy="6" stdDeviation="5" flood-color="#020617" flood-opacity=".45"/></filter>',
'</defs>',
'<g filter="url(#intShadow)">',
/* terminais laterais esquerdos */
'<g class="hotspot" data-pin="TERMINAIS" data-info="Terminais do interruptor simples: fase entra em um borne e o retorno da lâmpada sai no outro. Nunca ligar neutro no interruptor.">',
'<rect x="62" y="238" width="42" height="16" rx="3" fill="#9aa0a3" stroke="#6f7578"/><rect x="62" y="272" width="42" height="16" rx="3" fill="#9aa0a3" stroke="#6f7578"/><rect x="62" y="306" width="42" height="16" rx="3" fill="#9aa0a3" stroke="#6f7578"/>',
'<circle cx="76" cy="246" r="5" fill="#e8e9e9" stroke="#6f7578"/><circle cx="76" cy="314" r="5" fill="#e8e9e9" stroke="#6f7578"/></g>',
/* suporte vertical */
'<path d="M118 18 h84 l10 34 v456 l-10 34 h-84 l-10 -34 V52 Z" fill="url(#intPlate)" stroke="#a9adb0" stroke-width="2"/>',
'<rect x="128" y="34" width="64" height="492" rx="8" fill="none" stroke="#c4c7c9" stroke-width="2"/>',
/* furos fixação */
'<g fill="#f8f9f9" stroke="#9ea3a6" stroke-width="2"><rect x="143" y="48" width="34" height="13" rx="6"/><circle cx="160" cy="112" r="7"/><circle cx="160" cy="448" r="7"/><rect x="143" y="499" width="34" height="13" rx="6"/></g>',
/* corpo módulo */
'<rect x="104" y="168" width="122" height="224" rx="14" fill="url(#intBody)" stroke="#aeb2b5" stroke-width="2"/>',
'<rect x="116" y="180" width="98" height="200" rx="10" fill="#dfe1e2" stroke="#b7bbbd"/>',
/* tecla */
'<g class="hotspot" data-pin="TECLA" data-info="Tecla basculante do interruptor simples: para cima liga, para baixo desliga. Clique para alternar.">',
'<g id="intTecla"><path d="M126 196 q39 -14 78 0 v168 q-39 14 -78 0 Z" fill="url(#intTeclaG)" stroke="#b4b8ba" stroke-width="2"/>',
'<path d="M132 210 q33 -10 66 0" fill="none" stroke="#ffffff" stroke-width="5" opacity=".8"/>',
'<circle id="intIndicador" cx="165" cy="222" r="6" fill="#43d68a" opacity="0"/></g></g>',
'</g>'].join('\n');
function styles(){if(css)return;var s=document.createElement('style');s.id='int-simples-modulo-style';s.textContent=CSS;document.head.appendChild(s);css=true;}
function el(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e;}
function montar(opts){opts=opts||{};styles();
var wrap=el('g',{'class':'int-simples-modulo'});
var svg=el('svg',{'class':'int-svg',x:0,y:0,width:opts.width||120,height:opts.height||224,viewBox:'0 0 300 560',preserveAspectRatio:'xMidYMid meet'});
svg.innerHTML=INNER;
svg.querySelectorAll('.hotspot').forEach(function(h){h.addEventListener('click',function(e){
if(typeof opts.canInteract==='function'&&!opts.canInteract())return;
var pin=h.getAttribute('data-pin'),info=h.getAttribute('data-info');
if(pin==='TECLA'&&typeof opts.onToggle==='function'){e.stopPropagation();opts.onToggle();}
else if(typeof opts.onHotspotClick==='function'){e.stopPropagation();opts.onHotspotClick(pin,info,e);}});});
var tecla=svg.querySelector('#intTecla'),ind=svg.querySelector('#intIndicador');
function syncEstado(st){var ligado=!!(st&&st.ligado);
tecla.style.transform=ligado?'perspective(300px) rotateX(-9deg)':'perspective(300px) rotateX(9deg)';
ind.setAttribute('opacity',ligado?'1':'0');}
syncEstado({ligado:false});wrap.appendChild(svg);
return{group:wrap,svg:svg,syncEstado:syncEstado};}
root.InterruptorSimplesModulo={montarInterruptorSVG:montar};
})(typeof window!=='undefined'?window:globalThis);
