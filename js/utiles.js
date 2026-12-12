import { DB } from './calculo.js';
import { TBL, esc, fail, sb, toast, view } from './datos.js';
import { render } from './marco.js';
import { IC } from './hoy.js';
export function bajar(blob,nombre){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
export const nombreArchivo=n=>String(n||'musical').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'musical';
export let UNDO=null;
export const UNDO_ACTS={mark:['marcas','sesiones'],roldia:['marcas'],rolcolor:['marcas'],valrol:['valoraciones'],cerrar:['cierresDia'],reabrir:['cierresDia'],evgrupo:['evGrupo'],cerrarval:['cierres'],reabrirval:['cierres'],elige:['marcas','valoraciones'],apmark:['apMarcas','sesiones'],apval:['apValoraciones']};
export const UNDO_CHG={resest:['resultados'],resval:['resultados']};
export const UNDO_TXT={objeq:'Alumno quitado del trabajo',mark:'Marca cambiada',roldia:'Rol del día cambiado',rolcolor:'Carita del rol cambiada',valrol:'Valoración del rol cambiada',cerrar:'Día cerrado',reabrir:'Día reabierto',evgrupo:'Nota del evento cambiada',cerrarval:'Evaluación cerrada',reabrirval:'Evaluación reabierta',elige:'Valoración elegida',apmark:'Marca del apoyo cambiada',apval:'Valoración del apoyo cambiada',resest:'Excepción del evento cambiada',resval:'Valor de la falta cambiado'};
export const clona=x=>JSON.parse(JSON.stringify(x));
export async function conUndo(nombre,keys,fn){const antes={};keys.forEach(k=>antes[k]=clona(DB[k]));const r=await fn();if(keys.some(k=>JSON.stringify(DB[k])!==JSON.stringify(antes[k])))ofrecerUndo(nombre,antes);return r}
export function ofrecerUndo(nombre,antes){UNDO={nombre,antes};let u=document.getElementById('undo');if(!u){u=document.createElement('div');u.id='undo';u.setAttribute('role','status');document.body.appendChild(u)}
  u.innerHTML=`<span>${esc(UNDO_TXT[nombre]||'Cambio')}</span><button type="button" data-act="deshacer">${IC.undo} Deshacer</button>`;u.style.display='flex';clearTimeout(u._t);u._t=setTimeout(()=>{u.style.display='none';UNDO=null},9000)}
export async function deshacer(){
  if(!UNDO)return;const u=UNDO;UNDO=null;const el=document.getElementById('undo');if(el)el.style.display='none';
  const orden=['marcas','apMarcas','valoraciones','apValoraciones','resultados','evGrupo','cierresDia','cierres','sesiones'],keys=Object.keys(u.antes).sort((a,b)=>orden.indexOf(a)-orden.indexOf(b));
  const quitar=async k=>{const ids=new Set(u.antes[k].map(r=>r.id));for(const r of DB[k].filter(r=>!ids.has(r.id))){const {error}=await sb.from(TBL[k]).delete().eq('id',r.id);if(error)fail(error)}};
  const poner=async k=>{const ahora=new Map(DB[k].map(r=>[r.id,r]));for(const r of u.antes[k]){const x=ahora.get(r.id);if(!x){const {error}=await sb.from(TBL[k]).upsert(r);if(error)fail(error)}else if(JSON.stringify(x)!==JSON.stringify(r)){const {id,owner_id,...resto}=r;const {error}=await sb.from(TBL[k]).update(resto).eq('id',r.id);if(error)fail(error)}}};
  for(const k of keys)await quitar(k);for(const k of [...keys].reverse())await poner(k);
  keys.forEach(k=>DB[k]=clona(u.antes[k]));view.motivo=null;render();toast('Deshecho')}
