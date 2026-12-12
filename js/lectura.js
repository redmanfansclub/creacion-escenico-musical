import { DB } from './calculo.js';
import { esc, view, P, puedeFicha, ordAl } from './datos.js';
import { pdfDoc, pdfHdr, cursoTxt } from './pdf.js';
import { head, subtabs } from './marco.js';
import { escenasDe, etq, nomEsc, corto, nomLargo, elencoDe, personajesDe, microDe, actorDe, microsCfg, numerosDe, micChip, micEtq, esMano, pistaHtml, CSS_ESC, itemsDe, comoTxt, cantaTxt, necesitaMic, pctTxt, TIPO_PJ, tipoPj, extrasDe, exTxt, nExtras } from './escaleta.js';
import { pesoPj } from './guion.js';
import { objetosDe, objDe, segObj } from './escenografia.js';
import { microsReales } from './canciones.js';
import { vProd } from './produccion.js';
/* =====================================================================
   Vista de lectura para los compañeros: todo lo técnico del musical, sin editar.
   ===================================================================== */
const alu=id=>DB.alumnos.find(a=>a.id===id);
const nombreAl=a=>!a?'':nomLargo(a);   // en pantalla, los compañeros ven el nombre completo
const nombreCorto=a=>!a?'':corto(a);    // en listas compactas y PDF, solo el nombre corto
const TIPO_N={baile:'Baile',vocal:'Número vocal'};
const acto=n=>n===1?'I':n===2?'II':n;
export function subsLec(p){return [['esc','Escaleta'],['can','Canciones'],['obj','Escenografía'],['rep','Reparto']].concat(microsCfg(p).on?[['mic','Micros']]:[]).concat(DB.enlaces.some(e=>e.proyecto_id===p.id&&e.visible)?[['doc','Documentos']]:[])}
const imp=(v,t='Imprimir')=>`<div class="row noprint" style="justify-content:flex-end;margin-bottom:8px"><button class="btn sm gold" data-act="pdflec" data-v="${v}">${t}</button></div>`;
export function vLectura(p){
  const sub=subsLec(p).some(([k])=>k===view.lec)?view.lec:'esc';
  const cuerpo={esc:lEsc,can:lCan,obj:lObj,rep:lRep,mic:lMic,doc:vProd}[sub](p);
  return head(p)+subtabs(subsLec(p),sub,'leccion')+`<div class="lec">${cuerpo}</div>`;
}
/* ---------- Escaleta ---------- */
function lEsc(p){
  const ss=escenasDe(p);if(!ss.length)return '<div class="card muted">Todavía no hay escenas.</div>';
  let ac=null,h='';
  const filas=ss.map(e=>{let s='';if(e.acto!==ac){if(ac!==null)s+='<tr class="desc"><td colspan="6">DESCANSO</td></tr>';ac=e.acto;s+=`<tr class="acto"><td colspan="6">ACTO ${acto(ac)}</td></tr>`}
    const ps=DB.numeros.filter(x=>x.escena_id===e.id).sort((a,b)=>(a.orden||0)-(b.orden||0)).map(x=>pistaHtml(x,(numerosDe(p).find(q=>q.id===x.id)||{}).n||'')).join('');
    const mic=elencoDe(e,'actua').map(x=>({m:String(microDe(x)).trim(),n:(personajesDe(p).find(q=>q.id===x.personaje_id)||{}).nombre||corto(actorDe(x,false))})).filter(x=>x.m).sort((a,b)=>(esMano(a.m)-esMano(b.m))||((+a.m.replace(/\D/g,'')||99)-(+b.m.replace(/\D/g,'')||99))).map(x=>`<div>${micChip(x.m)}${esc(x.n)}</div>`).join('');
    const tec=[e.luces?`<div><span class="mut">Luces:</span> ${esc(e.luces)}</div>`:'',e.efectos?`<div><span class="mut">Efectos:</span> ${esc(e.efectos)}</div>`:'',e.audio?`<div><span class="mut">Audio:</span> ${esc(e.audio)}</div>`:'',e.ambiente?`<div><span class="mut">Ambiente:</span> ${esc(e.ambiente)}</div>`:''].join('');
    return s+`<tr><td style="width:17%"><b>${esc(nomEsc(e))}</b>${e.lugar?`<div class="mut">${esc(e.lugar)}</div>`:''}</td><td style="width:30%">${e.pie_entrada?`<div class="pie"><span class="mut">Entra:</span> ${esc(e.pie_entrada)}</div>`:''}${ps}${e.pie_salida?`<div class="pie"><span class="mut">Sale:</span> ${esc(e.pie_salida)}</div>`:''}</td><td style="width:22%">${tec}</td><td style="width:17%">${mic}${e.mic_mano?`<div class="mut">Mano: ${esc(e.mic_mano)}</div>`:''}</td><td style="width:12%">${exTxt(e,true)||''}</td><td style="width:10%" class="mut">${esc(e.notas||'')}</td></tr>`}).join('');
  return imp('esc')+`<div class="card" style="overflow:auto"><table><thead><tr><th>Escena</th><th>Pies y pistas</th><th>Luces y sonido</th><th>Micros</th><th>Extras</th><th>Notas</th></tr></thead><tbody>${filas}</tbody></table></div>`;
}
/* ---------- Canciones ---------- */
function lCan(p){
  const L=numerosDe(p);if(!L.length)return '<div class="card muted">Todavía no hay canciones.</div>';
  return imp('can')+`<div class="card" style="overflow:auto"><table><thead><tr><th>Pista</th><th>Canción</th><th>Escena</th><th>Tipo</th><th>Cómo</th><th>Quién</th><th>Bailan o participan</th></tr></thead><tbody>${L.map(x=>{const e=DB.escenas.find(q=>q.id===x.escena_id);return `<tr><td><b>${x.n}</b></td><td>${esc(x.titulo)}${x.version?` <span class="mut">(${esc(x.version)})</span>`:''}${x.enlace?` <a href="${esc(x.enlace)}" target="_blank" rel="noopener noreferrer">♪</a>`:''}</td><td>${esc(e?etq(e)||e.nombre:'')}</td><td>${esc(TIPO_N[x.tipo]||'')}</td><td>${esc(comoTxt(x))}${necesitaMic(x)?`<div class="mut">${esc(necesitaMic(x))}</div>`:''}</td><td>${esc([x.interpretes,cantaTxt(x,true)].filter(Boolean).join(' · '))}</td><td class="mut">${(x.bailarines||[]).map(id=>esc(nombreAl(alu(id)))).join(', ')}</td></tr>`}).join('')}</tbody></table></div>`;
}
/* ---------- Escenografía ---------- */
function lObj(p){
  const ss=escenasDe(p),objs=objetosDe(p).filter(o=>DB.items.some(i=>i.objeto_id===o.id)),modo=view.objModo==='gen'?'gen':'esc';
  if(!objs.length)return '<div class="card muted">Todavía no hay escenografía apuntada.</div>';
  const cab=segObj(modo)+`<div class="row noprint" style="justify-content:flex-end;margin-bottom:8px"><button class="btn sm gold" data-act="pdflec" data-v="obj">Imprimir</button></div>`;
  if(modo==='gen')return cab+['escenografia','atrezo'].map(t=>{const l=objs.filter(o=>o.tipo===t);if(!l.length)return '';
    return `<div class="sec-l"><span>${t==='atrezo'?'Atrezo':'Escenografía'}</span><small>${l.length}</small></div><div class="card" style="overflow:auto"><table><tbody>${l.map(o=>{const us=DB.items.filter(i=>i.objeto_id===o.id),cs=[...new Set(us.map(i=>DB.escenas.find(e=>e.id===i.escena_id)).filter(Boolean))].sort((a,b)=>ss.indexOf(a)-ss.indexOf(b));
      return `<tr><td style="width:30px">${o.tengo?'☑':'☐'}</td><td><b>${esc(o.nombre)}</b></td><td>×${Math.max(1,...us.map(i=>+i.cantidad||1))}</td><td class="mut">Esc. ${cs.map(e=>esc(etq(e)||'·')).join(', ')}</td><td class="mut">${o.alumno_id?esc(nombreAl(alu(o.alumno_id))):''}</td></tr>`}).join('')}</tbody></table></div>`}).join('');
  return cab+ss.filter(e=>DB.items.some(i=>i.escena_id===e.id)).map(e=>{const l=DB.items.filter(i=>i.escena_id===e.id).sort((a,b)=>(a.tipo<b.tipo?-1:a.tipo>b.tipo?1:0)||(a.orden||0)-(b.orden||0));
    return `<div class="sec-l"><span>${esc(nomEsc(e))}</span><small>${l.length}</small></div><div class="card" style="overflow:auto"><table><tbody>${l.map(it=>{const o=objDe(it);return `<tr><td style="width:30px">${o&&o.tengo?'☑':'☐'}</td><td><b>${esc(o?o.nombre:it.texto)}</b>${(+it.cantidad||1)>1?' <b>×'+it.cantidad+'</b>':''}</td><td class="mut" style="width:110px">${it.tipo==='atrezo'?'Atrezo':'Escenografía'}</td><td class="mut">${o&&o.alumno_id?esc(nombreAl(alu(o.alumno_id))):''}</td></tr>`}).join('')}</tbody></table></div>`}).join('');
}
/* ---------- Reparto ---------- */
const filasRep=p=>personajesDe(p).map(x=>({x,a:alu(x.alumno_id),s:alu(x.sustituto_id)}));
function lRep(p){
  const l=filasRep(p);if(!l.length)return '<div class="card muted">Todavía no hay reparto.</div>';
  const ex=extrasPorAlumno(p);
  return imp('rep')+`<div class="card" style="overflow:auto"><table><thead><tr><th>Micro</th><th>Personaje</th><th>Rol</th><th>Peso</th><th>Interpreta</th><th>Sustituto/a</th></tr></thead><tbody>${l.map(({x,a,s})=>{const w=pesoPj(p,x.nombre);return `<tr><td style="width:60px">${micChip(x.micro)}</td><td><b>${esc(x.nombre)}</b></td><td><span class="chip">${esc(TIPO_PJ[tipoPj(p,x)]||'')}</span></td><td class="mut">${w===null?'':pctTxt(w)}</td><td>${esc(nombreAl(a)||'—')}</td><td class="mut">${esc(nombreAl(s))}</td></tr>`}).join('')}</tbody></table></div>`+
  (ex.length?`<h3 style="margin:18px 0 6px">Extras</h3><div class="card" style="overflow:auto"><table><thead><tr><th>Escena</th><th>Extras</th></tr></thead><tbody>${escenasDe(p).filter(e=>nExtras(e)).map(e=>`<tr><td style="width:30%"><b>${esc(nomEsc(e))}</b> <span class="mut">· ${nExtras(e)}</span></td><td>${exTxt(e,true)}</td></tr>`).join('')}</tbody></table></div>`:'');
}
const extrasPorAlumno=p=>escenasDe(p).filter(e=>nExtras(e));
/* ---------- Micros ---------- */
function lMic(p){
  const R=microsReales(p),cfg=R.cfg,cols=[];for(let i=1;i<=cfg.dia;i++)cols.push(String(i));for(let i=1;i<=cfg.mano;i++)cols.push('M'+i);
  if(!R.filas.some(f=>f.m.size))return '<div class="card muted">El plan de micros todavía no está hecho.</div>';
  const nm=x=>esc(x.personaje_id?(DB.personajes.find(q=>q.id===x.personaje_id)||{}).nombre:corto(alu(x.alumno_id)));
  return imp('mic')+`<div class="card" style="overflow:auto"><table><thead><tr><th>Escena</th>${cols.map(c=>`<th>${micEtq(c)}</th>`).join('')}</tr></thead><tbody>${R.filas.map(f=>`<tr><td>${esc(nomEsc(f.e))}</td>${cols.map(c=>`<td>${f.m.has(c)?nm(f.m.get(c)):''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
/* ---------- PDF de cada apartado ---------- */
export function htmlLec(p,v){
  const t=`${esc(p.nombre)} · ${cursoTxt(p)}`,st=`<style>${CSS_ESC}</style>`;
  const tabla=(cab,filas)=>`<table class="cue" style="margin-top:12px"><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  if(v==='can')return pdfHdr('Canciones',t)+tabla(['Pista','Canción','Escena','Cómo','Quién','Bailan o participan'],numerosDe(p).map(x=>{const e=DB.escenas.find(q=>q.id===x.escena_id);return [`<b>${x.n}</b>`,esc(x.titulo)+(x.version?' ('+esc(x.version)+')':''),esc(e?etq(e)||e.nombre:''),esc(comoTxt(x)),esc([x.interpretes,cantaTxt(x)].filter(Boolean).join(' · ')),(x.bailarines||[]).map(id=>esc(nombreCorto(alu(id)))).join(', ')]}))+st;
  if(v==='rep')return pdfHdr('Reparto',t)+tabla(['Micro','Personaje','Rol','Peso','Interpreta','Sustituto/a'],filasRep(p).map(({x,a,s})=>{const w=pesoPj(p,x.nombre);return [micChip(x.micro),`<b>${esc(x.nombre)}</b>`,esc(TIPO_PJ[tipoPj(p,x)]||''),w===null?'':pctTxt(w),esc(nombreCorto(a)||'—'),esc(nombreCorto(s))]}))+(extrasPorAlumno(p).length?'<h3>Extras</h3>'+tabla(['Escena','Extras'],escenasDe(p).filter(e=>nExtras(e)).map(e=>[esc(nomEsc(e)),exTxt(e)])):'')+st;
  if(v==='mic'){const R=microsReales(p),cfg=R.cfg,cols=[];for(let i=1;i<=cfg.dia;i++)cols.push(String(i));for(let i=1;i<=cfg.mano;i++)cols.push('M'+i);const nm=x=>esc(x.personaje_id?(DB.personajes.find(q=>q.id===x.personaje_id)||{}).nombre:corto(alu(x.alumno_id)));
    return pdfHdr('Plan de micros',t)+tabla(['Escena'].concat(cols.map(micEtq)),R.filas.map(f=>[esc(nomEsc(f.e))].concat(cols.map(c=>f.m.has(c)?nm(f.m.get(c)):''))))+st}
  return '';
}
export const A_LEC={
  objmodo:el=>{view.objModo=el.dataset.v==='gen'?'gen':'esc';import('./marco.js').then(m=>m.render())},
  leccion:el=>{view.lec=el.dataset.v;import('./marco.js').then(m=>m.render())},
  pdflec:async el=>{const p=P(),v=el.dataset.v;
    if(v==='esc')return (await import('./escaleta.js')).A_ESC.pdfesc();
    if(v==='obj')return (await import('./escenografia.js')).A_OBJ.pdfobj({dataset:{v:'todo'}});
    pdfDoc((v==='can'?'Canciones':v==='rep'?'Reparto':'Micros')+' - '+p.nombre,htmlLec(p,v))}
};
