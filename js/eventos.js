import { P, auth, view } from './datos.js';
import { render } from './marco.js';
import { set_stripLeft, set_stripN } from './hoy.js';
import { pintaBuscar } from './fichas.js';
import { A } from './acciones.js';
import { C } from './cambios.js';
import { F } from './formularios.js';
import { UNDO, UNDO_ACTS, UNDO_CHG, conUndo, deshacer } from './utiles.js';
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||!A[el.dataset.act])return;if(el.tagName==='A')e.preventDefault();const n=el.dataset.act,ks=UNDO_ACTS[n];if(ks)conUndo(n,ks,()=>A[n](el,e));else A[n](el,e)});
document.addEventListener('change',e=>{const el=e.target.closest('[data-chg]');if(!el||!C[el.dataset.chg])return;const n=el.dataset.chg,ks=UNDO_CHG[n];if(ks)conUndo(n,ks,()=>C[n](el));else C[n](el)});
document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();F[f.dataset.form](Object.fromEntries(new FormData(f)),f)});
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&String(e.key).toLowerCase()==='k'&&auth.user&&P()){e.preventDefault();view.buscar=true;render();return}
  if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&String(e.key).toLowerCase()==='z'&&UNDO&&!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName||'')){e.preventDefault();deshacer();return}
  if(e.key==='Escape'&&(view.panel||view.nota||view.buscar||view.motivo||view.hoja||view.pulir)){view.pulir=null;view.panel=null;view.nota=null;view.buscar=false;view.motivo=null;view.hoja=false;render()}
  if(e.key==='Enter'&&e.target&&e.target.id==='qalumno'){e.preventDefault();const b=document.querySelector('#bres button');if(b)b.click()}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='qalumno')pintaBuscar(e.target.value)});
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.id==='stripwin'){set_stripLeft(t.scrollLeft);set_stripN(t.children.length)}},true);
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)){
  const habia=!!navigator.serviceWorker.controller;let recarga=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(habia&&!recarga){recarga=true;location.reload();}});   // versión nueva: recarga una vez para no mezclar archivos viejos y nuevos
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{}));
}
