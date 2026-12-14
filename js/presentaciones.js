import { DB } from './calculo.js';
import { sb, TBL, TOKEN, ES_JEFE, uid, hoy } from './datos.js';
/* =====================================================================
   Presentaciones: lo que dicen los presentadores y también se ensaya.
   · El musical completo tiene 4 fijas: presentación del Acto I (antes del prólogo), cierre del Acto I,
     presentación del Acto II y despedida del musical.
   · Cada actuación con escenas sueltas tiene las suyas: presentación y despedida de esa actuación.
   Se ensayan como una escena más (diario, sesiones previstas, «pulida»). Por defecto, 3 sesiones.
   ===================================================================== */
export const PRES_SES=3;
/** clave → [nombre, acto, posición (0 = al empezar el acto, 1 = al terminarlo), explicación] */
export const PRES_MUS={
  a1:['Presentación del Acto I',1,0,'Antes del Prólogo: empieza el musical'],
  a1c:['Cierre del Acto I',1,1,'Al terminar el Acto I, antes del descanso'],
  a2:['Presentación del Acto II',2,0,'Al volver del descanso'],
  fin:['Despedida del musical',2,1,'Al terminar el musical']
};
const PRES_EV={pres:'Presentación',desp:'Despedida'};
const ORDEN=['a1','a1c','a2','fin','pres','desp'];
const ord=(a,b)=>ORDEN.indexOf(a.clave)-ORDEN.indexOf(b.clave);
export const presDe=p=>DB.presentaciones.filter(x=>x.proyecto_id===p.id);
/** Las 4 del musical completo, en orden */
export const presMusical=p=>presDe(p).filter(x=>!x.evento_id).sort(ord);
/** Las 2 de una actuación con escenas sueltas */
export const presEvento=(p,ev)=>presDe(p).filter(x=>ev&&x.evento_id===ev.id).sort(ord);
export const nombrePres=x=>{
  if(!x.evento_id)return (PRES_MUS[x.clave]||[x.nombre||'Presentación'])[0];
  const ev=DB.eventos.find(e=>e.id===x.evento_id);
  return (PRES_EV[x.clave]||'Presentación')+(ev?' · '+ev.nombre:'');
};
export const textoPres=x=>x.evento_id?'Texto propio de esta actuación':(PRES_MUS[x.clave]||[])[3]||'';
/** La actuación sigue por delante (o aún no tiene fecha) */
export const evVivo=ev=>!!ev&&(!ev.fecha||ev.fecha>=hoy());
let sinTabla=false;
/** Crea las que falten: las 4 del musical y las 2 de cada actuación con escenas sueltas. Silencioso si aún no existe la tabla. */
export async function aseguraPres(proy){
  if(TOKEN||!ES_JEFE||sinTabla)return false;
  const filas=[];
  (proy?[proy]:DB.proyectos).forEach(p=>{
    const hay=new Set(presDe(p).map(x=>(x.evento_id||'')+':'+x.clave));
    Object.keys(PRES_MUS).forEach((c,i)=>{if(!hay.has(':'+c))filas.push({id:uid(),proyecto_id:p.id,evento_id:null,clave:c,nombre:PRES_MUS[c][0],orden:i,ensayo:'',sesiones:PRES_SES})});
    DB.eventos.filter(e=>e.proyecto_id===p.id&&Array.isArray(e.repertorio)).forEach(e=>Object.keys(PRES_EV).forEach((c,i)=>{if(!hay.has(e.id+':'+c))filas.push({id:uid(),proyecto_id:p.id,evento_id:e.id,clave:c,nombre:PRES_EV[c],orden:i,ensayo:'',sesiones:PRES_SES})}));
  });
  if(!filas.length)return false;
  const {error}=await sb.from(TBL.presentaciones).insert(filas);
  if(error){if(/presentaciones|relation|does not exist|42P01|PGRST205/i.test(error.message||error.code||''))sinTabla=true;return false}
  DB.presentaciones.push(...filas);return true;
}
