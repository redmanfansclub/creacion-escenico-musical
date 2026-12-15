import { DB } from './calculo.js';
import { esc, view, P, puedeFicha, ordAl, hoy, PUEDE_MUS, YO } from './datos.js';
import { pdfDoc, pdfHdr, cursoTxt } from './pdf.js';
import { head, subtabs } from './marco.js';
import { simple, escenasDe, etq, nomEsc, corto, nomLargo, elencoDe, personajesDe, microDe, actorDe, microsCfg, numerosDe, micChip, micEtq, esMano, pistaHtml, CSS_ESC, itemsDe, comoTxt, cantaTxt, necesitaMic, pctTxt, TIPO_PJ, tipoPj, extrasDe, exTxt, nExtras } from './escaleta.js';
import { pesoPj, colPeso, pesoMax } from './guion.js';
import { objetosDe, objDe, segObj, eqObj } from './escenografia.js';
import { microsReales } from './canciones.js';
import { vProd } from './produccion.js';
import { vEstadCuerpo } from './estadisticas.js';
import { plan, chipDe, tallerDe, sesionesHechas, chipTaller, estTaller } from './planifica.js';
import { fd } from './hoy.js';
/* =====================================================================
   Vista de lectura para los compañeros: todo lo técnico del musical, sin editar.
   ===================================================================== */
const alu=id=>DB.alumnos.find(a=>a.id===id);
const nombreAl=a=>!a?'':nomLargo(a);   // en pantalla, los compañeros ven el nombre completo
const nombreCorto=a=>!a?'':corto(a);    // en listas compactas y PDF, solo el nombre corto
const TIPO_N={baile:'Baile',vocal:'Número vocal'};
const acto=n=>n===1?'I':n===2?'II':n;
export function subsLec(p){return [['esc','Escaleta'],['can','Canciones'],['obj','Escenografía'],['rep','Reparto artístico']].concat(microsCfg(p).on?[['mic','Micros']]:[]).concat(DB.tramites.some(t=>t.proyecto_id===p.id)?[['tram','Trámites']]:[]).concat(plan(p).els.length&&!simple(p)?[['est','Estadísticas']]:[]).concat(DB.enlaces.some(e=>e.proyecto_id===p.id&&e.visible)?[['doc','Documentos']]:[])}
const imp=(v,t='Imprimir')=>`<div class="row noprint" style="justify-content:flex-end;margin-bottom:8px"><button class="btn sm gold" data-act="pdflec" data-v="${v}">${t}</button></div>`;
export function vLectura(p){
  const sub=subsLec(p).some(([k])=>k===view.lec)?view.lec:'esc';
  const cuerpo={esc:lEsc,can:lCan,obj:lObj,rep:lRep,mic:lMic,tram:lTram,est:()=>vEstadCuerpo(p),doc:vProd}[sub](p);
  return head(p)+subtabs(subsLec(p),sub,'leccion')+`<div class="cab-lista noprint"><span></span><button class="btn sm" data-act="funabre">Modo función</button></div><div class="lec">${cuerpo}</div>`;
}
/* ---------- Trámites (solo lectura) ---------- */
function lTram(p){
  const l=DB.tramites.filter(t=>t.proyecto_id===p.id).sort((a,b)=>(a.orden||0)-(b.orden||0)),hy=hoy(),h=l.filter(t=>t.hecho).length;
  if(!l.length)return '<div class="card muted">Todavía no hay trámites.</div>';
  const secs=[...new Set(l.map(t=>t.seccion))];
  return `<div class="cab-lista"><div><b>${h}</b> <span class="muted">de ${l.length} hechas</span></div></div><div class="mp" style="margin-bottom:12px"><i style="width:${h*100/l.length}%"></i></div>`+secs.map(x=>{const it=l.filter(t=>t.seccion===x),hs=it.filter(t=>t.hecho).length;
    return `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="font-size:18px">${esc(x)}</h3><small class="muted">${hs}/${it.length}</small></div>${it.map(t=>`<div class="lrow tram ${t.hecho?'hecha':''}"><span class="redonda ${t.hecho?'on':''}" aria-label="${t.hecho?'Hecha':'Pendiente'}">${t.hecho?'✓':''}</span><div class="ted"><div>${esc(t.texto)}</div>${t.fecha?`<small class="muted">${fd(t.fecha)}</small>`:''}${!t.hecho&&t.fecha&&t.fecha<hy?' <span class="chip r">vencida</span>':''}</div></div>`).join('')}</div>`}).join('');
}
/* ---------- Escaleta ---------- */
function lEsc(p){
  const ss=escenasDe(p);if(!ss.length)return '<div class="card muted">Todavía no hay escenas.</div>';
  let ac=null,h='';
  const filas=ss.map(e=>{let s='';if(e.acto!==ac){if(ac!==null)s+='<tr class="desc"><td colspan="6">DESCANSO</td></tr>';ac=e.acto;s+=`<tr class="acto"><td colspan="6">ACTO ${acto(ac)}</td></tr>`}
    const ps=DB.numeros.filter(x=>x.escena_id===e.id).sort((a,b)=>(a.orden||0)-(b.orden||0)).map(x=>pistaHtml(x,(numerosDe(p).find(q=>q.id===x.id)||{}).n||'')).join('');
    const mic=elencoDe(e,'actua').map(x=>({m:String(microDe(x)).trim(),n:(personajesDe(p).find(q=>q.id===x.personaje_id)||{}).nombre||corto(actorDe(x,false))})).filter(x=>x.m).sort((a,b)=>(esMano(a.m)-esMano(b.m))||((+a.m.replace(/\D/g,'')||99)-(+b.m.replace(/\D/g,'')||99))).map(x=>`<div>${micChip(x.m)}${esc(x.n)}</div>`).join('');
    const tec=[e.luces?`<div><span class="mut">Luces:</span> ${esc(e.luces).replace(/\n/g,'<br>')}</div>`:'',e.efectos?`<div><span class="mut">Efectos:</span> ${esc(e.efectos).replace(/\n/g,'<br>')}</div>`:'',e.audio?`<div><span class="mut">Audio:</span> ${esc(e.audio)}</div>`:'',e.ambiente?`<div><span class="mut">Ambiente:</span> ${esc(e.ambiente)}</div>`:''].join('');
    return s+`<tr><td style="width:17%"><b>${esc(nomEsc(e))}</b> ${chipDe(p,'escenas',e)}${e.lugar?`<div class="mut">${esc(e.lugar)}</div>`:''}</td><td style="width:30%">${e.pie_entrada?`<div class="pie"><span class="mut">Entra:</span> ${esc(e.pie_entrada)}</div>`:''}${ps}${e.pie_salida?`<div class="pie"><span class="mut">Sale:</span> ${esc(e.pie_salida)}</div>`:''}</td><td style="width:22%">${tec}</td><td style="width:17%">${mic}${e.mic_mano?`<div class="mut">Mano: ${esc(e.mic_mano)}</div>`:''}</td><td style="width:12%">${exTxt(e,true)||''}</td><td style="width:10%" class="mut">${esc(e.notas||'')}</td></tr>`}).join('');
  return imp('esc')+`<div class="card" style="overflow:auto"><table class="rt"><thead><tr><th>Escena</th><th>Pies y pistas</th><th>Luces y sonido</th><th>Micros</th><th>Extras</th><th>Notas</th></tr></thead><tbody>${filas}</tbody></table></div>`;
}
/* ---------- Canciones ---------- */
/* quién baila o participa: los compañeros de música también lo ponen y lo quitan */
function editBai(p,x){
  const nom=(x.bailarines||[]).map(id=>esc(nombreAl(alu(id)))).join(', '),open=view.numOpen===x.id;
  if(!open)return `<div class="mut">${nom||'—'}</div><button type="button" class="btn sm noprint" data-act="numabre" data-id="${x.id}">${nom?'Cambiar':'Apuntar'}</button>`;
  const al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl),en=new Set(x.bailarines||[]),otros=numerosDe(p).filter(o=>o.id!==x.id&&(o.bailarines||[]).length);
  return `<div class="chips" style="min-width:240px">${al.map(a=>`<button type="button" class="tw ${en.has(a.id)?'on':''}" data-act="numtoga" data-id="${x.id}" data-a="${a.id}">${esc(corto(a))}</button>`).join('')}</div><div class="row noprint" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="todos">Todos</button><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="nadie">Ninguno</button>${otros.length?`<select data-chg="numcopia" data-id="${x.id}" aria-label="Copiar de otro número"><option value="">Copiar de…</option>${otros.map(o=>`<option value="${o.id}">${o.n} · ${esc(o.titulo)}</option>`).join('')}</select>`:''}<button class="btn sm gold" data-act="numabre" data-id="${x.id}">Listo</button></div>`;
}
function lCan(p){
  const L=numerosDe(p);if(!L.length)return '<div class="card muted">Todavía no hay canciones.</div>';
  return imp('can')+`<div class="card" style="overflow:auto"><table class="rt"><thead><tr><th>Pista</th><th>Canción</th><th>Escena</th><th>Tipo</th><th>Cómo</th><th style="min-width:260px">Quién</th><th>Bailan o participan</th></tr></thead><tbody>${L.map(x=>{const e=DB.escenas.find(q=>q.id===x.escena_id);return `<tr><td><b>${x.n}</b></td><td>${esc(x.titulo)}${x.version?` <span class="mut">(${esc(x.version)})</span>`:''}${x.enlace?` <a href="${esc(x.enlace)}" target="_blank" rel="noopener noreferrer">♪</a>`:''}</td><td>${esc(e?etq(e)||e.nombre:'')}</td><td>${esc(TIPO_N[x.tipo]||'')}</td><td>${esc(comoTxt(x))}${necesitaMic(x)?`<div class="mut">${esc(necesitaMic(x))}</div>`:''}</td><td>${esc([x.interpretes,cantaTxt(x,true)].filter(Boolean).join(' · '))}</td><td class="${PUEDE_MUS()?'':'mut'}">${PUEDE_MUS()?editBai(p,x):(x.bailarines||[]).map(id=>esc(nombreAl(alu(id)))).join(', ')}</td></tr>`}).join('')}</tbody></table></div>`;
}
/* ---------- Escenografía ---------- */
function lTaller(p){
  const l=tallerDe(p),h=sesionesHechas(p);if(!l.length)return '<div class="card muted">Todavía no hay trabajos de taller.</div>';
  return `<div class="card rt-card">${l.map(o=>{const ids=[...new Set([...(Array.isArray(o.equipo)?o.equipo:[]),...(o.alumno_id?[o.alumno_id]:[])])].filter(id=>alu(id)),n=h.get('o:'+o.id)||0;
    return PUEDE_MUS()?`<div class="card" style="margin-bottom:8px"><div class="erow"><div class="enom"><b>${esc(o.nombre)}</b><small>${n?n+(n===1?' sesión':' sesiones'):'sin trabajar'}</small></div><div class="tsel" role="group" aria-label="Estado del trabajo">${[['sin','Sin empezar'],['medias','En proceso'],['pulida','Terminado']].map(([k,l])=>`<button type="button" class="${estTaller(o,h).est===k?'on '+k:''}" data-act="objestado" data-id="${o.id}" data-v="${k}">${l}</button>`).join('')}</div></div>${eqObj(o,DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl))}</div>`:`<div class="erow"><div class="enom"><b>${esc(o.nombre)}</b><small>${ids.length?ids.map(id=>esc(corto(alu(id)))).join(', '):'sin equipo asignado'} · ${n?n+(n===1?' sesión':' sesiones'):'sin trabajar'}</small></div>${chipTaller(o,h)}</div>`}).join('')}</div>`;
}
function lObj(p){
  const ss=escenasDe(p),objs=objetosDe(p).filter(o=>DB.items.some(i=>i.objeto_id===o.id)),modo=view.objModo==='gen'?'gen':view.objModo==='taller'?'taller':'esc';
  if(modo==='taller')return segObj(modo)+lTaller(p);
  if(!objs.length)return '<div class="card muted">Todavía no hay escenografía apuntada.</div>';
  const cab=segObj(modo)+`<div class="row noprint" style="justify-content:flex-end;margin-bottom:8px"><button class="btn sm gold" data-act="pdflec" data-v="obj">Imprimir</button></div>`;
  if(modo==='gen')return cab+['escenografia','atrezo','vestuario'].map(t=>{const l=objs.filter(o=>o.tipo===t);if(!l.length)return '';
    return `<div class="sec-l"><span>${t==='atrezo'?'Atrezo':t==='vestuario'?'Vestuario':'Escenografía'}</span><small>${l.length}</small></div><div class="card" style="overflow:auto"><table><tbody>${l.map(o=>{const us=DB.items.filter(i=>i.objeto_id===o.id),cs=[...new Set(us.map(i=>DB.escenas.find(e=>e.id===i.escena_id)).filter(Boolean))].sort((a,b)=>ss.indexOf(a)-ss.indexOf(b));
      return `<tr><td style="width:30px">${o.tengo?'☑':'☐'}</td><td><b>${esc(o.nombre)}</b></td><td>×${Math.max(1,...us.map(i=>+i.cantidad||1))}</td><td class="mut">Esc. ${cs.map(e=>esc(etq(e)||'·')).join(', ')}</td><td class="mut">${o.resp_profe?'Profe':o.alumno_id?esc(nombreAl(alu(o.alumno_id))):''}</td></tr>`}).join('')}</tbody></table></div>`}).join('');
  return cab+ss.filter(e=>DB.items.some(i=>i.escena_id===e.id)).map(e=>{const l=DB.items.filter(i=>i.escena_id===e.id).sort((a,b)=>(a.tipo<b.tipo?-1:a.tipo>b.tipo?1:0)||(a.orden||0)-(b.orden||0));
    return `<div class="sec-l"><span>${esc(nomEsc(e))}</span><small>${l.length}</small></div><div class="card" style="overflow:auto"><table><tbody>${l.map(it=>{const o=objDe(it);return `<tr><td style="width:30px">${o&&o.tengo?'☑':'☐'}</td><td><b>${esc(o?o.nombre:it.texto)}</b>${(+it.cantidad||1)>1?' <b>×'+it.cantidad+'</b>':''}</td><td class="mut" style="width:110px">${it.tipo==='atrezo'?'Atrezo':'Escenografía'}</td><td class="mut">${o&&o.alumno_id?esc(nombreAl(alu(o.alumno_id))):''}</td></tr>`}).join('')}</tbody></table></div>`}).join('');
}
/* ---------- Reparto ---------- */
const filasRep=p=>personajesDe(p).map(x=>({x,a:alu(x.alumno_id),s:alu(x.sustituto_id)}));
function lRep(p){
  const l=filasRep(p);if(!l.length)return '<div class="card muted">Todavía no hay reparto.</div>';
  const ex=extrasPorAlumno(p);
  return imp('rep')+`<div class="card" style="overflow:auto"><table class="rt"><thead><tr><th>Micro</th><th>Personaje</th><th>Rol</th><th>Peso</th><th>Interpreta</th><th>Sustituto/a</th></tr></thead><tbody>${l.map(({x,a,s})=>{const w=pesoPj(p,x.nombre);return `<tr><td style="width:60px">${micChip(x.micro)}</td><td><b>${esc(x.nombre)}</b></td><td><span class="chip pj-${tipoPj(p,x)}">${esc(TIPO_PJ[tipoPj(p,x)]||'')}</span></td><td>${w===null?'':`<span class="pw" style="--pwc:${colPeso(w/pesoMax(p))}">${pctTxt(w)}</span>`}</td><td>${esc(nombreAl(a)||'—')}</td><td class="mut">${esc(nombreAl(s))}</td></tr>`}).join('')}</tbody></table></div>`+
  (ex.length?`<h3 style="margin:18px 0 6px">Extras</h3><div class="card" style="overflow:auto"><table class="rt"><thead><tr><th>Escena</th><th>Extras</th></tr></thead><tbody>${escenasDe(p).filter(e=>nExtras(e)).map(e=>`<tr><td style="width:30%"><b>${esc(nomEsc(e))}</b> <span class="mut">· ${nExtras(e)}</span></td><td>${exTxt(e,true)}</td></tr>`).join('')}</tbody></table></div>`:'');
}
const extrasPorAlumno=p=>escenasDe(p).filter(e=>nExtras(e));
/* ---------- Micros ---------- */
function lMic(p){
  const R=microsReales(p),cfg=R.cfg,cols=[];for(let i=1;i<=cfg.dia;i++)cols.push(String(i));for(let i=1;i<=cfg.mano;i++)cols.push('M'+i);
  if(!R.filas.some(f=>f.m.size))return '<div class="card muted">El plan de micros todavía no está hecho.</div>';
  const nm=x=>esc(x.personaje_id?(DB.personajes.find(q=>q.id===x.personaje_id)||{}).nombre:corto(alu(x.alumno_id)));
  return imp('mic')+`<div class="card" style="overflow:auto"><table class="rt"><thead><tr><th>Escena</th>${cols.map(c=>`<th>${micEtq(c)}</th>`).join('')}</tr></thead><tbody>${R.filas.map(f=>`<tr><td>${esc(nomEsc(f.e))}</td>${cols.map(c=>`<td>${f.m.has(c)?nm(f.m.get(c)):''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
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
  objmodo:el=>{view.objModo=['gen','taller','resp'].includes(el.dataset.v)?el.dataset.v:'esc';import('./marco.js').then(m=>m.render())},
  leccion:el=>{view.lec=el.dataset.v;import('./marco.js').then(m=>m.render())},
  pdflec:async el=>{const p=P(),v=el.dataset.v;
    if(v==='esc')return (await import('./escaleta.js')).A_ESC.pdfesc();
    if(v==='obj')return (await import('./escenografia.js')).A_OBJ.pdfobj({dataset:{v:'todo'}});
    pdfDoc((v==='can'?'Canciones':v==='rep'?'Reparto':'Micros')+' - '+p.nombre,htmlLec(p,v))}
};
