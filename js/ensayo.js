import { DB } from './calculo.js';
import { P, YO, esc, toast, view } from './datos.js';
import { render } from './marco.js';
import { estMapa } from './estado.js';
import { pdfDoc, pdfHdr, cursoTxt } from './pdf.js';
import { escenasDe, elencoDe, numerosDe, etq, nomEsc, corto, actorDe, extrasDe, exTxt, cantaTxt, CSS_ESC } from './escaleta.js';
/* =====================================================================
   Convocatoria de ensayo (a quién hay que avisar) y cambios rápidos de vestuario.
   ===================================================================== */
const alu=id=>DB.alumnos.find(a=>a.id===id);
const pjDe=id=>DB.personajes.find(q=>q.id===id);
/* Alumnos que cambian de personaje (o de extra a personaje) de una escena a la siguiente, dentro del mismo acto */
export function cambiosRapidos(p){
  const ss=escenasDe(p).filter(e=>e.tipo!=='descanso'),out=[];
  const quien=e=>{const m=new Map();
    elencoDe(e,'actua').forEach(x=>{const pj=pjDe(x.personaje_id);if(pj&&/narrador/i.test(pj.nombre))return;const a=actorDe(x,false);if(a)m.set(a.id,{a,pj:pj?pj.nombre:'—'})});
    extrasDe(e).forEach(x=>{const a=alu(x.alumno_id);if(a&&!m.has(a.id))m.set(a.id,{a,pj:'extra'})});return m};
  for(let i=0;i<ss.length-1;i++){
    if(ss[i].acto!==ss[i+1].acto)continue;
    const a=quien(ss[i]),b=quien(ss[i+1]);
    a.forEach((v,id)=>{const w=b.get(id);if(w&&w.pj!==v.pj)out.push({de:ss[i],a:ss[i+1],alumno:v.a,desde:v.pj,hacia:w.pj})});
  }
  return out;
}
const crTxt=c=>`${esc(corto(c.alumno))}: ${esc(c.desde)} → ${esc(c.hacia)}`;
export function bannerCambios(p){
  if(YO)return '';const l=cambiosRapidos(p);if(!l.length)return '';
  const por=new Map();l.forEach(c=>{(por.get(c.de.id)||por.set(c.de.id,[]).get(c.de.id)).push(c)});
  return `<details class="card noprint" style="margin-bottom:12px"><summary>⚡ ${l.length} cambio${l.length===1?'':'s'} rápido${l.length===1?'':'s'} de vestuario entre escenas seguidas</summary><div style="margin-top:8px">${[...por.values()].map(g=>`<div class="erow"><div class="enom"><b>${esc(etq(g[0].de)||'·')} → ${esc(etq(g[0].a)||'·')}</b><small>${g.map(crTxt).join(' · ')}</small></div></div>`).join('')}</div></details>`;
}
/* ---------- convocatoria ---------- */
export function convoca(p,selE,selB){
  const es=escenasDe(p).filter(e=>selE.includes(e.id)),ns=numerosDe(p).filter(n=>selB.includes(n.id));
  const act=new Map(),sinActor=[],bai=new Map(),can=new Set(),ext=new Map();let sinNombre=0;
  es.forEach(e=>{
    elencoDe(e,'actua').forEach(x=>{const pj=pjDe(x.personaje_id),a=actorDe(x,false);
      if(!a){if(pj&&!sinActor.includes(pj.nombre))sinActor.push(pj.nombre);return}
      const v=act.get(a.id)||{a,pjs:new Set()};if(pj)v.pjs.add(pj.nombre);act.set(a.id,v)});
    elencoDe(e,'baila').forEach(x=>{const a=alu(x.alumno_id);if(a)bai.set(a.id,a)});
    extrasDe(e).forEach(x=>{if(x.alumno_id){const a=alu(x.alumno_id);if(a)ext.set(a.id,a)}});
    sinNombre=Math.max(sinNombre,extrasDe(e).filter(x=>!x.alumno_id).reduce((t,x)=>t+(+x.cantidad||1),0));
  });
  ns.forEach(n=>{(n.bailarines||[]).forEach(id=>{const a=alu(id);if(a)bai.set(id,a)});const c=cantaTxt(n);if(c)can.add(c)});
  const todos=new Set([...act.keys(),...bai.keys(),...ext.keys()]);
  return {es,ns,act:[...act.values()],bai:[...bai.values()],can:[...can],ext:[...ext.values()],sinNombre,sinActor,total:todos.size};
}
const nombres=l=>l.map(a=>esc(corto(a))).join(', ');
export function convocaTxt(p,r){
  const t=[`Ensayo: ${[...r.es.map(e=>'escena '+(etq(e)||e.nombre)),...r.ns.map(n=>'baile '+n.n+' ('+n.titulo+')')].join(', ')||'—'}`];
  if(r.act.length)t.push(`Actores (${r.act.length}): ${r.act.map(v=>corto(v.a)+(v.pjs.size?' ('+[...v.pjs].join(', ')+')':'')).join(', ')}`);
  if(r.bai.length)t.push(`Bailan (${r.bai.length}): ${r.bai.map(corto).join(', ')}`);
  if(r.can.length)t.push(`Cantan: ${r.can.join(', ')}`);
  if(r.ext.length||r.sinNombre)t.push(`Extras: ${[...r.ext.map(corto),...(r.sinNombre?[r.sinNombre+' sin nombre']:[])].join(', ')}`);
  return t.join('\n');
}
export function vEnsayo(p){
  const ss=escenasDe(p).filter(e=>e.tipo!=='descanso'),ns=numerosDe(p),sE=(view.ensE||[]).filter(id=>ss.some(e=>e.id===id)),sB=(view.ensB||[]).filter(id=>ns.some(n=>n.id===id));
  if(!ss.length)return '<div class="card muted">Primero hacen falta las escenas.</div>';
  const EM=estMapa(p),chip=(act,id,l,on,t,k)=>`<button type="button" class="tw ${on?'on':''} ${EM.get(k)==='pulida'?'okc':''}" data-act="${act}" data-id="${id}" aria-pressed="${on}" title="${esc(t)}">${l}</button>`;
  const r=convoca(p,sE,sB),hay=sE.length||sB.length;
  const lista=(t,l)=>l.length?`<div class="sec-l"><span>${t}</span><small>${l.length}</small></div><div class="card"><div class="chips">${l.map(x=>`<span class="tw on">${x}</span>`).join('')}</div></div>`:'';
  return `<div class="muted" style="margin-bottom:10px">Elige las escenas o los bailes que vas a ensayar y te digo a quién hay que avisar. En verde, lo que ya está pulido.</div>
  <h4 style="margin:6px 0">Escenas</h4><div class="chips noprint">${ss.map(e=>chip('ensE',e.id,esc(etq(e)||'·'),sE.includes(e.id),nomEsc(e),'e:'+e.id)).join('')}</div>
  <h4 style="margin:10px 0 6px">Bailes y números</h4><div class="chips noprint">${ns.map(n=>chip('ensB',n.id,'♪ '+n.n,sB.includes(n.id),n.titulo,'b:'+n.id)).join('')||'<span class="muted">Todavía no hay canciones.</span>'}</div>
  <div class="row noprint" style="gap:8px;margin:12px 0"><button class="btn sm" data-act="ensnada">Quitar la selección</button>${hay?`<button class="btn gold" data-act="enscopia">Copiar el aviso</button><button class="btn" data-act="enspdf">Imprimir</button>`:''}</div>
  ${hay?`<div class="cab-lista"><div><b>${r.total}</b> <span class="muted">alumnos a convocar</span></div></div>
  ${r.sinActor.length?`<div class="chip r" style="margin-bottom:8px">Sin actor asignado: ${r.sinActor.map(esc).join(', ')}</div>`:''}
  ${lista('Actores',r.act.map(v=>esc(corto(v.a))+(v.pjs.size?` <small>(${[...v.pjs].map(esc).join(', ')})</small>`:'')))}${lista('Bailan',r.bai.map(a=>esc(corto(a))))}${lista('Cantan',r.can.map(esc))}${lista('Extras',[...r.ext.map(a=>esc(corto(a))),...(r.sinNombre?[r.sinNombre+' sin nombre']:[])])}`:`<div class="card muted">Elige al menos una escena o un baile.</div>`}`;
}
const tog=(k,id)=>{const s=new Set(view[k]||[]);s.has(id)?s.delete(id):s.add(id);view[k]=[...s];render()};
export const A_ENS={
  ensE:el=>tog('ensE',el.dataset.id),ensB:el=>tog('ensB',el.dataset.id),
  ensnada:()=>{view.ensE=[];view.ensB=[];render()},
  enscopia:async()=>{const p=P(),t=convocaTxt(p,convoca(p,view.ensE||[],view.ensB||[]));try{await navigator.clipboard.writeText(t);toast('Aviso copiado')}catch{toast('No se pudo copiar; usa Imprimir')}},
  enspdf:()=>{const p=P(),r=convoca(p,view.ensE||[],view.ensB||[]);
    const sec=(t,l)=>l.length?`<h3>${t} (${l.length})</h3><div>${l.join(', ')}</div>`:'';
    pdfDoc('Convocatoria - '+p.nombre,pdfHdr('Convocatoria de ensayo',`${esc(p.nombre)} · ${cursoTxt(p)}`)+`<p><b>${[...r.es.map(e=>'Escena '+esc(etq(e)||e.nombre)),...r.ns.map(n=>'Baile '+n.n+' · '+esc(n.titulo))].join(' · ')}</b></p>`+sec('Actores',r.act.map(v=>esc(corto(v.a))+(v.pjs.size?' ('+[...v.pjs].map(esc).join(', ')+')':'')))+sec('Bailan',r.bai.map(a=>esc(corto(a))))+sec('Cantan',r.can.map(esc))+sec('Extras',[...r.ext.map(a=>esc(corto(a))),...(r.sinNombre?[r.sinNombre+' sin nombre']:[])])+`<style>${CSS_ESC}</style>`)}
};
