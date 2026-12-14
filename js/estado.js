import { DB } from './calculo.js';
import { elementos, estadoEl, sesionesHechas, fechasTrabajo, estTaller } from './planifica.js';
import { numerosDe } from './escaleta.js';
import { objDe } from './escenografia.js';
/* =====================================================================
   Lenguaje de estados de toda la app (un solo sitio):
   · sin tocar  → neutro
   · a medias   → ámbar    (se ha trabajado, aún no está pulido)
   · cubierto   → verde    (pulido, conseguido o completo)
   ===================================================================== */
/** Estado de cada escena, baile, pase y presentación por clave («e:…», «b:…», «p:…», «r:…»): sin | medias | pulida | repasar | no */
export function estMapa(p){
  const h=sesionesHechas(p),f=fechasTrabajo(p),m=new Map();
  elementos(p).forEach(el=>m.set(el.k,estadoEl(el,h,f).est));
  return m;
}
/** Clase de color para un estado: ok (verde), med (ámbar) o '' */
export const clsEst=est=>est==='pulida'?'ok':est==='medias'||est==='repasar'?'med':'';
/** Escenografía y atrezo de una escena: cuántos objetos lleva y cuántos están conseguidos */
export function escenoDe(e){
  const l=DB.items.filter(i=>i.escena_id===e.id&&(i.tipo==='escenografia'||i.tipo==='atrezo'));
  return {tot:l.length,ok:l.filter(i=>{const o=objDe(i);return o&&o.tengo}).length};
}
/** Escenografía de la escena toda conseguida (y con algo que conseguir) */
export const escenoCompleta=e=>{const c=escenoDe(e);return c.tot>0&&c.ok===c.tot};
/** Escena «con todo»: pulida, sus bailes pulidos y su escenografía conseguida */
export function escenaCompleta(p,e,m){
  if(m.get('e:'+e.id)!=='pulida')return false;
  if(!numerosDe(p).filter(x=>x.escena_id===e.id).every(x=>m.get('b:'+x.id)==='pulida'))return false;
  const c=escenoDe(e);return c.ok===c.tot;
}
/** Estado de un objeto de taller (sin | medias | pulida) con la misma gramática */
export const estObjTaller=(o,hechas)=>estTaller(o,hechas).est;
/** Marca de una escena pulida: «todo» si ya tiene también sus bailes y su escenografía; «pend» si solo le falta escenografía */
export function marcaEsc(p,e,m){
  if(e.tipo==='descanso'||m.get('e:'+e.id)!=='pulida')return '';
  if(escenaCompleta(p,e,m))return 'todo';
  const c=escenoDe(e);return c.tot>0&&c.ok<c.tot?'pend':'';
}
