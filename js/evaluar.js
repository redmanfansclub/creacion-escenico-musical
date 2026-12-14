import { elementos, repDe } from './planifica.js';
import { estMapa, clsEst } from './estado.js';
import { mapaHtml, celE, celB } from './mapa.js';
import { repHtml } from './repertorio.js';
import { DB, generoDe, rolClase, rolNom, fmtTopes, topesDe, esTeatro, apDe, apVal, asgEvs, calcEval, calcFinal, calcVico, evCerrada, marcaDe, notaDe, pendMotivo, reglas, valEf, valEvento } from './calculo.js';
import { P, upd, YO, GID, ES_JEFE, PUEDE_ROLES, esMio, alumnosDe, alumnosVis, cerrDia, esAdaptado, esc, fmt, grupoDe, gruposDe, hoy, misGrupos, modoAlumno, nAl, ordAl, pct, profDe, puedeFicha, rolesDe, view } from './datos.js';
import { grupoSel, head, plegable, render, subsDe, subtabs } from './marco.js';
import { DOW, IC, agenda, colorBtns, diasSinCerrar, evActual, evDeSeguro, evR, fd } from './hoy.js';
import { detalleEv, incid } from './fichas.js';
import { statsLink } from './estadisticas.js';
import { vTrabajado, vTrabajo } from './diario.js';
import { pesoPj } from './guion.js';
import { ordenable } from './arrastre.js';
export const pendientesVal=(p,e,gid)=>alumnosDe(p,gid).reduce((t,a)=>t+DB.asignaciones.filter(x=>x.alumno_id===a.id&&asgEvs(x).includes(e)&&!valEf(a.id,x.rol_id,e)).length,0);
/* Cierre de la evaluación: lo que falta y el botón de cerrar (va al final del Resumen) */
export function vCierre(p,e){
  const gid=GID(),dsinc=diasSinCerrar(p,e),cerr=evCerrada(p,e,gid),als=alumnosDe(p,gid),idsG=new Set(als.map(a=>a.id)),r=reglas(p),pend=pendientesVal(p,e,gid),
    pm=DB.valoraciones.filter(v=>v.proyecto_id===p.id&&Number(v.evaluacion)===e&&idsG.has(v.alumno_id)&&pendMotivo(v)).length,
    evs=DB.eventos.filter(x=>x.proyecto_id===p.id&&Number(x.evaluacion)===e),sinN=evs.filter(x=>!DB.evGrupo.some(q=>q.evento_id===x.id&&q.grupo_id===gid&&notaDe(p,q)!==null)).length,
    pp=DB.resultados.filter(x=>evs.some(q=>q.id===x.evento_id)&&idsG.has(x.alumno_id)&&x.estado==='penalizado'&&!String(x.motivo||'').trim()).length;
  return `<div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><div><b>Cerrar la ${e}ª evaluación</b><div class="muted" style="font-size:13px;margin-top:4px">Al cerrarla, su nota suma la actuación (${r.peso_actuacion} %). Mientras esté abierta, Evaluar muestra solo la nota de clase.</div></div><span class="stchip ${cerr?'fill':''}" style="--k:${cerr?'var(--st-fin)':'var(--st-prog)'}">${cerr?IC.fin+'Cerrada':IC.curso+'Abierta'}</span></div>
  <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:6px">${pend?`<span class="chip y">Faltan ${pend} nota(s) de rol</span>`:'<span class="chip g">Todos los roles evaluados</span>'}${pm?`<span class="chip r">Falta el motivo en ${pm} nota(s) baja(s)</span>`:''}${pp?`<span class="chip r">Falta el motivo en ${pp} penalización(es)</span>`:''}${!evs.length?'<span class="chip y">Actuación por determinar</span>':sinN?`<span class="chip y">Falta la nota de ${sinN} actuación(es)</span>`:'<span class="chip g">Actuación evaluada</span>'}${!esMio(DB.grupos.find(g=>g.id===gid))?`<span class="muted" style="margin-left:auto;font-size:13px">La evaluación de este grupo la cierra ${esc((profDe(DB.grupos.find(g=>g.id===gid)||{})||{}).nombre||'su profesor')}.</span>`:cerr?'<button class="btn sm" data-act="reabrirval" style="margin-left:auto">Reabrir evaluación</button>':'<button class="btn gold" data-act="cerrarval" style="margin-left:auto">Cerrar la '+e+'ª evaluación</button>'}</div>
  ${dsinc.length?`<div class="warn" style="margin:12px 0 0">Antes de cerrar hay que cerrar estos días (o marcarlos como sin clase): ${dsinc.map(d=>`<button class="btn sm" style="margin:2px 4px 2px 0" data-act="irdia" data-f="${d.fecha}" data-k="${d.clave}">${fd(d.fecha).slice(0,5)}</button>`).join('')}</div>`:''}</div>`;
}
export function vHoyAp(p){
  const ag=agenda(p).filter(d=>d.tipo==='clase'&&d.fecha<=hoy()&&!d.festivo&&!(d.ses&&d.ses.sin_clase));
  if(!ag.length)return '<div class="card muted">Todavía no hay días de clase.</div>';
  const vv=view.apDia,cur=(vv&&ag.find(d=>d.fecha===vv.f&&d.clave===vv.k))||ag[ag.length-1],s=cur.ses,gs=gruposDe(p);
  const opts=[...ag].reverse().map(d=>`<option value="${d.fecha}|${d.clave}" ${d===cur?'selected':''}>${DOW[new Date(d.fecha+'T12:00:00').getDay()]} ${fd(d.fecha)}${d.hora?' · '+d.hora:''}</option>`).join('');
  const ev=s?s.evaluacion:evDeSeguro(p,cur.fecha);
  return `<div class="phone"><div class="muted" style="margin-bottom:10px">Valora el trabajo del día de los alumnos que quieras. Si el profesor de música valora a la vez, él decide cuál se queda.</div><label style="margin-bottom:12px">Día<select data-chg="apdia">${opts}</select></label>${vTrabajo(p,cur.fecha)}
  ${gs.map(g=>{const act=alumnosDe(p,g.id).filter(a=>DB.asignaciones.some(q=>q.alumno_id===a.id&&asgEvs(q).includes(ev)&&esTeatro(DB.roles.find(z=>z.id===q.rol_id))));return act.length?`<h3 style="font-size:16px;margin:16px 0 8px">${esc(g.nombre)}</h3><div class="cards lista-hoy">${act.map(a=>{const m=s?apDe(s.id,a.id):null,c=m?m.color:null;
    const mc=m&&(c==='naranja'||c==='rojo')?(Array.isArray(m.motivos)&&m.motivos.length?`<span class="chip" style="cursor:pointer" data-act="motivosel" data-k="apm" data-id="${m.id}">${esc(m.motivos[0])}${m.motivos.length>1?' +'+(m.motivos.length-1):''}</span>`:`<span class="chip y" style="cursor:pointer" data-act="motivosel" data-k="apm" data-id="${m.id}">añadir motivo</span>`):'';
    return `<div class="tj ${c?'has':''}" style="--k:${c?`var(--c-${c})`:'var(--line)'}"><div class="who"><b><a href="#" class="lnk" data-act="ficha" data-id="${a.id}">${nAl(a)}</a></b><span class="sub2">${rolesDeAl(a,ev).map(x=>`<span class="rolchip">${esc(x.n)}</span>`).join('')}${mc}</span></div>${colorBtns(c,'apmark',`data-a="${a.id}"`,false,null,true)}<div class="acts"><button class="ib" data-act="rolespanel" data-id="${a.id}" aria-label="Cambiar roles" title="Cambiar roles">${IC.edit}</button><button class="ib" data-act="nota" data-id="${a.id}" aria-label="Nota rápida" title="Nota rápida">${IC.nota}</button></div></div>`}).join('')}</div>`:''}).join('')}</div>`;
}
export function vFinEvalAp(p){
  const e=view.evFin||evActual(p),gs=gruposDe(p);
  const seg=`<div class="seg ev3 noprint" style="max-width:520px">${[1,2,3].map(x=>`<button class="${e===x?'on':''} ${x===evActual(p)?'cur':''}" data-act="evfin" data-v="${x}">${x}ª evaluación</button>`).join('')}</div>`;
  const rows=gs.map(g=>{const h=alumnosDe(p,g.id).map(a=>{const as=DB.asignaciones.filter(x=>x.alumno_id===a.id&&asgEvs(x).includes(e)&&(esTeatro(DB.roles.find(q=>q.id===x.rol_id))));if(!as.length)return '';
      return `<div class="al"><div class="t"><b><a href="#" class="lnk" data-act="ficha" data-id="${a.id}">${nAl(a)}</a></b></div>${as.map(x=>{const ro=DB.roles.find(q=>q.id===x.rol_id)||{},v=apVal(a.id,x.rol_id,e),nn=v&&(v.color==='naranja'||v.color==='rojo');
        const mc=nn?(Array.isArray(v.motivos)&&v.motivos.length?`<span class="chip" style="cursor:pointer" data-act="motivosel" data-k="apv" data-id="${v.id}">${esc(v.motivos[0])}${v.motivos.length>1?' +'+(v.motivos.length-1):''}</span>`:`<span class="chip y" style="cursor:pointer" data-act="motivosel" data-k="apv" data-id="${v.id}">añadir motivo</span>`):'';
        return `<div class="vr"><span class="rol ${rolClase(ro)}" style="margin:0">${esc(rolNom(ro,x,a))}</span>${notaIn(v?notaDe(p,v):null,'notaap',`data-a="${a.id}" data-r="${x.rol_id}" data-e="${e}"`,false)}${mc}</div>`}).join('')}</div>`}).join('');
    return h?`<h3 style="font-size:16px;margin:16px 0 8px">${esc(g.nombre)}</h3><div class="cards">${h}</div>`:''}).join('');
  return `${seg}<div class="card" style="margin-top:12px"><b>Roles de teatro de la ${e}ª evaluación</b><div class="muted" style="font-size:13px;margin-top:4px">Valora los alumnos que quieras: una nota de 0 a 10 por rol. El profesor de música ve tu valoración junto a la suya y decide cuál se queda.</div></div>${rows||'<div class="card muted">No hay roles de teatro en esta evaluación.</div>'}`;
}
export const TIPOS_EV={solidario:'Solidario',colegios:'Colegios',audicion:'Audición',carnaval:'Carnaval',musical:'Musical completo',vico:'Ensayo en el Teatro Vico',otro:'Otro'};
export const tareasDe=e=>Array.isArray(e.tareas)?e.tareas:[];
export const pendTareas=e=>e.sin_tramites?0:tareasDe(e).filter(t=>!t.ok).length;
/* Qué se hace en la actuación: el musical completo o una lista de escenas, bailes y pases */
function repBloque(p,e){
  const rep=repDe(e),r=rep||[],EM=estMapa(p),els=elementos(p),tg=k=>`type="button" data-act="evrep" data-id="${e.id}" data-k="${k}" aria-pressed="${r.includes(k)}"`,gr=(k,t)=>{const l=els.filter(x=>x.kind===k);return l.length?`<button type="button" class="btn sm" data-act="evrepgrupo" data-id="${e.id}" data-kind="${k}">${l.every(x=>r.includes(x.k))?'Quitar ':'Marcar '}${t}</button>`:''};
  const mapa=mapaHtml(p,x=>celE(x,(r.includes('e:'+x.id)?'sel ':'')+clsEst(EM.get('e:'+x.id)),tg('e:'+x.id),'button'),b=>celB(b,(r.includes('b:'+b.id)?'sel ':'')+clsEst(EM.get('b:'+b.id)),tg('b:'+b.id),'button'));
  const pases=els.filter(x=>x.kind==='p');
  return `<div class="tramev"><div class="row" style="justify-content:space-between;margin:14px 0 6px"><b>Qué se hace</b><span class="chip ${rep?'y':'g'}">${rep?rep.length+' cosa'+(rep.length===1?'':'s')+' elegida'+(rep.length===1?'':'s'):'musical completo'}</span></div>
    <label class="chk"><input type="checkbox" ${rep?'':'checked'} data-chg="evrepcompleto" data-id="${e.id}"> Musical completo (todas las escenas, bailes, pases y las 4 presentaciones)</label>
    ${rep?`<div class="muted" style="font-size:13px;margin:6px 0">Marca lo que se hace en esta actuación. En verde, lo que ya está pulido. El plan de la portada calcula si llegáis solo con esto. La presentación y la despedida de esta actuación se crean solas y se ensayan en el diario.</div><div class="row noprint" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">${gr('e','todas las escenas')}${gr('b','todos los bailes')}${gr('p','pases')}</div>${mapa}${pases.length?`<div class="tw-l" style="margin-top:6px">${pases.map(x=>`<button ${tg(x.k)} class="mg-c ${r.includes(x.k)?'sel':''}">${esc(x.nombre)}</button>`).join('')}</div>`:''}`:''}</div>`;
}
export function vEventos(p){
  const evs=DB.eventos.filter(e=>e.proyecto_id===p.id).sort((a,b)=>(a.evaluacion||0)-(b.evaluacion||0)||(a.fecha?0:1)-(b.fecha?0:1)||(a.fecha||'').localeCompare(b.fecha||'')),als=alumnosVis(p),r=reglas(p);
  const TIPOS=TIPOS_EV;
  const tarj=e=>{const ts=tareasDe(e),pend=pendTareas(e),open=view.evOpen===e.id,sub=[e.fecha?fd(e.fecha):'sin fecha',e.sede?esc(e.sede):'',TIPOS[e.tipo]||esc(e.tipo)].filter(Boolean).join(' · ');
    return `<div class="actc ${open?'open':''}"><button type="button" class="actc-h" data-act="evabre" data-id="${e.id}" aria-expanded="${open}"><span class="t"><b>${esc(e.nombre)}</b><small>${sub}</small></span>${pend?`<span class="chip y">${pend} trámite${pend>1?'s':''}</span>`:''}<i class="chev" aria-hidden="true" style="font-style:normal;font-size:22px;color:var(--mut);transform:rotate(${open?90:0}deg)">›</i></button><div class="actc-b">${repHtml(p,e)}<div class="row noprint" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm" data-act="listapdf" data-ev="${e.id}">Listado de alumnos (PDF)</button><button type="button" class="btn sm" data-act="listacopia">Copiar listado</button></div>${open?`<div style="margin-top:14px;padding-top:6px;border-top:1px solid var(--line)"><div class="fg"><label>Actuación<input value="${esc(e.nombre)}" data-chg="evf" data-f="nombre" data-id="${e.id}" placeholder="Concierto solidario en Aspajunide"></label><label>Tipo<select data-chg="evf" data-f="tipo" data-id="${e.id}">${Object.entries(TIPOS).map(([k,l])=>`<option value="${k}" ${e.tipo===k?'selected':''}>${l}</option>`).join('')}${TIPOS[e.tipo]?'':`<option value="${esc(e.tipo)}" selected>${esc(e.tipo)}</option>`}</select></label><label>Evaluación<select data-chg="evf" data-f="evaluacion" data-id="${e.id}">${[1,2,3].map(n=>`<option value="${n}" ${+e.evaluacion===n?'selected':''}>${n}ª</option>`).join('')}</select></label><label>Fecha (puede quedar vacía)<input type="date" value="${e.fecha||''}" data-chg="evf" data-f="fecha" data-id="${e.id}"></label><label>Lugar<input value="${esc(e.sede||'')}" data-chg="evf" data-f="sede" data-id="${e.id}" placeholder="Salón de actos, auditorio…"></label><label>Peso<input type="number" step="0.5" min="0.5" value="${e.peso??1}" data-chg="evf" data-f="peso" data-id="${e.id}" title="1 = normal"></label></div>
    ${e.fecha?'':'<div class="row" style="margin:10px 0 0"><span class="chip y">sin fecha todavía</span></div>'}
    <div class="tramev"><div class="row" style="justify-content:space-between;margin:14px 0 6px"><b>Permisos y trámites</b>${e.sin_tramites?'<span class="chip g">no hace falta ninguno</span>':pend?`<span class="chip y">${pend} pendiente${pend>1?'s':''}</span>`:ts.length?'<span class="chip g">todo hecho</span>':''}</div>
      <label class="chk"><input type="checkbox" ${e.sin_tramites?'checked':''} data-chg="evsin" data-id="${e.id}"> No hace falta ningún trámite (no me avises)</label>
      ${e.sin_tramites?'':`${ts.map(t=>`<div class="lrow tram ${t.ok?'hecha':''}"><input type="checkbox" class="redonda" ${t.ok?'checked':''} data-chg="evtok" data-id="${e.id}" data-t="${t.id}" aria-label="Hecho"><input class="ttxt" value="${esc(t.t)}" data-chg="evttxt" data-id="${e.id}" data-t="${t.id}" aria-label="Trámite"><button type="button" class="ib" data-act="evtdel" data-id="${e.id}" data-t="${t.id}" aria-label="Quitar" title="Quitar">×</button></div>`).join('')}<form data-form="evtarea" class="erow noprint"><input type="hidden" name="id" value="${e.id}"><input class="itx" name="t" required placeholder="Pedir el auditorio, autorizaciones…" aria-label="Nuevo trámite"><button class="btn sm" type="submit">Añadir</button></form>`}</div>
    ${repBloque(p,e)}
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sm red" data-act="delev" data-id="${e.id}">Borrar actuación</button></div></div>`:''}</div></div>`};
  const sec=n=>{const l=evs.filter(e=>+e.evaluacion===n);return `<div class="sec-l"><span>${n}ª evaluación</span><small>${l.length?l.length+(l.length>1?' actuaciones':' actuación'):'sin actuaciones'}</small></div>${l.map(tarj).join('')||`<div class="lista vacia">Todavía no has apuntado ninguna.</div>`}`};
  return `<div class="muted" style="margin-bottom:12px">Cada actuación aparece plegada con lo básico y lo que se interpreta; pulsa su nombre para cambiar fecha, lugar, trámites o qué se hace. La nota se pone en <b>Evaluación → Resumen</b>: es una nota de grupo, la misma para todos. Si hay varias en una evaluación, se hace la media. Mientras no haya actuación definida, esa columna sale como «por determinar» y no se puede puntuar.</div>
  ${[1,2,3].map(sec).join('')}
  <details class="card noprint" ${evs.length?'':'open'}><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Añadir una actuación</summary><form data-form="evento" style="margin-top:12px"><div class="fg"><label>Nombre<input name="nombre" required placeholder="Concierto solidario en Aspajunide"></label><label>Tipo<select name="tipo">${Object.entries(TIPOS).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label><label>Evaluación<select name="evaluacion"><option>1</option><option>2</option><option>3</option></select></label><label>Fecha (opcional)<input type="date" name="fecha"></label><label>Lugar (opcional)<input name="sede"></label><label>Peso (1 = normal)<input type="number" step="0.5" min="0.5" name="peso" value="1"></label></div><div><button class="btn gold">Añadir</button></div></form></details>`;
}
export function vVico(p){
  const als=alumnosVis(p),b4=p.curso==='4ESO',r=reglas(p);
  return `<div class="card muted">${b4?'Montaje en el Teatro Vico: cada función da una bonificación en la 3ª evaluación (verde +'+r.bonus.verde+', lima +'+r.bonus.lima+', amarillo +'+r.bonus.amarillo+', naranja +'+r.bonus.naranja+', rojo +'+r.bonus.rojo+'). La media de las dos funciones se suma a la nota.':'Función en el Teatro Vico: pesa un '+r.vico_peso+' % de la nota final y participar es obligatorio. Falta sin justificar = 0 y tope de '+r.vico_tope+(r.vico_tope_activo?'':' (desactivado)')+'. Falta justificada: pones tú el valor. El ensayo general cuenta como una actuación de la evaluación (se define en Musical → Actuaciones).'}</div>
  <div class="cards">${als.map(a=>{const c=calcVico(p,a);return `<div class="al"><div class="t"><b><a href="#" class="lnk" data-act="ficha" data-id="${a.id}">${nAl(a)}</a></b><span>${b4?'bonificación '+fmt(c.bonus):'nota Vico '+fmt(c.nota)}${c.sinJust?' · <span class="chip r">sin justificar</span>':''}${c.pend?' · <span class="chip y">falta valor manual</span>':''}</span></div>
  ${(b4?[1,2]:[2]).map(f=>{const x=DB.vico.find(v=>v.alumno_id===a.id&&v.funcion===f);return `<div style="margin-bottom:8px"><div class="muted" style="font-size:12px;margin-bottom:4px">${['Ensayo en el Vico','Función'][f-1]}</div>${colorBtns(x?x.color:null,'vmark',`data-a="${a.id}" data-f="${f}"`)}${x&&x.color==='falta_j'&&!b4?`<label style="margin-top:6px">Valor manual (0-10) por falta justificada<input type="number" min="0" max="10" step="0.1" value="${x.valor_manual??''}" data-chg="vman" data-id="${x.id}"></label>`:''}</div>`}).join('')}</div>`}).join('')||'<div class="card muted">Sin alumnos.</div>'}</div>`;
}
/* Casilla de nota 0-10 (entera) con el color que le corresponde */
export const notaIn=(n,act,extra,off)=>`<input class="nt ${n===null||n===undefined?'vacia':''}" type="number" inputmode="numeric" min="0" max="10" step="1" value="${n===null||n===undefined?'':n}" data-chg="${act}" ${extra||''} ${off?'disabled':''} style="--n:${n===null||n===undefined?5:n}" aria-label="Nota de 0 a 10" placeholder="–">`;
const ESTADOS=[['participa','Participa'],['falta','Falta'],['falta_j','Falta justificada'],['penalizado','Penalizado']];
export function evComp(p,todos0,e){
  const esAp=!!YO&&YO.tipo==='apoyo',esc_=a=>DB.asignaciones.some(q=>q.alumno_id===a.id&&asgEvs(q).includes(e)&&esTeatro(DB.roles.find(z=>z.id===q.rol_id)));
  /* la profesora de apoyo solo ve a los alumnos con un rol de teatro (actores) */
  const todos=esAp?todos0.filter(esc_):todos0;
  const hayOtros=todos.some(a=>esMio(grupoDe(a)))&&todos.some(a=>!esMio(grupoDe(a))),verTodos=!!view.verTodos,als=hayOtros&&!verTodos?todos.filter(a=>esMio(grupoDe(a))):todos;
  const r=reglas(p),wA=Math.max(0,Math.min(100,Number(r.peso_actuacion)))/100,pdd=Math.max(0,Math.min(100,Number(r.peso_diaria)))/100;
  const WD=(1-wA)*pdd*10,WR=(1-wA)*(1-pdd)*10,WA=wA*10,hy=hoy();
  const evs=DB.eventos.filter(x=>x.proyecto_id===p.id&&Number(x.evaluacion)===e).sort((a,b)=>(a.fecha?0:1)-(b.fecha?0:1)||(a.fecha||'').localeCompare(b.fecha||''));
  const seg=`<div class="seg ev3 noprint" style="max-width:520px;margin-bottom:10px">${[1,2,3].map(x=>`<button class="${e===x?'on':''} ${x===evActual(p)?'cur':''}" data-act="eveval" data-v="${x}">${x}ª evaluación</button>`).join('')}</div>`;
  const nbox=v=>`<span class="nbox" style="--n:${v}">${fmt(v)}</span>`;
  const cel=(v,aporta,max)=>v===null||v===undefined?`<div class="rr"><span class="nbox vacia">–</span><span class="peq">0 de ${fmt(max)} pts</span></div>`:`<div class="rr">${nbox(v)}<span class="peq">+${fmt(aporta)} de ${fmt(max)} pts</span></div>`;
  const editable=a=>esMio(grupoDe(a)),editableAct=a=>!YO||esMio(grupoDe(a));
  const rolCell=(a,x,cerr)=>{
    const as=DB.asignaciones.filter(q=>q.alumno_id===a.id&&asgEvs(q).includes(e));
    if(!as.length)return '<span class="chip y" title="Asígnale un rol en Alumnos → Roles">sin rol</span>';
    const off=cerr||!editable(a);
    if(esAp){const aes=as.filter(q=>(esTeatro(DB.roles.find(z=>z.id===q.rol_id))));
      return aes.map(q=>{const ro=DB.roles.find(z=>z.id===q.rol_id)||{},v=DB.valoraciones.find(z=>z.alumno_id===a.id&&z.rol_id===q.rol_id&&Number(z.evaluacion)===e),ap=DB.apValoraciones.find(z=>z.alumno_id===a.id&&z.rol_id===q.rol_id&&Number(z.evaluacion)===e&&(!YO||z.prof_id===YO.id)),apn=ap?notaDe(p,ap):null,bajo=ap&&(ap.color==='naranja'||ap.color==='rojo');
        const mc=bajo?(Array.isArray(ap.motivos)&&ap.motivos.length?`<span class="chip" style="cursor:pointer" data-act="motivosel" data-k="apv" data-id="${ap.id}">${esc(ap.motivos[0])}${ap.motivos.length>1?' +'+(ap.motivos.length-1):''}</span>`:`<span class="chip r" style="cursor:pointer" data-act="motivosel" data-k="apv" data-id="${ap.id}">Falta el motivo</span>`):'';
        return `<div class="rr">${notaIn(apn,'notaap',`data-a="${a.id}" data-r="${q.rol_id}" data-e="${e}"`,cerr)}<span class="rol ${rolClase(ro)}" style="margin:0">${esc(rolNom(ro,q,a))}</span>${mc}${v?`<span class="chip" title="Nota del profesor de música">Música ${notaDe(p,v)}</span>`:''}</div>`}).join('')}
    const ent=q=>{const ro=DB.roles.find(z=>z.id===q.rol_id)||{},v=DB.valoraciones.find(z=>z.alumno_id===a.id&&z.rol_id===q.rol_id&&Number(z.evaluacion)===e),ap=apVal(a.id,q.rol_id,e),n=v?notaDe(p,v):null,apn=ap?notaDe(p,ap):null,bajo=v&&(v.color==='naranja'||v.color==='rojo');
      const mc=bajo?(Array.isArray(v.motivos)&&v.motivos.length?`<span class="chip" style="cursor:pointer" data-act="motivosel" data-k="val" data-id="${v.id}">${esc(v.motivos[0])}${v.motivos.length>1?' +'+(v.motivos.length-1):''}</span>`:`<span class="chip r" style="cursor:pointer" data-act="motivosel" data-k="val" data-id="${v.id}">Falta el motivo</span>`):'';
      const apc=ap?`<span class="chip" title="Valoración del apoyo de lengua">Apoyo ${apn}</span>${v&&apn!==n?`<button class="btn sm" data-act="elige" data-k="val" data-id="${v.id}">${v.elige_ap?'Usar la mía':'Usar la suya'}</button>`:''}`:'';
      return `<div class="rr">${notaIn(n,'notarol',`data-a="${a.id}" data-r="${q.rol_id}" data-e="${e}"`,off)}<span class="rol ${rolClase(ro)}" style="margin:0">${esc(rolNom(ro,q,a))}</span>${mc}${apc}</div>`};
    if(as.length===1)return ent(as[0]);
    const falta=as.filter(q=>!valEf(a.id,q.rol_id,e)).length,ab=(view.rolOpen||[]).includes(a.id);
    return `<div class="rr">${x.rolScore!==null?nbox(x.rolScore):falta?`<span class="chip y">faltan ${falta}</span>`:'<span class="pend">…</span>'}<button type="button" class="btn sm ${ab?'gold':''}" data-act="rolopen" data-id="${a.id}" aria-expanded="${ab}">${as.length} roles ${ab?'▴':'▾'}</button></div>${ab?`<div class="rol-det">${as.map(ent).join('')}</div>`:''}`;
  };
  const actCell=(a,cerr)=>{
    if(!evs.length)return '<span class="chip" title="Defínela en Musical → Actuaciones">por determinar</span>';
    const off=cerr||!editableAct(a);
    return evs.map(ev=>{const x=DB.resultados.find(q=>q.evento_id===ev.id&&q.alumno_id===a.id),es=x?x.estado:'participa',gr=DB.evGrupo.find(q=>q.evento_id===ev.id&&q.grupo_id===a.grupo_id),g=gr?notaDe(p,gr):null,res=valEvento(p,ev,a);
      const std=ESTADOS.some(([k])=>k===es),opts=ESTADOS.map(([k,l])=>`<option value="${k}" ${es===k?'selected':''}>${l}</option>`).join('')+(std?'':`<option value="${esc(es)}" selected>Nota individual (${esc(es)})</option>`);
      const extra=es==='falta_j'?`<input class="nt sm" type="number" inputmode="decimal" min="0" max="10" step="0.1" value="${x.valor_manual??''}" placeholder="nota" data-chg="resval" data-id="${x.id}" ${off?'disabled':''} aria-label="Nota que le damos por la falta justificada" title="Nota que le damos (la del grupo, la mitad, un 70 %…)"><button type="button" class="btn sm" data-act="resatajo" data-id="${x.id}" data-k="grupo" ${g===null||off?'disabled':''} title="Poner la nota del grupo">grupo</button><button type="button" class="btn sm" data-act="resatajo" data-id="${x.id}" data-k="mitad" ${g===null||off?'disabled':''}>mitad</button><button type="button" class="btn sm" data-act="resatajo" data-id="${x.id}" data-k="70" ${g===null||off?'disabled':''}>70 %</button><input class="itx" value="${esc(x.motivo||'')}" placeholder="Motivo (justificante…)" data-chg="resmot" data-id="${x.id}" ${off?'disabled':''} aria-label="Motivo">`:es==='penalizado'?`<input class="itx" value="${esc(x.motivo||'')}" placeholder="Motivo de la penalización (obligatorio)" data-chg="resmot" data-id="${x.id}" ${off?'disabled':''} aria-label="Motivo">${String(x.motivo||'').trim()?'':'<span class="chip r">falta el motivo</span>'}`:'';
      const ind=es==='falta'?'<span class="chip r">0</span>':es==='penalizado'&&res.v!==null?`<span class="chip y">${fmt(res.v)}</span>`:'';
      return `<div class="ac">${evs.length>1?`<small class="muted">${esc(ev.nombre||'Actuación')}</small>`:''}<div class="rr">${notaIn(g,'notagrupo',`data-ev="${ev.id}" data-g="${a.grupo_id}"`,off)}<select class="es" data-chg="resest" data-e="${ev.id}" data-a="${a.id}" ${off?'disabled':''} aria-label="Estado en la actuación">${opts}</select>${ind}</div>${extra?`<div class="rr">${extra}</div>`:''}</div>`}).join('');
  };
  /* aviso: notas de actuación distintas entre los grupos (lo ve quien coordina) */
  const gruposConAl=gruposDe(p).filter(g=>als.some(a=>a.grupo_id===g.id));
  const difer=ev=>{if(YO||gruposConAl.length<2)return '';const l=gruposConAl.map(g=>({g,n:notaDe(p,DB.evGrupo.find(q=>q.evento_id===ev.id&&q.grupo_id===g.id))})).filter(x=>x.n!==null);
    if(l.length<2||l.every(x=>x.n===l[0].n))return '';const mia=l.find(x=>esMio(x.g));
    return `<div class="chip y" style="white-space:normal;margin-top:4px">Notas distintas: ${l.map(x=>esc(x.g.nombre)+(profDe(x.g)?' ('+esc(profDe(x.g).nombre)+')':'')+' '+x.n).join(' · ')}</div>${mia?`<button type="button" class="btn sm" data-act="actigualar" data-ev="${ev.id}" data-n="${mia.n}">Poner la mía (${mia.n}) en todos</button>`:''}`};
  const cabAct=evs.length?evs.map(ev=>`<div class="peq">${esc(ev.nombre||'Actuación')}${ev.fecha?' · '+fd(ev.fecha).slice(0,5):''}${ev.fecha&&ev.fecha>hy?' · <b>provisional</b>':''}</div>${difer(ev)}`).join(''):'<div class="peq">por determinar 🔒</div>';
  const filas=als.map(a=>{const x=calcEval(p,a,e),dS=x.diaScore,rS=x.rolScore,aS=x.act,cerr=evCerrada(p,e,a.grupo_id);
    const pd_=dS===null?0:dS*WD/10,pr_=rS===null?0:rS*WR/10,pa_=aS===null?0:aS*WA/10,prov=pd_+pr_+pa_,falta=(dS===null?WD:0)+(rS===null?WR:0)+(aS===null?WA:0),completa=falta===0&&x.nota!==null;
    const total=x.nota===null?`<span class="pend">—</span>`:completa?`<div class="ntot"><span class="nota grande" style="color:${x.nota>=8?'var(--ok)':x.nota>=5?'var(--mid)':'var(--bad)'}">${fmt(x.nota)}</span></div>`:`<div class="ntot"><span class="nota grande trans">${fmt(prov)}</span><span class="peq">provisional · faltan ${fmt(falta)} pts</span></div>`;
    return `<tr><td>${puedeFicha(a)||!YO?`<a href="#" data-act="ficha" data-id="${a.id}" style="color:var(--gold);font-weight:600">${nAl(a)}</a>`:`<span style="font-weight:600">${nAl(a)}</span>`}${esAdaptado(a)?' <span class="chip y">Adaptada</span>':''}${cerr?' <span title="Evaluación cerrada">🔒</span>':''}${verTodos&&!esMio(grupoDe(a))?`<div class="peq">${esc((grupoDe(a)||{}).nombre||'')}${profDe(grupoDe(a)||{})?' · '+esc(profDe(grupoDe(a)).nombre):''}</div>`:''}</td><td>${cel(dS,pd_,WD)}</td><td>${rolCell(a,x,cerr)}</td><td>${actCell(a,cerr)}</td><td>${total}</td></tr>`}).join('');
  return `${seg}<details class="card leyenda" style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Cómo se evalúa cada parte</summary><div style="font-size:13.5px;line-height:1.5;margin-top:8px">
    <p><b>Día a día (${fmt(WD)} pts).</b> Sale solo de los días de clase. Es donde cuentan las <b>faltas</b> y la <b>actitud</b> de cada día.</p>
    <p><b>Rol (${fmt(WR)} pts).</b> Nota de 0 a 10 por cada rol: <i>cómo ha realizado el rol</i> (cómo baila, canta o actúa). No influyen las faltas ni la actitud de un día concreto: eso ya está en el día a día. Si ha venido poco pero lo hizo muy bien, merece buena nota. Con varios roles se combinan según lo que vale cada uno.</p>
    <p><b>Actuación (${fmt(WA)} pts).</b> Es una <b>nota de grupo</b>, la misma para todos los alumnos del grupo (0 a 10). Si un alumno falta <b>sin justificar</b> tiene un 0; si tiene una mala actitud se marca <b>Penalizado</b> y vale la <b>mitad</b> (un 5 si el grupo tiene un 10); si falta <b>justificado</b>, el profesor decide qué nota le pone. Se puede poner antes de la actuación: queda como provisional.</p></div></details>
  ${hayOtros?`<div class="seg tod noprint" style="max-width:420px;margin:0 0 10px"><button class="${verTodos?'':'on'}" data-act="evtodos" data-v="0">Mis alumnos (${als.filter(a=>esMio(grupoDe(a))).length})</button><button class="${verTodos?'on':''}" data-act="evtodos" data-v="1">Todos (${todos.length})</button></div>${verTodos?'<div class="muted" style="font-size:12.5px;margin-bottom:8px">Ves también los alumnos del otro profesor, mezclados por orden de lista. Sus notas de rol solo las puede cambiar su profesor.</div>':''}`:''}<div class="card scroll"><table class="comp rt"><thead><tr><th>Alumno/a</th><th>Días de clase<div class="peq">vale ${fmt(WD)} pts</div></th><th>Rol<div class="peq">vale ${fmt(WR)} pts</div></th><th>Actuación<div class="peq">vale ${fmt(WA)} pts</div>${cabAct}</th><th>Nota de la ${e}ª<div class="peq">suma de lo evaluado</div></th></tr></thead><tbody>${filas||'<tr><td colspan="5" class="muted">Sin alumnos.</td></tr>'}</tbody></table></div>`;
}
export function vEval(p){
  const als0=alumnosDe(p),hayOt=als0.some(a=>esMio(grupoDe(a)))&&als0.some(a=>!esMio(grupoDe(a))),als=hayOt&&!view.verTodos?als0.filter(a=>esMio(grupoDe(a))):als0,b=p.curso==='1BACH',r=reglas(p);
  const cols=[0,1,2].filter(i=>i===0||als.some(a=>{const f=calcFinal(p,a);return f.ev[i]&&f.ev[i].nota!==null&&f.ev[i].nota!==undefined}));
  const rows=als.map(a=>{const f=calcFinal(p,a);const man=a.nota_manual;
    const chip=x=>x.nota===null?'<span class="muted">—</span>':`<span class="nota" style="color:${x.nota>=8?'var(--ok)':x.nota>=5?'var(--mid)':'var(--bad)'}">${fmt(x.notaFinalEv??x.nota)}</span>${x.real>10.04?` <span class="chip g">real ${fmt(x.real)}</span>`:''}${x.cerrada?'':' <small class="muted" title="Evaluación abierta: solo cuenta la parte de clase">prov.</small>'}${x.act!==null?`<div class="muted" style="font-size:11px">clase ${fmt(x.clase)} · act. ${fmt(x.act)}</div>`:''}`;
    const maxJ=Math.max(...f.ev.map(x=>x.fj)),fsj=f.ev.reduce((t,x)=>t+x.fsj,0);
    return `<tr><td>${puedeFicha(a)?`<a href="#" data-act="ficha" data-id="${a.id}" style="color:var(--gold);font-weight:600">${nAl(a)}</a>`:`<span style="font-weight:600">${nAl(a)}</span>`}${esAdaptado(a)?' <span class="chip y">Adaptada</span>':''}${DB.grupos.filter(g=>g.proyecto_id===p.id).length>1?` <span class="muted" style="font-size:11px">${esc((grupoDe(a)||{}).nombre||'')}</span>`:''}</td>${cols.map(i=>`<td>${chip(f.ev[i])}</td>`).join('')}${b?`<td>${fmt(f.vico.nota)}${f.vico.sinJust?' <span class="chip r lnk" data-act="irvico">sin just.</span>':''}${f.vicoPend?' <span class="chip y lnk" data-act="irvico">manual</span>':''}</td>`:''}
    <td>${(()=>{const l=`data-act="ficha" data-id="${a.id}" data-go="faltas" style="cursor:pointer"`;return (fsj?`<span class="chip r" ${l}>${fsj} sin just.</span> `:'')+(maxJ>=r.aviso_rojo?`<span class="chip r" ${l}>${maxJ} just.</span>`:maxJ>=r.aviso_amarillo?`<span class="chip y" ${l}>${maxJ} just.</span>`:maxJ?`<span class="chip" ${l}>${maxJ} just.</span>`:'')})()}</td>
    <td><span class="nota">${fmt(f.final)}</span>${f.tope?` <span class="chip r" data-act="ficha" data-id="${a.id}" style="cursor:pointer">tope</span>`:''}</td><td>${f.final===null?'—':Math.round(f.final)+' / '+Math.floor(f.final)}</td><td>${man!==null&&man!==undefined?`<b style="color:var(--gold)">${fmt(man)}</b>`:'—'}</td></tr>`}).join('');
  return `<div class="evtools noprint"><button class="btn sm gold" data-act="pdfgrupo">PDF</button><button class="btn sm" data-act="xlsnotas" title="Descargar las notas en un archivo que abre Excel">${IC.dl} Excel</button>${[1,2,3].map(e=>{const gs=gruposDe(p),n=gs.filter(g=>evCerrada(p,e,g.id)).length,t=n===gs.length&&gs.length?'cerrada':n?'parcial':'abierta';return `<span class="chip sm ${t==='cerrada'?'g':'y'}" style="cursor:pointer" data-act="irfin" data-e="${e}" title="Ir a Fin de evaluación">${e}ª ${t}</span>`}).join('')}</div>${(()=>{const e=view.evq||evR(p);view.evFin=e;return (!YO||YO.tipo==='musica'?grupoSel(p):'')+evComp(p,als,e)+vTrabajado(p,e)+(YO&&YO.tipo==='apoyo'?'':vCierre(p,e))+(e===3?`<h3 style="margin:18px 0 8px">Teatro Vico · solo en la 3ª evaluación</h3>${vVico(p)}`:'')})()}<h3 style="margin:18px 0 8px">Resumen del curso</h3><div class="card scroll"><table><tr><th>Alumno/a</th>${cols.map(i=>`<th>${i+1}ª</th>`).join('')}${b?'<th>Vico</th>':''}<th>Faltas</th><th>Final</th><th>Red. / trunc.</th><th>Manual</th></tr>${rows||'<tr><td colspan="9" class="muted">Sin alumnos.</td></tr>'}</table></div>
  <p class="muted">La nota por evaluación se corta en 10; el trabajo real aparece aparte cuando lo supera. La 3ª evaluación no se publica: se pone la nota final. Solo cuentan los días cerrados.</p>`;
}
export function vFicha(p){
  const a=DB.alumnos.find(x=>x.id===view.aid);if(!a){view.aid=null;return vEval(p)}
  const f=calcFinal(p,a),r=reglas(p),m=modoAlumno,b=p.curso==='1BACH';
  const strip=ev=>{const ss=DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.evaluacion===ev&&cerrDia(s,a.grupo_id)&&!s.sin_clase).sort((x,y)=>x.fecha.localeCompare(y.fecha));
    return ss.length?ss.map(s=>{const k=marcaDe(s.id,a.id),c=k?k.color:'verde';return `<div class="cell" role="link" tabindex="0" data-act="irdia2" data-f="${s.fecha}" data-k="${s.clave||'clase'}" title="Ir al ${fd(s.fecha)}">${c==='falta'?'F':c==='falta_j'?'J':`<i class="sh c-${c}" style="--p:${pct(p,c)}%"></i>`}</div>`}).join(''):'<span class="muted">Sin días cerrados</span>'};
  const rolesObj=DB.asignaciones.filter(x=>x.alumno_id===a.id&&asgEvs(x).includes(evR(p))).map(x=>{const ro=DB.roles.find(q=>q.id===x.rol_id);return ro?{...ro,nombre:rolNom(ro,x,a),pj:x.personaje||''}:null}).filter(Boolean);
  return `<div class="row noprint" style="margin-bottom:16px"><button class="btn" data-act="back">← Volver</button><button class="btn" data-act="fichanav" data-d="-1">‹ Anterior</button><button class="btn" data-act="fichanav" data-d="1">Siguiente ›</button><button class="btn" data-act="modo">${m?'Salir del modo alumno':'Modo enseñar al alumno'}</button><span style="flex:1"></span><button class="btn gold" data-act="pdffull">Informe PDF</button><button class="btn" data-act="pdfalu">PDF para el alumno</button></div>
  <div class="muted">${p.curso==='4ESO'?'4º ESO':'1º Bachillerato'} · ${esc(p.nombre)}</div><h1 style="font-size:40px;margin:4px 0 6px">${nAl(a)}</h1><div style="margin-bottom:18px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">${rolesObj.length?rolesObj.map(r=>`<a href="#" class="rol lnk" data-act="verrol" data-id="${r.id}" style="margin:0">${esc(r.nombre)}${r.pj?` <small style="opacity:.8">· ${esc(r.pj)}</small>`:''}</a>`).join(''):`<span class="chip r">Sin roles en la ${evR(p)}ª evaluación</span>`}${esAdaptado(a)?'<span class="chip y">Nota adaptada</span>':''}${ES_JEFE&&!m&&rolesObj.some(r=>/^actor/i.test(r.nombre))?`<label class="noprint" style="flex-direction:row;align-items:center;gap:6px;color:var(--mut);font-size:13px">Es<select style="width:auto;min-height:34px" data-chg="genero" data-id="${a.id}" aria-label="Chico o chica"><option value="m" ${generoDe(a)==='m'?'selected':''}>chico (actor)</option><option value="f" ${generoDe(a)==='f'?'selected':''}>chica (actriz)</option></select></label>`:''}${(()=>{const n=incid(p,a).filter(x=>!Array.isArray(x.m.motivos)||!x.m.motivos.length).length;return n?`<span class="chip y lnk" data-act="ficha" data-id="${a.id}" data-go="motivos" title="Ver las marcas sin motivo">${n} marca(s) sin motivo</span>`:''})()}${PUEDE_ROLES()&&!m?`<button class="rolbtn noprint" data-act="rolespanel" data-id="${a.id}" title="Añadir, quitar o cambiar los roles de este alumno">${IC.edit} Cambiar roles</button>`:''}</div>
  ${[1,2,3].map(e=>{const x=f.ev[e-1];return `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="font-size:20px">${e}ª evaluación</h3>${m?'':`<span><span class="nota">${fmt(x.nota)}</span>${x.real>10.04?` <span class="chip g">trabajo real ${fmt(x.real)}</span>`:''}</span>`}</div><div class="weeks">${strip(e)}</div>${detalleEv(p,a,x,e,m)}${m?'':`<div class="muted" style="font-size:13px;margin-top:8px">${x.fsj?x.fsj+' falta(s) sin justificar. ':''}${x.fj?x.fj+' justificada(s).':''}${x.pen?' Resta '+fmt(x.pen)+' al trabajo real.':''}</div>${x.fj>=r.aviso_rojo?'<div class="warn r">Aviso rojo: muchas faltas justificadas</div>':x.fj>=r.aviso_amarillo?'<div class="warn">Aviso amarillo: faltas justificadas acumuladas</div>':''}`}</div>`}).join('')}
  ${m?'':`<div class="grid2"><div class="card"><div class="muted">Nota final calculada</div><div class="big">${fmt(f.final)}</div><div class="muted" style="margin-top:6px">Redondeada ${f.final===null?'—':Math.round(f.final)} · truncada ${f.final===null?'—':Math.floor(f.final)}</div>${f.tope?`<div class="warn r">Tope de ${r.vico_tope} por no ir al Vico sin justificar. Sin tope sería ${fmt((1-r.vico_peso/100)*f.clase+r.vico_peso/100*f.vico.nota)}.</div>`:''}${f.vicoPend?'<div class="warn">Falta poner el valor manual del Vico (falta justificada).</div>':''}<div class="muted" style="font-size:13px;margin-top:6px">Media de clase ${fmt(f.clase)}${b?' · Vico '+fmt(f.vico.nota):' · bonificación Vico '+fmt(f.vico.bonus)}</div></div>
  <form data-form="manual" class="card"><h3 style="font-size:18px">Nota final manual</h3><label>Nota (vacío = usar la calculada)<input type="number" step="0.1" min="0" max="10" name="nota_manual" value="${a.nota_manual??''}"></label><label>Comentario<textarea name="comentario_manual">${esc(a.comentario_manual||'')}</textarea></label><label>Notas generales (se mantienen fijas)<textarea name="notas_privadas">${esc(a.notas_privadas||'')}</textarea></label><div><button class="btn gold">Guardar</button></div></form></div>`}`;
}
export function rolesDeAl(a,ev){return DB.asignaciones.filter(x=>x.alumno_id===a.id&&(!ev||asgEvs(x).includes(ev))).map(x=>{const ro=DB.roles.find(q=>q.id===x.rol_id)||{},t=topesDe(ro,x);return {id:ro.id,pj:x.personaje||'',n:rolNom(ro,x,a),cl:rolClase(ro),v:t.dia+t.rol/100+(x.nivel==='principal'?0.001:0),tp:fmtTopes(ro,x),ad:t.ad}}).sort((x,y)=>y.v-x.v)}
export const segRoles=er=>`<div class="seg noprint" style="max-width:520px">${[1,2,3].map(e=>`<button class="${er===e?'on':''}" data-act="evroles" data-v="${e}">Roles de la ${e}ª</button>`).join('')}</div>`;
/* Qué hace cada alumno en el musical: sus personajes; si no tiene, de quién es sustituto; si no, su papel más importante (o el de extra) */
function quienEs(p,a,rs){
  const mios=DB.personajes.filter(x=>x.proyecto_id===p.id&&x.alumno_id===a.id).sort((x,y)=>(pesoPj(p,y.nombre)||0)-(pesoPj(p,x.nombre)||0)).map(x=>x.nombre);
  if(mios.length)return mios;
  const sus=DB.personajes.filter(x=>x.proyecto_id===p.id&&x.sustituto_id===a.id).map(x=>x.nombre);
  if(sus.length)return ['Sustituto/a de '+sus.join(', ')];
  const ex=[...new Set(DB.elenco.filter(x=>x.proyecto_id===p.id&&x.tipo==='extra'&&x.alumno_id===a.id).map(x=>String(x.nota||'').trim()).filter(Boolean))];
  if(!rs.length)return ex.length?ex:[];
  return [/extra/i.test(rs[0].n)?(ex.length?ex.join(', '):'Extra'):rs[0].n];
}
export function vAlumnos(p){
  const als=alumnosVis(p),er=evR(p),sc=v=>v===null||v===undefined?'—':fmt(v);
  return segRoles(er)+`<div class="muted" style="margin-bottom:12px">Roles de la ${er}ª evaluación, de mayor a menor valor. Pulsa un alumno para abrir su ficha${PUEDE_ROLES()?' o el lápiz para cambiar sus roles':''}. A la derecha, la nota del día a día, la de sus roles y la nota total.</div><div class="cards">`+(als.map(a=>{const f=calcFinal(p,a),ce=calcEval(p,a,er),rs=rolesDeAl(a,er),q=quienEs(p,a,rs);
    return `<div class="al fila al-click" data-act="ficha" data-id="${a.id}" role="button" tabindex="0"><div class="al-a"><b style="font-size:16px">${nAl(a)}${esAdaptado(a)?' <span class="chip y">Nota adaptada</span>':''}</b></div><div class="al-b">${q.length?`<span class="al-main" title="Su papel en el musical">${q.map(x=>'“'+esc(x)+'”').join(', ')}</span>`:''}</div><div class="al-r">${rs.length?rs.map(x=>`<a href="#" class="rol lnk ${x.cl||''}" data-act="verrol" data-id="${x.id}">${esc(x.n)} <small>${x.tp}</small></a>`).join(''):`<span class="chip r" ${PUEDE_ROLES()?`data-act="rolespanel" data-id="${a.id}" style="cursor:pointer"`:''}>Sin rol en la ${er}ª${PUEDE_ROLES()?' · añadir':''}</span>`}</div><div class="al-n"><span class="dr"><small>Día</small><b>${sc(ce.diaScore)}</b></span><span class="dr"><small>Rol</small><b>${sc(ce.rolScore)}</b></span><span class="nota" style="color:${f.final===null?'var(--mut)':f.final>=8?'var(--ok)':f.final>=5?'var(--mid)':'var(--bad)'}">${fmt(f.final)}</span>${PUEDE_ROLES()?`<button class="ib" data-act="rolespanel" data-id="${a.id}" aria-label="Cambiar roles" title="Cambiar roles">${IC.edit}</button>`:''}</div></div>`}).join('')||'<div class="card muted">Añade alumnos en Configuración.</div>')+'</div>';
}
/* Tarjetas de roles: actores y actrices (principales y secundarios) aparte, los roles con 3 o más personas con tarjeta propia
   y los de 1 o 2 personas juntos en «Otros roles». El orden es automático o el que elige el profesor (↑ ↓). */
const MIN_PROPIO=3;
function gruposRoles(p,er){
  const nvm=new Map(DB.asignaciones.map(x=>[x.rol_id+'|'+x.alumno_id,x]));
  const gente=r=>DB.asignaciones.filter(x=>x.rol_id===r.id&&asgEvs(x).includes(er)).map(x=>({a:DB.alumnos.find(q=>q.id===x.alumno_id),x})).filter(o=>o.a).sort((u,v)=>ordAl(u.a,v.a));
  const G=[],otros=[];
  rolesDe(p).forEach(r=>{
    const l=gente(r);if(!l.length)return;
    if(/^actor/i.test(r.nombre)){
      [['principal','Actores y actrices · principales'],['secundario','Actores y actrices · secundarios'],['','Actores y actrices · sin nivel']].forEach(([n,t],i)=>{
        const m=l.filter(o=>(o.x.nivel||'')===n);if(m.length)G.push({k:'act'+i,t,r,l:m,fijo:i+1});
      });
    }else if(/^escen[oó]graf/i.test(r.nombre)||/^t[eé]cnico de decorados/i.test(r.nombre)){/* se juntan abajo, en una sola tarjeta */}
    else if(l.length>=MIN_PROPIO)G.push({k:r.id,t:r.nombre,r,l,fijo:0});
    else otros.push({r,l});
  });
  /* El escenógrafo es el jefe de los técnicos de decorados: misma tarjeta, él arriba y los técnicos debajo (sin repetirlo) */
  const rEs=rolesDe(p).find(r=>/^escen[oó]graf/i.test(r.nombre)),rTe=rolesDe(p).find(r=>/^t[eé]cnico de decorados/i.test(r.nombre)),lEs=rEs?gente(rEs):[],lTe=rTe?gente(rTe):[];
  if(lEs.length){
    const ids=new Set(lEs.map(o=>o.a.id)),soloTe=lTe.filter(o=>!ids.has(o.a.id)),bloques=[{r:rEs,l:lEs}];if(soloTe.length)bloques.push({r:rTe,l:soloTe});
    G.push({k:'deco',t:'Técnico de decorados',bloques,l:bloques.flatMap(b=>b.l),fijo:0});
  }else if(lTe.length>=MIN_PROPIO)G.push({k:rTe.id,t:rTe.nombre,r:rTe,l:lTe,fijo:0});
  else if(lTe.length)otros.push({r:rTe,l:lTe});
  if(otros.length)G.push({k:'otros',t:'Otros roles',otros,l:otros.flatMap(o=>o.l),fijo:0});
  const auto=[...G].sort((x,y)=>(x.fijo?x.fijo-9:0)-(y.fijo?y.fijo-9:0)||(x.k==='otros')-(y.k==='otros')||y.l.length-x.l.length);
  const ord=(p.reglas&&p.reglas.orden_roles)||null;
  if(!ord)return auto;
  const pos=k=>{const i=ord.indexOf(k);return i<0?1e6+auto.findIndex(g=>g.k===k):i};
  return [...auto].sort((x,y)=>pos(x.k)-pos(y.k));
}
export function vRolesLista(p){
  const er=evR(p),G=gruposRoles(p,er),mv=PUEDE_ROLES(),custom=!!(p.reglas&&p.reglas.orden_roles);
  const fila=o=>`<div><a href="#" class="lnk" data-act="ficha" data-id="${o.a.id}">${nAl(o.a)}${o.x.personaje?` <small style="opacity:.7">· ${esc(o.x.personaje)}</small>`:''}</a></div>`;
  const pill=(r,t)=>`<span class="rol ${rolClase(r)}">${esc(t||r.nombre)} <small>${fmtTopes(r)}</small></span>`;
  const asa=g=>mv?`<button type="button" class="rl-grip noprint" data-asa data-k="${g.k}" aria-label="Mover la tarjeta «${esc(g.t)}»: arrastra, o usa las flechas arriba y abajo" title="Arrastra para cambiar el orden">⠿</button>`:'';
  const cab=(g,n,pl)=>`<div class="rl-h">${pl}<span class="rl-n">${n}</span>${asa(g)}</div>`;
  const tarj=g=>{
    let cuerpo;
    if(g.bloques)cuerpo=g.bloques.map((b,i)=>`<div class="rl-bl">${i?`<div class="rl-h">${pill(b.r)}<span class="rl-n">${b.l.length}</span></div>`:cab(g,b.l.length,pill(b.r))}<div class="rl-l ${b.l.length>12?'dos':''}">${b.l.map(fila).join('')}</div></div>`).join('');
    else if(g.otros)cuerpo=cab(g,g.l.length,`<span class="rol t3">${esc(g.t)}</span>`)+g.otros.map(o=>`<div class="rl-otro">${esc(o.r.nombre)} <small>${fmtTopes(o.r)}</small></div>${o.l.map(fila).join('')}`).join('');
    else cuerpo=cab(g,g.l.length,g.r?pill(g.r,g.t):`<span class="rol t3">${esc(g.t)}</span>`)+`<div class="rl-l ${g.l.length>12?'dos':''}">${g.l.map(fila).join('')}</div>`;
    return `<div class="card ${g.r&&view.rolSel===g.r.id?'resalta':''}" data-k="${g.k}" ${g.r?`id="rol-${g.r.id}"`:''}>${cuerpo}</div>`;
  };
  return segRoles(er)+`<div class="row noprint" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="btn gold" data-act="pdfreparto">PDF: hoja de reparto</button><button class="btn" data-act="pdfcuadrante">PDF: cuadrante de técnicos</button>${mv&&custom?'<button class="btn" data-act="rolauto">Orden automático</button>':''}</div>`+`<div class="rolcols" style="margin-top:12px">${G.map(tarj).join('')||'<div class="card muted">Todavía no hay roles asignados en la '+er+'ª evaluación.</div>'}</div>`;
}
/* Arrastrar una tarjeta de roles: se guarda el orden nuevo con el proyecto */
ordenable('.rolcols','.card','[data-asa]',async keys=>{const p=P();if(await upd('proyectos',p.id,{reglas:{...(p.reglas||{}),orden_roles:keys}}))render()});
export const A_ROLES={
  rolauto:async()=>{const p=P(),r={...(p.reglas||{})};delete r.orden_roles;if(await upd('proyectos',p.id,{reglas:r}))render()}
};

/* ---------- pestañas con subpantallas: Alumnos y Evaluación ---------- */
export function vAlumnosTab(p){
  const sub=view.sub;
  const cuerpo=sub==='roles'?vRolesLista(p):statsLink('eval')+vAlumnos(p);
  return head(p)+subtabs(subsDe('alumnos',p),sub,'sub')+cuerpo;
}
export function vEvalTab(p){
  const ap=YO&&YO.tipo==='apoyo',sub=view.sub;
  const cuerpo=sub==='fin'&&ap?vFinEvalAp(p):vEval(p),ss=subsDe('eval',p);
  return head(p)+(ss.length>1?subtabs(ss,sub,'sub'):'')+cuerpo;
}
