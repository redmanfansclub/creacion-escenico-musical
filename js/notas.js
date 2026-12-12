import { DB, apVal, colorDeNota, evCerrada, notaDe } from './calculo.js';
import { P, YO, esMio, fail, sb, toast, uid, view } from './datos.js';
import { render } from './marco.js';
/* =====================================================================
   Notas numéricas de 0 a 10 (enteras) de los roles y de las actuaciones de grupo.
   El color de siempre se guarda como reflejo de la nota (≥9 verde, ≥7 lima, ≥5 amarillo, ≥3 naranja, el resto rojo).
   ===================================================================== */
const parse=v=>{const s=String(v??'').trim().replace(',','.');if(s==='')return '';const n=Number(s);return Number.isFinite(n)?Math.max(0,Math.min(10,Math.round(n))):NaN};
const bajo=c=>c==='naranja'||c==='rojo';
export const C_NOT={
  /* nota de un rol en una evaluación (profesor de música) */
  notarol:async el=>{const p=P(),e=+el.dataset.e,aid=el.dataset.a,rid=el.dataset.r,alv=DB.alumnos.find(x=>x.id===aid);
    if(alv&&!esMio(DB.grupos.find(g=>g.id===alv.grupo_id))){toast('La nota de rol la pone el profesor de ese grupo.');return render()}
    if(alv&&evCerrada(p,e,alv.grupo_id)){toast('Evaluación cerrada: pulsa Reabrir para cambiar una nota.');return render()}
    const n=parse(el.value),cur=DB.valoraciones.find(v=>v.alumno_id===aid&&v.rol_id===rid&&Number(v.evaluacion)===e);
    if(Number.isNaN(n))return render();
    if(n===''){if(cur){DB.valoraciones=DB.valoraciones.filter(v=>v!==cur);render();const {error}=await sb.from('pe_valoraciones').delete().eq('id',cur.id);if(error)fail(error)}return render()}
    const c=colorDeNota(n),nn=bajo(c),eraNn=!!cur&&bajo(cur.color);
    const row={id:cur?cur.id:uid(),proyecto_id:p.id,alumno_id:aid,rol_id:rid,evaluacion:e,color:c,nota:n,motivos:nn?(eraNn&&Array.isArray(cur.motivos)?cur.motivos:[]):null,comentario:cur?(cur.comentario||''):''};
    if(cur&&cur.elige_ap!==undefined)row.elige_ap=cur.elige_ap;
    DB.valoraciones=DB.valoraciones.filter(v=>v!==cur);DB.valoraciones.push(row);if(nn&&!eraNn)view.motivo={kind:'val',mid:row.id};render();
    const {error}=await sb.from('pe_valoraciones').upsert(row,{onConflict:'alumno_id,rol_id,evaluacion'});if(error)fail(error)},
  /* nota de un rol de teatro (profesora de apoyo de lengua) */
  notaap:async el=>{const p=P(),e=+el.dataset.e,aid=el.dataset.a,rid=el.dataset.r,n=parse(el.value),ex=apVal(aid,rid,e);
    if(Number.isNaN(n))return render();
    if(n===''){if(ex){DB.apValoraciones=DB.apValoraciones.filter(x=>x!==ex);render();const {error}=await sb.from('pe_ap_valoraciones').delete().eq('id',ex.id);if(error)fail(error)}return render()}
    const c=colorDeNota(n),nn=bajo(c),eraNn=!!ex&&bajo(ex.color);
    const row={id:ex?ex.id:uid(),proyecto_id:p.id,alumno_id:aid,rol_id:rid,evaluacion:e,prof_id:YO?YO.id:null,color:c,nota:n,motivos:nn?(eraNn&&Array.isArray(ex.motivos)?ex.motivos:[]):null,comentario:ex?(ex.comentario||''):''};
    DB.apValoraciones=DB.apValoraciones.filter(x=>x!==ex);DB.apValoraciones.push(row);if(nn&&!eraNn)view.motivo={kind:'apv',mid:row.id};render();
    const {error}=await sb.from('pe_ap_valoraciones').upsert(row,{onConflict:'alumno_id,rol_id,evaluacion,prof_id'});if(error)fail(error)},
  /* nota de grupo de una actuación: se escribe en cualquier alumno y vale para todo su grupo */
  notagrupo:async el=>{const p=P(),eid=el.dataset.ev,gid=el.dataset.g,n=parse(el.value),ex=DB.evGrupo.find(x=>x.evento_id===eid&&x.grupo_id===gid);
    if(YO&&!esMio(DB.grupos.find(g=>g.id===gid))){toast('Esa nota la pone el profesor del grupo.');return render()}
    const ev=DB.eventos.find(x=>x.id===eid);if(ev&&DB.alumnos.some(a=>a.grupo_id===gid&&evCerrada(p,Number(ev.evaluacion),gid))){toast('Evaluación cerrada: pulsa Reabrir para cambiar la nota.');return render()}
    if(Number.isNaN(n))return render();
    if(n===''){if(ex){DB.evGrupo=DB.evGrupo.filter(x=>x!==ex);render();const {error}=await sb.from('pe_ev_grupo').delete().eq('id',ex.id);if(error)fail(error)}return render()}
    const row={id:ex?ex.id:uid(),proyecto_id:p.id,evento_id:eid,grupo_id:gid,color:colorDeNota(n),nota:n};
    DB.evGrupo=DB.evGrupo.filter(x=>x!==ex);DB.evGrupo.push(row);render();
    const {error}=await sb.from('pe_ev_grupo').upsert(row,{onConflict:'evento_id,grupo_id'});if(error)fail(error)},
  /* motivo escrito de una excepción (falta justificada o penalizado) */
  resmot:async el=>{const x=DB.resultados.find(q=>q.id===el.dataset.id);if(!x)return;x.motivo=el.value.trim();render();const {error}=await sb.from('pe_resultados').update({motivo:x.motivo}).eq('id',x.id);if(error)fail(error)}
};
export const A_NOT={
  /* el jefe iguala la nota de actuación de todos los grupos a la suya */
  actigualar:async el=>{const p=P(),eid=el.dataset.ev,n=Number(el.dataset.n);if(YO||!Number.isFinite(n))return;
    for(const g of DB.grupos.filter(x=>x.proyecto_id===p.id)){const ex=DB.evGrupo.find(x=>x.evento_id===eid&&x.grupo_id===g.id);if(ex&&Number(ex.nota)===n)continue;
      if(!DB.alumnos.some(a=>a.grupo_id===g.id))continue;
      const row={id:ex?ex.id:uid(),proyecto_id:p.id,evento_id:eid,grupo_id:g.id,color:colorDeNota(n),nota:n};
      DB.evGrupo=DB.evGrupo.filter(x=>x!==ex);DB.evGrupo.push(row);const {error}=await sb.from('pe_ev_grupo').upsert(row,{onConflict:'evento_id,grupo_id'});if(error)fail(error)}
    toast('Misma nota en todos los grupos');render()},
  /* atajos de la falta justificada: nota del grupo, la mitad o el 70 % */
  resatajo:async el=>{const p=P(),x=DB.resultados.find(q=>q.id===el.dataset.id);if(!x)return;const a=DB.alumnos.find(z=>z.id===x.alumno_id),gr=a&&DB.evGrupo.find(q=>q.evento_id===x.evento_id&&q.grupo_id===a.grupo_id),g=notaDe(p,gr);
    if(g===null)return toast('Primero pon la nota del grupo.');
    const v=Math.round((el.dataset.k==='mitad'?g/2:el.dataset.k==='70'?g*0.7:g)*10)/10;x.valor_manual=v;render();
    const {error}=await sb.from('pe_resultados').update({valor_manual:v}).eq('id',x.id);if(error)fail(error)},
  rolopen:el=>{const s=new Set(view.rolOpen||[]);s.has(el.dataset.id)?s.delete(el.dataset.id):s.add(el.dataset.id);view.rolOpen=[...s];render()}
};
