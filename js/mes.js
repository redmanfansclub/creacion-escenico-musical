import { DB, calcEval, marcaDe, rolesActivos, rolesPorDefecto } from './calculo.js';
import { P, alumnosDe, esc, fail, fmt, nAl, nomDe, numDe, sb, toast, uid, view } from './datos.js';
import { render } from './marco.js';
import { detalleMes, mesesDe } from './classroom.js';
import { fd, iconoMarca } from './hoy.js';
import { PCOL, cursoTxt, pdfDoc, pdfHdr } from './pdf.js';
/* =====================================================================
   Mes: cómo ha ido cada alumno en cada clase del mes (solo el jefe).
   Asistencia del mes en %, con aviso de color; las faltas justificadas CUENTAN como falta.
   Los días sin clase (huelga, puente) no cuentan ni como clase ni como falta.
   Con «Editar» encendido se puede cambiar la marca de un día (pide confirmación).
   ===================================================================== */
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const mesTxt=k=>cap(MES[Number(k.slice(5,7))-1]);
export const NOTA30='Asistir al 30 % o menos de las clases supone perder el derecho a la evaluación continua y hacer una prueba escrita (según la programación del departamento).';
const COL=[['verde','Verde'],['lima','Lima'],['amarillo','Amarillo'],['naranja','Naranja'],['rojo','Rojo'],['falta_j','Falta justificada'],['falta','Falta sin justificar']];
const colNom=c=>(COL.find(x=>x[0]===c)||[0,'Verde'])[1];
const falta=c=>c==='falta'||c==='falta_j';

/* Clases impartidas a un grupo en un mes (cerradas, con clase y evaluables) */
export const sesMes=(p,g,ev,mes)=>DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.evaluacion===ev&&!s.sin_clase&&!s.no_eval&&(!mes||s.fecha.slice(0,7)===mes)&&DB.cierresDia.some(c=>c.sesion_id===s.id&&c.grupo_id===g.id&&c.cerrada)).sort((x,y)=>x.fecha.localeCompare(y.fecha));

/* Asistencia de un alumno: clases a las que ha ido / clases impartidas, y el aviso de color
   a2 = 2 faltas · a3 = justo la mitad · a4 = menos de la mitad · a5 = muy por debajo · a6 = 30 % o menos */
export function asistencia(ses,a){
  const total=ses.length;let asist=0;
  ses.forEach(s=>{const m=marcaDe(s.id,a.id);if(!falta(m?m.color:'verde'))asist++});
  const pc=total?asist/total:1,faltas=total-asist;
  const cls=!total?'':pc<=0.3?'a6':pc<0.4?'a5':pc<0.5?'a4':pc<=0.5?'a3':faltas>=2?'a2':'';
  return {asist,total,faltas,pc,cls,txt:total?`${asist}/${total} · ${Math.round(pc*100)} %`:'—'};
}
export const asistEv=(p,a,ev)=>asistencia(sesMes(p,{id:a.grupo_id},ev,null),a);

function datos(p,g,ev,mes){
  const ses=sesMes(p,g,ev,mes),als=alumnosDe(p,g.id);
  return {ses,filas:als.map(a=>({a,as:asistencia(ses,a),d:detalleMes(p,a,ev,mes),roles:calcEval(p,a,ev).roles}))};
}
const cfg=p=>{
  const evs=[1,2,3].filter(e=>mesesDe(p,e).length),ev=view.mesEv&&evs.includes(view.mesEv)?view.mesEv:(evs[evs.length-1]||1),
    ms=mesesDe(p,ev),mes=view.mesK&&ms.includes(view.mesK)?view.mesK:(ms[ms.length-1]||null),
    gs=DB.grupos.filter(g=>g.proyecto_id===p.id),g=gs.find(x=>x.id===view.mesG)||gs[0];
  return {evs,ev,ms,mes,gs,g};
};

const COLR=['verde','lima','amarillo','naranja','rojo'];
/* roles que hizo ese día; con 2 o más, cada uno puede llevar su propio color */
const rolesDia=(m,roles)=>(m&&m.color!=='falta'&&m.color!=='falta_j')?rolesActivos(m,roles):[];
const celda=(p,s,a,roles,sel)=>{const m=marcaDe(s.id,a.id),c=m?m.color:'verde',rd=rolesDia(m,roles),cr=(m&&m.colores_rol)||{},
    pips=rd.length>=2&&rd.some(x=>cr[x.rolId]&&cr[x.rolId]!==c)?`<span class="ms-pips" aria-hidden="true">${rd.map(x=>`<i class="c-${cr[x.rolId]||c}"></i>`).join('')}</span>`:'<span class="ms-pips"></span>',
    tip=rd.length>=2?' · '+rd.map(x=>x.nombre+': '+colNom(cr[x.rolId]||c)).join(', '):'';
  return `<button type="button" class="ms-c${sel?' sel':''}" data-act="mescel" data-s="${s.id}" data-a="${a.id}" title="${esc(nomDe(a))} · ${fd(s.fecha).slice(0,5)}: ${colNom(c)}${esc(tip)}" aria-label="${esc(nomDe(a))}, ${fd(s.fecha)}: ${colNom(c)}${esc(tip)}">${iconoMarca(c,p,'ms-ic')}${pips}<small>${s.fecha.slice(8)}</small></button>`};

export function vMes(p){
  if(!p)return '';
  const {evs,ev,ms,mes,gs,g}=cfg(p);
  if(!evs.length||!mes||!g)return '<div class="card"><h3>Mes</h3><p class="muted">Todavía no hay días de clase cerrados.</p></div>';
  const {ses,filas}=datos(p,g,ev,mes),sel=view.mesCel,r30=filas.filter(f=>f.as.cls==='a6');
  const ed=!!view.mesEd;
  const cab=`<div class="ms-sel">
    ${evs.length>1?`<label>Evaluación<select class="itc" data-chg="mesev">${evs.map(e=>`<option value="${e}" ${e===ev?'selected':''}>${e}ª evaluación</option>`).join('')}</select></label>`:''}
    ${gs.length>1?`<label>Grupo<select class="itc" data-chg="mesg">${gs.map(x=>`<option value="${x.id}" ${x.id===g.id?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select></label>`:''}
    <span class="ms-meses" role="group" aria-label="Mes">${ms.map(m=>`<button type="button" class="btn sm ${m===mes?'gold':''}" data-act="mesk" data-m="${m}">${mesTxt(m)}</button>`).join('')}</span>
    <span class="ms-der"><button type="button" class="ms-sw ${ed?'on':''}" role="switch" aria-checked="${ed}" data-act="mesed"><i></i><span>Editar</span></button><button type="button" class="btn sm gold" data-act="mespdf">PDF del mes</button></span>
  </div>`;
  const head=`<div class="ms-f ms-h"><span class="ms-num"></span><span></span><span class="ms-roles-h">Roles</span><span class="ms-ds">${ses.map(s=>`<button type="button" class="ms-dh" data-act="irdia" data-f="${s.fecha}" data-k="${s.clave||'clase'}" title="Ir al día ${fd(s.fecha)}">${s.fecha.slice(8)}</button>`).join('')}</span><span class="ms-as-h">Asistencia</span><span class="ms-nt-h">Nota</span></div>`;
  const rows=filas.map(({a,as,d,roles})=>`<div class="ms-f"><span class="ms-num">${numDe(a)??''}</span><a href="#" class="lnk ms-n" data-act="ficha" data-id="${a.id}">${esc(nomDe(a))}</a><span class="ms-roles${roles.length>2?' r4':''}" title="${esc(roles.map(x=>x.nombre).join(' · '))}">${roles.map(x=>`<span>${esc(x.nombre)}</span>`).join('')}</span><span class="ms-ds">${ses.map(s=>celda(p,s,a,roles,sel&&sel.s===s.id&&sel.a===a.id)).join('')}</span><a href="#" class="ms-as ${as.cls}" data-act="ficha" data-id="${a.id}" title="${as.cls==='a6'?esc(NOTA30):'Ir a la ficha'}">${as.txt}</a><a href="#" class="ms-nt" data-act="ficha" data-id="${a.id}">${d.nota===null?'—':(Math.round(d.nota*100)/100).toFixed(2).replace('.',',')}</a></div>${sel&&sel.a===a.id?panel(p,ses):''}`).join('');
  return `<div class="card ms noprint">
  <h3>Mes</h3>${cab}
  <div class="ms-tabla">${head}${rows}</div>
  <div class="ms-leyenda"><span><i class="ms-as a2"></i>2 faltas</span><span><i class="ms-as a3"></i>la mitad</span><span><i class="ms-as a4"></i>menos de la mitad</span><span><i class="ms-as a6"></i>30 % o menos</span><span class="muted">J falta justificada · F sin justificar · las faltas justificadas cuentan como falta</span></div>
  ${r30.length?`<div class="n30"><b>${r30.map(f=>esc(nomDe(f.a).split(',')[0])).join(', ')}</b>: ${esc(NOTA30)}</div>`:''}
  </div>`;
}

/* Panel de un día de un alumno: detalle y, con Editar encendido, cambio con confirmación */
function panel(p,ses){
  const c=view.mesCel;if(!c)return '';
  const s=ses.find(x=>x.id===c.s),a=DB.alumnos.find(x=>x.id===c.a);if(!s||!a)return '';
  const m=marcaDe(s.id,a.id),cur=m?m.color:'verde',pd=view.mesPend,roles=calcEval(p,a,s.evaluacion).roles,rd=rolesDia(m,roles),multi=rd.length>=2,cr=(m&&m.colores_rol)||{};
  const nombre=`<b>${esc(nomDe(a))}</b> · ${fd(s.fecha).slice(0,5)}`;
  const acc=`<button type="button" class="btn sm" data-act="irdia" data-f="${s.fecha}" data-k="${s.clave||'clase'}">Abrir día</button><button type="button" class="btn sm" data-act="ficha" data-id="${a.id}">Ficha</button><button type="button" class="btn sm" data-act="mescerrar">Cerrar</button>`;
  const ico=(k)=>iconoMarca(k,p,'ms-ic mini');
  const lista=rd.length?`<div class="ms-roles-d">${rd.map(x=>{const k=cr[x.rolId]||cur;return `<div class="ms-rr"><span class="rname">${esc(x.nombre)}</span>${view.mesEd&&m&&multi?`<span class="ms-opts sm">${COLR.map(q=>`<button type="button" class="ms-o ${q===k?'act':''} ${pd&&pd.r===x.rolId&&pd.c===q?'elig':''}" data-act="mespick" data-c="${q}" data-r="${x.rolId}" aria-label="${colNom(q)}">${ico(q)}</button>`).join('')}</span>`:`<span class="ms-rv">${ico(k)} ${colNom(k)}</span>`}</div>`}).join('')}</div>`:'';
  if(!view.mesEd)return `<div class="ms-pan"><div class="ms-pt">${nombre}: ${ico(cur)} ${colNom(cur)}${m&&m.motivo?' · '+esc(m.motivo):''}</div>${multi?lista:''}<div class="row" style="gap:6px;flex-wrap:wrap">${acc}</div></div>`;
  const rolPd=pd&&pd.r?rd.find(x=>x.rolId===pd.r):null,antes=rolPd?(cr[rolPd.rolId]||cur):cur,hay=pd&&pd.c!==antes;
  return `<div class="ms-pan ed"><div class="ms-pt">${nombre}: ahora ${ico(cur)} ${colNom(cur)}</div>
  <div class="ms-opts">${COL.map(([k,l])=>`<button type="button" class="ms-o ${k===cur?'act':''} ${pd&&!pd.r&&pd.c===k?'elig':''}" data-act="mespick" data-c="${k}">${ico(k)}${l}</button>`).join('')}</div>
  ${multi&&m?`<div class="ms-sub">Por rol</div>${lista}`:''}
  ${hay?`<div class="ms-conf"><span>${nombre}${rolPd?' · '+esc(rolPd.nombre):''}: ${colNom(antes).toLowerCase()} → <b>${colNom(pd.c).toLowerCase()}</b>. ¿Confirmar?</span><span class="row" style="gap:6px"><button type="button" class="btn sm gold" data-act="mesok">Confirmar</button><button type="button" class="btn sm" data-act="mesno">Cancelar</button></span></div>`:''}
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${acc}</div></div>`;
}

/* Fila de asistencia de la ficha del alumno (por evaluación) */
export function asisFicha(p,a,ev){
  const x=asistEv(p,a,ev);if(!x.total)return '';
  const ms=mesesDe(p,ev);
  return `<div class="ms-ficha"><span>Asistencia: <span class="ms-as ${x.cls}">${x.txt}</span></span>${ms.length?`<a href="#" class="lnk" data-act="irmes" data-ev="${ev}" data-m="${ms[ms.length-1]}" data-g="${a.grupo_id}">Ver por meses</a>`:''}</div>${x.cls==='a6'?`<div class="n30">${esc(NOTA30)}</div>`:''}`;
}

/* ---------- PDF del mes por grupo ---------- */
const BG={a2:'#fbefc9',a3:'#f6dc8f',a4:'#f7c9a1',a5:'#f1a69f',a6:'#e8827b'};
export function htmlMes(p,g,ev,mes){
  const {ses,filas}=datos(p,g,ev,mes),tot=filas.reduce((t,f)=>t+f.as.total,0),as=filas.reduce((t,f)=>t+f.as.asist,0),
    ns=filas.map(f=>f.d.nota).filter(n=>n!==null),media=ns.length?ns.reduce((t,n)=>t+n,0)/ns.length:null,
    av=filas.filter(f=>f.as.cls),r30=filas.filter(f=>f.as.cls==='a6'),
    cuad=(s,a)=>{const m=marcaDe(s.id,a.id),c=m?m.color:'verde';return c==='falta'?'<span style="display:inline-block;width:13px;height:13px;border:1px solid #b13434;color:#b13434;font:700 9px/11px Inter,sans-serif;text-align:center;border-radius:3px;margin-right:2px">F</span>':c==='falta_j'?'<span style="display:inline-block;width:13px;height:13px;background:#c6b8c1;color:#2b1620;font:700 9px/13px Inter,sans-serif;text-align:center;border-radius:3px;margin-right:2px">J</span>':`<span style="display:inline-block;width:13px;height:13px;background:${PCOL[c]};border-radius:3px;margin-right:2px"></span>`};
  const rows=filas.map(({a,as,d})=>`<tr><td>${numDe(a)??''}</td><td><b>${esc(nomDe(a))}</b></td><td style="white-space:nowrap">${ses.map(s=>cuad(s,a)).join('')}</td><td style="text-align:center;white-space:nowrap;${as.cls?`background:${BG[as.cls]};`:''}${as.cls==='a6'?'font-weight:800':'font-weight:600'}">${as.txt}</td><td style="text-align:center">${d.fj||''}</td><td style="text-align:center">${d.fsj||''}</td><td style="text-align:right"><b>${d.nota===null?'—':(Math.round(d.nota*100)/100).toFixed(2).replace('.',',')}</b></td><td style="font-size:10px;color:#555">${esc(d.hechos.join(', '))}</td></tr>`).join('');
  return pdfHdr('Informe mensual · '+mesTxt(mes)+' '+mes.slice(0,4),`${esc(g.nombre)} · ${cursoTxt(p)} · ${ev}ª evaluación`)+`
  <div class="g3" style="margin-top:12px"><div class="card"><div class="mut">Clases impartidas</div><div class="big2">${ses.length}</div></div><div class="card"><div class="mut">Asistencia media</div><div class="big2">${tot?Math.round(as/tot*100):'—'} %</div></div><div class="card"><div class="mut">Media del día a día del mes</div><div class="big2">${media===null?'—':fmt(media)}</div></div></div>
  ${av.length?`<div style="margin:10px 0;padding:8px 10px;border-radius:6px;background:${r30.length?'#f6d3cf':'#fbefc9'};font-size:11px"><b>Atención:</b> ${av.map(f=>esc(nomDe(f.a).split(',')[0])+' ('+f.as.txt+')').join('; ')}.${r30.length?`<br><b>${r30.map(f=>esc(nomDe(f.a).split(',')[0])).join(', ')}</b>: ${esc(NOTA30)}`:''}</div>`:''}
  <h3>Alumnado</h3><table><thead><tr><th>Nº</th><th>Alumno/a</th><th>Días</th><th>Asistencia</th><th>F. just.</th><th>F. sin just.</th><th>Nota</th><th>Roles del mes</th></tr></thead><tbody>${rows}</tbody></table>
  <div style="margin-top:10px;border:1px dashed #aaa;border-radius:6px;height:46px;padding:6px 8px;font-size:10px;color:#888">Notas de programación</div>
  <p style="font-size:9.5px;color:#777;margin-top:8px">Las faltas justificadas cuentan como falta de asistencia. Los días sin clase no cuentan. Nota del mes: día a día de ese mes, sin roles ni actuación.</p>`;
}

export const A_MES={
  mesk:el=>{view.mesK=el.dataset.m;view.mesCel=null;view.mesPend=null;render()},
  mesed:()=>{view.mesEd=!view.mesEd;view.mesPend=null;render()},
  mescel:el=>{const c=view.mesCel;view.mesCel=c&&c.s===el.dataset.s&&c.a===el.dataset.a?null:{s:el.dataset.s,a:el.dataset.a};view.mesPend=null;render()},
  mescerrar:()=>{view.mesCel=null;view.mesPend=null;render()},
  mespick:el=>{view.mesPend={c:el.dataset.c,r:el.dataset.r||null};render()},
  mesno:()=>{view.mesPend=null;render()},
  mesok:async()=>{
    const p=P(),c=view.mesCel,pd=view.mesPend;if(!c||!pd)return;
    const s=DB.sesiones.find(x=>x.id===c.s),aid=c.a;if(!s)return;
    const m=DB.marcas.find(x=>x.sesion_id===s.id&&x.alumno_id===aid);
    if(pd.r){if(!m||falta(m.color))return;const cr={...(m.colores_rol||{})},mr={...(m.motivos_rol||{})},cur=cr[pd.r]||m.color,nc2=pd.c;
      if(nc2===m.color||nc2===cur){delete cr[pd.r];delete mr[pd.r]}else{cr[pd.r]=nc2;if(nc2==='naranja'||nc2==='rojo')mr[pd.r]=mr[pd.r]||[];else delete mr[pd.r]}
      const row2={...m,colores_rol:Object.keys(cr).length?cr:null,motivos_rol:Object.keys(mr).length?mr:null};
      DB.marcas=DB.marcas.filter(x=>x!==m);DB.marcas.push(row2);view.mesPend=null;render();toast('Cambio guardado');
      const {error:e2}=await sb.from('pe_marcas').upsert(row2,{onConflict:'sesion_id,alumno_id'});if(e2)fail(e2);return}
    const nc=pd.c,nn=nc==='naranja'||nc==='rojo',eraNn=!!m&&(m.color==='naranja'||m.color==='rojo');
    const rd=falta(nc)?null:((m&&Array.isArray(m.roles_dia)&&m.roles_dia.length)?m.roles_dia:rolesPorDefecto(aid,s.evaluacion,s.fecha));
    const row={id:m?m.id:uid(),proyecto_id:p.id,sesion_id:s.id,alumno_id:aid,color:nc,motivo:nc==='falta_j'&&m?(m.motivo||''):'',motivos:nn?(eraNn&&Array.isArray(m.motivos)?m.motivos:[]):null,roles_dia:rd,colores_rol:null,motivos_rol:null};
    DB.marcas=DB.marcas.filter(x=>x!==m);DB.marcas.push(row);view.mesPend=null;render();toast('Cambio guardado');
    const {error}=await sb.from('pe_marcas').upsert(row,{onConflict:'sesion_id,alumno_id'});if(error)fail(error)},
  mespdf:()=>{const p=P(),{ev,mes,g}=cfg(p);if(!mes||!g)return;pdfDoc('Informe mensual - '+mesTxt(mes)+' - '+g.nombre,htmlMes(p,g,ev,mes))},
  irmes:el=>{view.aid=null;view.tab='alumnos';view.sub='mes';view.mesEv=+el.dataset.ev;view.mesK=el.dataset.m;view.mesG=el.dataset.g||null;view.mesCel=null;view.mesPend=null;window.scrollTo(0,0);render()}
};
export const C_MES={
  mesev:el=>{view.mesEv=Number(el.value);view.mesK=null;view.mesCel=null;view.mesPend=null;render()},
  mesg:el=>{view.mesG=el.value;view.mesCel=null;view.mesPend=null;render()}
};
