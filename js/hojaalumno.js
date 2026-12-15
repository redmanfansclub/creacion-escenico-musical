import { DB, asgEvs, rolNom } from './calculo.js';
import { P, alumnosSel, esc, fail, grupoDe, hoy, ordAl, rolesDe, view } from './datos.js';
import { evR, fd } from './hoy.js';
import { escenasDe, elencoDe, etq, nomEsc, nomLargo, numerosDe, microDe, micEtq } from './escaleta.js';
import { EMB } from './marco.js';
import { cursoTxt, pdfDoc } from './pdf.js';
/* =====================================================================
   Hoja del alumno (PDF, un folio por alumno): su papel, en qué escenas sale,
   qué canciones y bailes tiene, qué tiene que traer o preparar, su equipo
   técnico y las próximas fechas. Sin notas. Se genera de lo que hay apuntado
   en cada momento: si más adelante se mete al alumno en un baile, le saldrá.
   ===================================================================== */
const BLOQUES_TEC=['Producción','Diseño','Función','Comunicación'];
const norm=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const TALLER={sin:'sin empezar',medias:'a medias',pulida:'terminada'};

/* Todo lo que le toca a un alumno, en datos (el HTML se hace aparte) */
export function datosHoja(p,a){
  const pjs=DB.personajes.filter(x=>x.proyecto_id===p.id),mios=new Map();
  pjs.forEach(x=>{if(x.alumno_id===a.id)mios.set(x.id,'');else if(x.sustituto_id===a.id)mios.set(x.id,'sustituto/a')});
  const papeles=pjs.filter(x=>mios.has(x.id)).map(x=>({nombre:x.nombre,sus:!!mios.get(x.id),micro:micEtq(x.micro)}));
  const er=evR(p),roles=DB.asignaciones.filter(x=>x.alumno_id===a.id&&asgEvs(x).includes(er)).map(x=>{const ro=rolesDe(p).find(q=>q.id===x.rol_id);return ro?{nombre:rolNom(ro,x,a),tarea:x.personaje||'',bloque:ro.bloque||''}:null}).filter(Boolean);
  const escenas=escenasDe(p).map(e=>{
    const l=DB.elenco.filter(x=>x.escena_id===e.id&&(x.alumno_id===a.id||(x.personaje_id&&mios.has(x.personaje_id))));
    if(!l.length)return null;
    const como=[...new Set(l.map(x=>{const pj=pjs.find(q=>q.id===x.personaje_id);return x.tipo==='baila'?'Baila':x.tipo==='extra'?'Extra'+(x.nota?' · '+x.nota:''):pj?pj.nombre+(mios.get(pj.id)?' (sustituto/a)':''):'Actúa'}))];
    const mic=[...new Set(l.map(x=>micEtq(microDe(x))).filter(Boolean))];
    return {e,como,mic,vest:e.vestuario||''};
  }).filter(Boolean);
  const numeros=numerosDe(p).map(x=>{const b=(x.bailarines||[]).includes(a.id),c=(x.cantan||[]).includes(a.id);return b||c?{x,quien:[b?'baila':'',c?'canta':''].filter(Boolean).join(' y ')}:null}).filter(Boolean);
  const traer=DB.objetos.filter(o=>o.proyecto_id===p.id&&(o.alumno_id===a.id||(o.equipo||[]).includes(a.id))).sort((x,y)=>String(x.nombre).localeCompare(String(y.nombre),'es')).map(o=>({o,est:o.taller?'Taller: '+(TALLER[o.taller_estado]||'por hacer'):o.tengo?'Ya lo tenemos':'Hay que conseguirlo'}));
  const na=norm(a.nombre),tec=DB.tecnicos.filter(t=>t.proyecto_id===p.id&&norm(t.nombre)&&(norm(t.nombre)===na||norm(nomLargo({nombre:t.nombre}))===norm(nomLargo(a))));
  const equipoTec=roles.filter(r=>BLOQUES_TEC.includes(r.bloque));
  const fechas=DB.eventos.filter(x=>x.proyecto_id===p.id&&x.fecha&&x.fecha>=hoy()).sort((x,y)=>x.fecha.localeCompare(y.fecha)).slice(0,6);
  return {papeles,roles,escenas,numeros,traer,tec,equipoTec,fechas};
}
const lista=(tit,cuerpo,vacio)=>`<div class="hj-b"><h3>${tit}</h3>${cuerpo||`<div class="mut">${vacio}</div>`}</div>`;
function paginaAlumno(p,a){
  const d=datosHoja(p,a),g=grupoDe(a);
  const papel=d.papeles.length||d.roles.length?`<div class="hj-papel">${d.papeles.map(x=>`<div class="hj-pj"><span class="mut">${x.sus?'Sustituto/a de':'Personaje'}</span><b>${esc(x.nombre)}</b>${x.micro?`<span class="chip">micro ${esc(x.micro)}</span>`:''}</div>`).join('')}${d.roles.map(r=>`<div class="hj-pj"><span class="mut">Rol</span><b>${esc(r.nombre)}</b>${r.tarea?`<span>${esc(r.tarea)}</span>`:''}</div>`).join('')}</div>`:'';
  const esc_=d.escenas.length?`<table><thead><tr><th style="width:44%">Escena</th><th>Como</th>${d.escenas.some(x=>x.vest)?'<th>Vestuario</th>':''}</tr></thead><tbody>${d.escenas.map(x=>`<tr><td><b>${esc(nomEsc(x.e))}</b></td><td>${x.como.map(esc).join(', ')}${x.mic.length?` <span class="chip">${x.mic.map(esc).join(' · ')}</span>`:''}</td>${d.escenas.some(y=>y.vest)?`<td>${esc(x.vest)}</td>`:''}</tr>`).join('')}</tbody></table>`:'';
  const can=d.numeros.length?`<table><thead><tr><th>Nº</th><th>Canción o baile</th><th></th></tr></thead><tbody>${d.numeros.map(({x,quien})=>`<tr><td>${x.n}</td><td><b>${esc(x.titulo||'Canción')}</b>${x.version?' <span class="mut">('+esc(x.version)+')</span>':''}</td><td>${esc(quien)}</td></tr>`).join('')}</tbody></table>`:'';
  const traer=d.traer.length?`<table><tbody>${d.traer.map(({o,est})=>`<tr><td><b>${esc(o.nombre)}</b>${o.tipo==='vestuario'?' <span class="mut">(vestuario)</span>':''}${o.notas?`<div class="mut">${esc(o.notas)}</div>`:''}</td><td style="width:34%">${esc(est)}</td></tr>`).join('')}</tbody></table>`:'';
  const tec=(d.equipoTec.length||d.tec.length)?`<div>${d.equipoTec.map(r=>`<div><b>${esc(r.nombre)}</b>${r.tarea?' · '+esc(r.tarea):''}</div>`).join('')}${d.tec.map(t=>`<div>Cambios de escena · equipo <b>${esc(t.equipo)}</b></div>`).join('')}</div>`:'';
  const fe=d.fechas.length?`<table><tbody>${d.fechas.map(x=>`<tr><td style="width:26%"><b>${esc(fd(x.fecha))}</b></td><td>${esc(x.nombre)}${x.sede?` <span class="mut">· ${esc(x.sede)}</span>`:''}</td></tr>`).join('')}</tbody></table>`:'';
  return `<section class="hj"><div class="hj-h">${EMB()}<div><div class="kicker">${esc(p.nombre)} · ${esc(cursoTxt(p))}</div><h1>${esc(nomLargo(a))}</h1><div class="sub">${g?esc(g.nombre):''}</div></div><div class="fecha">Hoja a<br><b>${esc(fd(hoy()))}</b></div></div>${papel}
  ${lista('Mis escenas',esc_,'Todavía no estás apuntado en ninguna escena.')}
  ${lista('Mis canciones y bailes',can,'Todavía no estás en ninguna canción ni baile.')}
  <div class="hj-2">${lista('Qué tengo que traer o preparar',traer,'Por ahora, nada.')}${lista('Equipo técnico',tec,'No estás en el equipo técnico.')}</div>
  ${lista('Próximas fechas',fe,'No hay fechas apuntadas por ahora.')}</section>`;
}
const CSS_HJ=`<style>
.hj{break-after:page;page-break-after:always}.hj:last-of-type{break-after:auto;page-break-after:auto}
.hj-h{display:flex;align-items:center;gap:14px;background:linear-gradient(135deg,#7a1f3f,#47122a);color:#f6eee3;border-radius:10px;padding:10px 16px;border-bottom:3px solid #dcb45f}
.hj-h svg{width:60px;height:45px;flex:none}.hj-h h1{font-size:19pt}.hj-h .fecha{margin-left:auto;text-align:right;font-size:8pt;opacity:.9}
.hj-papel{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px;padding:8px 12px;border:1.5px solid #dcb45f;border-radius:9px;background:#fffaf0}
.hj-pj{display:flex;align-items:baseline;gap:7px}.hj-pj b{font-size:12pt;font-family:'Playfair Display',Georgia,serif;color:#6e1d3a}
.hj-b{break-inside:avoid;margin-top:2px}.hj-b h3{margin:11px 0 5px}.hj-2{display:grid;grid-template-columns:1.4fr 1fr;gap:0 18px}
.hj table{font-size:8.8pt}.hj td,.hj th{padding:3px 6px}
</style>`;
export function htmlHojas(p,als){
  return als.map(a=>paginaAlumno(p,a)).join('')+CSS_HJ;
}
export const A_HJA={
  /* Hojas de todos los alumnos que se están viendo (todos o un grupo) */
  hojasalu:()=>{const p=P(),als=alumnosSel(p).sort(ordAl);if(!als.length){fail({message:'No hay alumnos que mostrar.'});return}pdfDoc('Hojas de los alumnos - '+p.nombre,htmlHojas(p,als))},
  /* Hoja de un solo alumno (desde su ficha) */
  hojaalu:()=>{const p=P(),a=DB.alumnos.find(x=>x.id===view.aid);if(a)pdfDoc('Hoja de '+nomLargo(a),htmlHojas(p,[a]))}
};
