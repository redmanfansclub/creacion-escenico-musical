import { DB } from './calculo.js';
import { P, esc, view } from './datos.js';
import { render } from './marco.js';
import { escenasDe, elencoDe, itemsDe, etq, nomEsc, corto, actorDe, microDe, micChip, esMano, pistaHtml, numerosDe, exTxt, nExtras, microsOn } from './escaleta.js';
import { cambiosRapidos } from './ensayo.js';
import { chipDe } from './planifica.js';
/* =====================================================================
   Modo función: la escena actual y la siguiente, con letra grande, para llevarlo en el móvil
   entre bambalinas o en cabina. Solo se lee. Funciona sin conexión (todo está ya en el dispositivo).
   ===================================================================== */
const KEY=p=>'cem_fun_'+p.id;
let _wake=null;
const pideWake=async()=>{try{if(navigator.wakeLock&&!_wake){_wake=await navigator.wakeLock.request('screen');_wake.addEventListener('release',()=>{_wake=null})}}catch{}};
const sueltaWake=()=>{try{_wake&&_wake.release()}catch{}_wake=null};
const lista=p=>escenasDe(p).filter(e=>e.tipo!=='descanso');
const bloque=(t,h,cls='')=>h?`<div class="fn-b ${cls}"><div class="fn-t">${t}</div>${h}</div>`:'';
const txt=s=>esc(s).replace(/\n/g,'<br>');
export function vFuncion(p){
  const ss=lista(p);
  if(!ss.length)return `<div class="fn"><div class="fn-bar"><button class="fn-x" data-act="funsalir">← Salir</button></div><div class="card" style="margin:16px">Todavía no hay escenas.</div></div>`;
  const i=Math.max(0,Math.min(ss.length-1,+view.fun||0)),e=ss[i],sig=ss[i+1],nums=numerosDe(p).filter(x=>x.escena_id===e.id);
  const mic=microsOn(p)?elencoDe(e,'actua').map(x=>({m:String(microDe(x)).trim(),n:(DB.personajes.find(q=>q.id===x.personaje_id)||{}).nombre||corto(actorDe(x,false)),a:corto(actorDe(x,false))})).filter(x=>x.m).sort((a,b)=>(esMano(a.m)-esMano(b.m))||((+a.m.replace(/\D/g,'')||99)-(+b.m.replace(/\D/g,'')||99))):[];
  const cr=cambiosRapidos(p).filter(c=>c.de.id===e.id);
  const it=t=>itemsDe(e,t).map(x=>esc(x.texto)+((+x.cantidad||1)>1?' <b>×'+x.cantidad+'</b>':'')).join(' · ');
  const act=elencoDe(e,'actua').map(x=>{const pj=DB.personajes.find(q=>q.id===x.personaje_id),a=actorDe(x,false);return esc(pj?pj.nombre:corto(a))+(pj&&a?` <small>(${esc(corto(a))})</small>`:'')}).join(', ');
  const nx=sig?`<div class="fn-sig"><div class="fn-t">Siguiente</div><b>${esc(nomEsc(sig))}</b>${sig.pie_entrada?`<div class="fn-m">Entra: ${txt(sig.pie_entrada)}</div>`:''}${itemsDe(sig).length?`<div class="fn-m">Material: ${itemsDe(sig).map(x=>esc(x.texto)).join(' · ')}</div>`:''}</div>`:`<div class="fn-sig"><div class="fn-t">Siguiente</div><b>Fin del musical</b></div>`;
  return `<div class="fn"><div class="fn-bar"><button class="fn-x" data-act="funsalir">← Salir</button><span class="fn-c">${i+1} / ${ss.length}</span><select class="fn-sel" data-chg="funir" aria-label="Ir a la escena">${ss.map((x,k)=>`<option value="${k}" ${k===i?'selected':''}>${esc(nomEsc(x))}</option>`).join('')}</select></div>
  <div class="fn-cuerpo"><div class="fn-h"><span class="fn-n">${esc(etq(e)||'·')}</span><h1>${esc(e.nombre||'')}</h1>${chipDe(p,'escenas',e)}</div>
  ${bloque('Entra',e.pie_entrada?txt(e.pie_entrada):'','fn-pie')}
  ${bloque('Pistas',nums.map(x=>pistaHtml(x,x.n)).join(''),'fn-pistas')}
  ${bloque('Luces y sonido',[e.luces?'<div><span class="mut">Luces:</span> '+txt(e.luces)+'</div>':'',e.efectos?'<div><span class="mut">Efectos:</span> '+txt(e.efectos)+'</div>':'',e.audio?'<div><span class="mut">Audio:</span> '+txt(e.audio)+'</div>':'',e.ambiente?'<div><span class="mut">Ambiente:</span> '+txt(e.ambiente)+'</div>':''].join(''))}
  ${bloque('Micros',mic.map(x=>`<div>${micChip(x.m)}${esc(x.n)}${x.a&&x.a!==x.n?` <small>(${esc(x.a)})</small>`:''}</div>`).join('')+(e.mic_mano?`<div class="mut">Mano: ${esc(e.mic_mano)}</div>`:''))}
  ${bloque('En escena',act)}${bloque('Extras',nExtras(e)?exTxt(e):'')}
  ${bloque('Escenografía',it('escenografia'))}${bloque('Atrezo',it('atrezo'))}${bloque('Vestuario',it('vestuario'))}
  ${bloque('Cambios rápidos',cr.map(c=>`<div>${esc(corto(c.alumno))}: ${esc(c.desde)} → ${esc(c.hacia)}</div>`).join(''),'fn-aviso')}
  ${bloque('Sale',e.pie_salida?txt(e.pie_salida):'','fn-pie')}${nx}</div>
  <div class="fn-nav"><button class="btn fn-b1" data-act="funmueve" data-d="-1" ${i===0?'disabled':''}>◀ Anterior</button><button class="btn gold fn-b2" data-act="funmueve" data-d="1" ${i===ss.length-1?'disabled':''}>Siguiente ▶</button></div></div>`;
}
const va=i=>{const p=P();view.fun=i;try{localStorage.setItem(KEY(p),String(i))}catch{}render();window.scrollTo(0,0)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&view.fun!==null&&view.fun!==undefined)pideWake()});
export const A_FUN={
  funabre:()=>{const p=P();let i=0;try{i=+localStorage.getItem(KEY(p))||0}catch{}pideWake();va(Math.min(i,Math.max(0,lista(p).length-1)))},
  funsalir:()=>{view.fun=null;sueltaWake();render()},
  funmueve:el=>{const p=P(),n=lista(p).length;va(Math.max(0,Math.min(n-1,(+view.fun||0)+(+el.dataset.d))))}
};
export const C_FUN={funir:el=>va(Math.max(0,+el.value||0))};
