import { vLectura } from './lectura.js';
import { DB, calcFinal, reglas } from './calculo.js';
import { P, YO, alumnosDe, del, esc, fmt, hoy, ins, nAl, nomDe, num, numDe, toast, uid, upd, view } from './datos.js';
import { head, plegable, render, subsDe, subtabs, esBach, volver } from './marco.js';
import { cambiosDe, escenasDe, numerosDe, personajesDe, simple, tecnicosDe, vDocs, vEscaleta, vPersonajes, vTecVico, vTecnicos } from './escaleta.js';
import { driveCard, eur2, patrocinadores, sumaC, cuentasDe, urlSegura, vCuentas, vDinero, vEnlaces, vPatro, vProd, vTram, proximas } from './produccion.js';
import { evActual, fd, pendientes } from './hoy.js';
import { pendTareas, tareasDe, vEventos } from './evaluar.js';
import { bajar, nombreArchivo } from './utiles.js';
import { guionDe, vGuion } from './guion.js';
import { statsLink, planCard } from './estadisticas.js';
import { durMusical, fmtTot } from './duraciones.js';
import { repHtml } from './repertorio.js';
import { plan, planTxt } from './planifica.js';
/* =====================================================================
   Pestaña «Musical»: portada con el estado de todo y las subpantallas de cada curso.
   1º Bachillerato lleva toda la producción; 4º ESO lo esencial.
   ===================================================================== */
const pl=(n,s,pl2)=>n+' '+(n===1?s:(pl2||s+'s'));
const lim=d=>new Date(Date.now()+d*864e5).toISOString().slice(0,10);
/* ---------- recordatorios: lo importante que está pendiente ---------- */
export function alertas(p){
  const L=[],hy=hoy();
  const d=pendientes(p).length;if(d)L.push({lvl:'y',txt:pl(d,'día')+' de clase sin cerrar',tab:'dia'});
  const ss0=escenasDe(p);if(!ss0.length)L.push({lvl:'y',txt:'La escaleta está vacía: añade las escenas',tab:'mus',sub:'esc'});
  if(!personajesDe(p).length)L.push({lvl:'y',txt:'Sin personajes: crea el reparto',tab:'mus',sub:'pj'});
  if(!guionDe(p))L.push({lvl:'y',txt:'Falta pegar el guion',tab:'mus',sub:'guion'});
  const pjs=personajesDe(p),sa=pjs.filter(x=>!x.alumno_id).length;if(pjs.length&&sa)L.push({lvl:'y',txt:pl(sa,'personaje')+' sin actor',tab:'mus',sub:'pj'});
  {const d=durMusical(p);if(d.falta)L.push({lvl:'y',txt:(d.total?'Duración estimada ≈ '+fmtTot(d.total)+'. ':'')+'Faltan '+d.falta+' escenas, canciones o presentaciones por cronometrar',tab:'mus',sub:'esc'})}
  {const R=plan(p);if(R.lvl==='r'||R.lvl==='y')L.push({lvl:R.lvl,txt:'Tiempo: '+planTxt(R),tab:'stats',sub:'musical'});if(R.viejas.length)L.push({lvl:'y',txt:pl(R.viejas.length,'escena o baile pulido','escenas o bailes pulidos')+' sin repasar desde hace 3 semanas: ¿repasar?',tab:'stats',sub:'musical'})}
  if(esBach(p)){
    if(!tecnicosDe(p).length)L.push({lvl:'y',txt:'Sin técnicos: reparte los equipos A y B',tab:'mus',sub:'tec'});
    if(!DB.tramites.some(x=>x.proyecto_id===p.id))L.push({lvl:'y',txt:'Sin lista de trámites del Teatro Vico, SGAE y permisos',tab:'mus',sub:'tram'});
    const t=DB.tramites.filter(x=>x.proyecto_id===p.id&&!x.hecho),v=t.filter(x=>x.fecha&&x.fecha<hy).length,s7=t.filter(x=>x.fecha&&x.fecha>=hy&&x.fecha<=lim(7)).length;
    if(v)L.push({lvl:'r',txt:pl(v,'trámite')+' vencido'+(v>1?'s':''),tab:'mus',sub:'tram'});
    if(s7)L.push({lvl:'y',txt:pl(s7,'trámite')+' esta semana',tab:'mus',sub:'tram'});
  }else{
    const al=alumnosDe(p),con=al.filter(a=>a.equipo_vico).length,sin=al.length-con;
    if(!DB.eventos.some(e=>e.proyecto_id===p.id))L.push({lvl:'y',txt:'Sin actuaciones: defínelas por evaluación',tab:'mus',sub:'act'});
    if(con&&sin)L.push({lvl:'y',txt:pl(sin,'alumno')+' sin equipo A o B',tab:'mus',sub:'tec'});
  }
  const ev=evActual(p);
  DB.eventos.filter(e=>e.proyecto_id===p.id&&+e.evaluacion===ev).forEach(e=>{
    if(!e.fecha)L.push({lvl:'y',txt:'«'+e.nombre+'» sin fecha',tab:'mus',sub:'act'});
    const n=pendTareas(e);if(n)L.push({lvl:e.fecha&&e.fecha<=lim(14)?'r':'y',txt:'«'+e.nombre+'»: '+pl(n,'trámite')+' pendiente'+(n>1?'s':''),tab:'mus',sub:'act'});
  });
  return L.sort((a,b)=>(a.lvl==='r'?0:1)-(b.lvl==='r'?0:1));
}
// Tira fina en «Día a día»: se puede cerrar y no molesta
export function vRecs(p){
  if(YO||!p||view.recsOff)return '';
  const L=alertas(p);if(!L.length)return '';
  return `<div class="recs noprint"><div class="recs-l">${L.slice(0,3).map(x=>`<button type="button" class="rec ${x.lvl}" data-act="ir" data-tab="${x.tab}" data-sub="${x.sub||''}">${esc(x.txt)}</button>`).join('')}${L.length>3?`<button type="button" class="rec" data-act="ir" data-tab="mus" data-sub="por">+${L.length-3} más</button>`:''}</div><button type="button" class="ib recx" data-act="recsoff" aria-label="Ocultar los recordatorios" title="Ocultar">×</button></div>`;
}
/* ---------- portada del musical ---------- */
const tarjeta=({t,big,sub,lvl='',tab='mus',s,ancha})=>`<button type="button" class="pc ${lvl} ${ancha?'ancha':''}" data-act="ir" data-tab="${tab}" data-sub="${s}"><small>${t}</small><b>${big}</b><span>${sub}</span></button>`;
function vPortada(p){
  const ss=escenasDe(p).filter(e=>e.tipo!=='descanso'),pjs=personajesDe(p),al=alumnosDe(p),nSus=pjs.filter(x=>x.sustituto_id).length,sinA=pjs.filter(x=>!x.alumno_id).length;
  const R=plan(p),cont=ss.filter(e=>e.cuenta!==false).length,breves=ss.length-cont,nb=numerosDe(p).length;
  /* actuaciones, arriba y en grande: lo que se hace en cada una */
  let act='';
  if(!esBach(p)){
    const evs=DB.eventos.filter(e=>e.proyecto_id===p.id).sort((a,b)=>(a.fecha?0:1)-(b.fecha?0:1)||(a.fecha||'').localeCompare(b.fecha||''));
    act=`<div class="pa"><div class="pa-h"><b>Actuaciones</b><span class="lug">${evs.length?pl(evs.length,'en el curso','en el curso'):''}</span><button type="button" class="btn sm" style="margin-left:auto" data-act="ir" data-tab="mus" data-sub="act">${evs.length?'Ver y editar':'Definirlas'}</button></div>${evs.map(e=>`<div class="pa-ev"><div class="pa-h"><b>${esc(e.nombre)}</b><span class="fecha">${e.fecha?fd(e.fecha):'sin fecha'}</span><span class="lug">${esc(e.sede||'')}${pendTareas(e)?' · trámites pendientes':''}</span></div>${repHtml(p,e)}</div>`).join('')||'<div class="lista vacia">Todavía no hay actuaciones definidas.</div>'}</div>`;
  }
  const grande=(cls,t,pul,tot,sub,attrs)=>`<button type="button" class="pc-g ${cls}" ${attrs}><small>${t}</small><b>${pul}<i> / ${tot}</i></b><div class="bar"><i style="width:${tot?Math.round(pul*100/tot):0}%"></i></div><span>${sub}</span></button>`;
  const big=`<div class="pg-big">${grande('esc-c','Escenas pulidas',R.gEsc.pul,R.gEsc.tot,pl(cont,'numerada')+(breves?' + '+pl(breves,'breve'):'')+(R.viejas.length?' · '+R.viejas.length+' por repasar':''),'data-act="irsub" data-v="esc"')}${grande('bai-c','Bailes y números pulidos',R.gBai.pul,R.gBai.tot,nb?pl(numerosDe(p).filter(x=>x.tipo==='baile').length,'baile')+' · '+pl(numerosDe(p).filter(x=>x.tipo!=='baile').length,'número vocal','números vocales'):'sin canciones todavía','data-act="irsub" data-v="can"')}</div>`;
  const cards=[];
  cards.push(tarjeta({t:'Guion',big:guionDe(p)?(guionDe(p).datos.escenas||[]).length:'—',sub:guionDe(p)?'escenas guardadas · peso de cada personaje':'sin pegar todavía',lvl:guionDe(p)?'':'aviso',s:'guion'}));
  cards.push(tarjeta({t:'Reparto artístico',big:pjs.length,sub:pjs.length?(sinA?pl(sinA,'personaje')+' sin actor':'todos con actor')+(nSus?' · '+nSus+' con sustituto':''):'sin personajes',lvl:sinA?'aviso':'',s:'pj'}));
  if(esBach(p)){
    const ts=tecnicosDe(p),cs=cuentasDe(p),ti=sumaC(cs.filter(c=>c.tipo==='ingreso')),tg=sumaC(cs.filter(c=>c.tipo==='gasto')),saldo=ti-tg,pats=patrocinadores(p),tr=DB.tramites.filter(x=>x.proyecto_id===p.id),h=tr.filter(x=>x.hecho).length,venc=tr.filter(x=>!x.hecho&&x.fecha&&x.fecha<hoy()).length;
    cards.push(tarjeta({t:'Técnicos',big:'A '+ts.filter(x=>x.equipo==='A').length+' · B '+ts.filter(x=>x.equipo==='B').length,sub:ts.length?'dos equipos que se alternan':'sin técnicos todavía',s:'tec'}));
    cards.push(tarjeta({t:'Caja',big:eur2(saldo),sub:'ingresos '+eur2(ti)+' · gastos '+eur2(tg),lvl:cs.length?(saldo<0?'neg':'pos'):'',s:'cuentas'}));
    cards.push(tarjeta({t:'Patrocinadores',big:pats.length,sub:pats.length?eur2(pats.reduce((t,x)=>t+x.total,0))+' aportados':'ninguno todavía',s:'patro'}));
    cards.push(tarjeta({t:'Trámites',big:tr.length?h+' / '+tr.length:'—',sub:venc?pl(venc,'vencido'):tr.length?'al día':'sin lista',lvl:venc?'neg':'',s:'tram'}));
  }else{
    const a=al.filter(x=>x.equipo_vico==='A').length,b=al.filter(x=>x.equipo_vico==='B').length,sin=al.length-a-b;
    cards.push(tarjeta({t:'Técnicos en el Vico',big:'A '+a+' · B '+b,sub:sin?pl(sin,'alumno')+' sin equipo':'todos con equipo',lvl:sin&&a+b?'aviso':'',s:'tec'}));
  }
  cards.push(tarjeta({t:'Documentos',big:DB.enlaces.filter(e=>e.proyecto_id===p.id).length,sub:'enlaces, PDF y carpeta de Drive',s:'doc'}));
  const L=alertas(p);
  return act+big+`<div class="pgrid">${cards.join('')}</div>`+planCard(p)+(L.length?`<div class="sec-l"><span>Lo importante ahora</span><small>${L.length}</small></div><div class="lista">${L.map(x=>`<button type="button" class="lrow alerta ${x.lvl}" data-act="ir" data-tab="${x.tab}" data-sub="${x.sub||''}"><i class="dot"></i><span style="flex:1;text-align:left">${esc(x.txt)}</span><i class="chev" aria-hidden="true">›</i></button>`).join('')}</div>`:`<div class="sig ok" style="margin-top:14px"><b>Todo en orden</b><span>No hay nada pendiente ahora mismo.</span></div>`);
}
/* ---------- pestaña Musical ---------- */
export function vDocumentos(p){return driveCard(p)+vDocs(p)+`<h3 style="font-size:20px;margin:22px 0 8px">Enlaces</h3>`+vEnlaces(p)}
export function vMus(p){
  if(YO)return vLectura(p);
  const sub=view.sub,B=esBach(p);
  const cuerpo=sub==='esc'?(statsLink('musical')+vEscaleta(p)):sub==='pj'?(statsLink('musical')+vPersonajes(p)):sub==='guion'?(statsLink('musical')+vGuion(p)):sub==='tec'?(B?vTecnicos(p):vTecVico(p)):sub==='cuentas'&&B?(statsLink('dinero')+vCuentas(p)):sub==='patro'&&B?(vPatro(p)):sub==='tram'&&B?(vTram(p)):sub==='act'?(vEventos(p)):sub==='doc'?(vDocumentos(p)):(proximas(p)+vPortada(p));
  return head(p)+subtabs(subsDe('mus',p),sub,'sub')+cuerpo;
}
/* ---------- archivo de cursos anteriores (solo consulta) ---------- */
const cursoT=c=>c==='4ESO'?'4º ESO':'1º Bachillerato';
const cursoEscolar=p=>{const f=String(p.fecha_inicio||p.created_at||hoy()).slice(0,10),y=+f.slice(0,4),m=+f.slice(5,7),a=m>=9?y:y-1;return a+'-'+(a+1)};
export function instantanea(p){
  const al=alumnosDe(p),pn=id=>{const a=DB.alumnos.find(x=>x.id===id);return a?nomDe(a):''};
  const cs=cuentasDe(p),ing=cs.filter(c=>c.tipo==='ingreso'),gas=cs.filter(c=>c.tipo==='gasto'),ent=ing.filter(c=>c.categoria==='Entradas');
  const porCat=l=>{const m={};l.forEach(c=>m[c.categoria]=Math.round((m[c.categoria]||0)*100+Number(c.importe||0)*100)/100);return m};
  const tr=DB.tramites.filter(x=>x.proyecto_id===p.id);
  return {v:1,generado:new Date().toISOString(),
    proyecto:{nombre:p.nombre,curso:p.curso,optativa:p.optativa||'',fecha_inicio:p.fecha_inicio||null,fecha_fin:p.fecha_fin||null},
    alumnos:al.map(a=>{let f=null;try{f=calcFinal(p,a).final}catch(e){}return {numero:numDe(a),nombre:nomDe(a),equipo_vico:a.equipo_vico||null,nota:f===null||f===undefined?null:Math.round(f*10)/10}}),
    personajes:personajesDe(p).map(x=>({nombre:x.nombre,tipo:x.tipo,actor:pn(x.alumno_id),sustituto:pn(x.sustituto_id),micro:x.micro||''})),
    escenas:escenasDe(p).map(e=>({num:e.num||'',nombre:e.nombre,acto:e.acto,tipo:e.tipo,lugar:e.lugar||'',baile:e.baile_nombre||'',cancion_url:e.cancion_url||'',enlace:e.enlace||''})),
    tecnicos:esBach(p)?tecnicosDe(p).map(t=>({nombre:t.nombre,equipo:t.equipo})):al.filter(a=>a.equipo_vico).map(a=>({nombre:nomDe(a),equipo:a.equipo_vico})),
    actuaciones:DB.eventos.filter(e=>e.proyecto_id===p.id).map(e=>({nombre:e.nombre,tipo:e.tipo,evaluacion:e.evaluacion,fecha:e.fecha||null,lugar:e.sede||''})),
    dinero:{ingresos:sumaC(ing),gastos:sumaC(gas),saldo:sumaC(ing)-sumaC(gas),entradas_vendidas:ent.reduce((t,c)=>t+Number(c.cantidad||0),0),recaudado_entradas:sumaC(ent),ingresos_por_categoria:porCat(ing),gastos_por_categoria:porCat(gas)},
    patrocinadores:esBach(p)?patrocinadores(p).map(x=>({nombre:x.nombre,total:x.total,nivel:x.nivel,logo:!!x.logo})):[],
    tramites:{hechos:tr.filter(x=>x.hecho).length,total:tr.length},
    enlaces:DB.enlaces.filter(e=>e.proyecto_id===p.id).map(e=>({categoria:e.categoria,nombre:e.nombre,url:e.url}))};
}
const tabla=(cab,filas)=>filas.length?`<div class="scroll"><table><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr>${filas.map(f=>`<tr>${f.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<span class="muted">Sin datos guardados.</span>';
function vCursoArchivo(r){
  const d=r.datos||{},al=d.alumnos||[],pj=d.personajes||[],ec=d.escenas||[],ac=d.actuaciones||[],tc=d.tecnicos||[],pa=d.patrocinadores||[],en=d.enlaces||[],di=d.dinero||null;
  const kpi=(n,l)=>`<div class="card" style="text-align:center;margin:0"><div class="big">${n}</div><div class="muted">${l}</div></div>`;
  const sec=(t,h)=>`<div class="card" style="margin:0"><h3 style="font-size:19px;margin-bottom:10px">${t}</h3>${h}</div>`;
  const nom=x=>esc(x.nombre||x.n||'');
  return `<div class="row noprint" style="justify-content:space-between;margin-bottom:12px"><button class="btn sm" data-act="otrocierra">← Volver</button><span class="chip">solo consulta</span></div>
  <div class="titulo"><h1 style="font-size:30px">${esc(r.nombre)}</h1></div><div class="muted" style="margin-bottom:14px">${cursoT(r.curso)}${r.curso_escolar?' · curso '+esc(r.curso_escolar):''}</div>
  <div class="grid3" style="margin-bottom:16px">${kpi(al.length,'alumnos')}${kpi(pj.length,'personajes')}${kpi(ec.length,'escenas')}${di?kpi(eur2(di.saldo),'saldo'):''}${di&&di.entradas_vendidas?kpi(di.entradas_vendidas,'entradas vendidas'):''}${di&&di.recaudado_entradas?kpi(eur2(di.recaudado_entradas),'recaudado en entradas'):''}</div>
  <div class="grid2">${sec('Reparto',tabla(['Personaje','Actor/actriz','Sustituto/a'],pj.map(x=>[esc(x.nombre||''),esc(x.actor||'—'),esc(x.sustituto||'—')])))}
  ${sec('Escaleta',ec.length?`<div class="lista">${ec.map(e=>`<div class="lrow"><span class="nb" style="min-width:34px;font-weight:700;color:var(--gold)">${esc(e.num||'·')}</span><span style="flex:1">${esc(e.nombre||'')}<small class="muted" style="display:block">Acto ${esc(e.acto||'')}${e.baile?' · '+esc(e.baile):''}</small></span>${e.cancion_url?`<a class="btn sm" href="${esc(urlSegura(e.cancion_url))}" target="_blank" rel="noopener noreferrer">♪</a>`:''}</div>`).join('')}</div>`:'<span class="muted">Sin datos guardados.</span>')}
  ${sec('Actuaciones',tabla(['Actuación','Eval.','Fecha','Lugar'],ac.map(x=>[esc(x.nombre||''),esc(x.evaluacion||''),x.fecha?esc(fd(x.fecha)):'—',esc(x.lugar||'')])))}
  ${sec('Técnicos',tabla(['Nombre','Equipo'],tc.map(x=>[nom(x),esc(x.equipo||'')])))}
  ${di?sec('Dinero',`<div class="scroll"><table><tr><td>Ingresos</td><td><b>${eur2(di.ingresos)}</b></td></tr><tr><td>Gastos</td><td><b>${eur2(di.gastos)}</b></td></tr><tr><td>Saldo</td><td><b>${eur2(di.saldo)}</b></td></tr></table></div>`):''}
  ${pa.length?sec('Patrocinadores',tabla(['Patrocinador','Aportado'],pa.map(x=>[nom(x),eur2(x.total)]))):''}
  ${sec('Alumnado'+(al.some(a=>a.nota!==null&&a.nota!==undefined)?' y nota final':''),tabla(['Alumno/a',...(al.some(a=>a.nota!==null&&a.nota!==undefined)?['Nota']:[])],al.map(a=>[(a.numero?a.numero+'. ':'')+esc(a.nombre||''),...(al.some(x=>x.nota!==null&&x.nota!==undefined)?[a.nota===null||a.nota===undefined?'—':fmt(a.nota)]:[])])))}
  ${en.length?sec('Enlaces',`<div class="row" style="flex-wrap:wrap;gap:8px">${en.map(e=>`<a class="btn sm" href="${esc(urlSegura(e.url))}" target="_blank" rel="noopener noreferrer">${esc(e.nombre||e.categoria||'Enlace')} ↗</a>`).join('')}</div>`):''}</div>
  <div class="row noprint" style="margin-top:16px;gap:8px"><button class="btn" data-act="otrojson" data-id="${r.id}">Descargar JSON</button><button class="btn sm red" data-act="otrodel" data-id="${r.id}">Borrar del archivo</button></div>`;
}
export function vOtros(p){
  if(view.otro){const r=DB.archivo.find(x=>x.id===view.otro);if(r)return vCursoArchivo(r);view.otro=null}
  const ar=[...DB.archivo].sort((a,b)=>String(b.curso_escolar||'').localeCompare(String(a.curso_escolar||''))||String(b.created_at||'').localeCompare(String(a.created_at||'')));
  const arch=DB.proyectos.filter(x=>x.estado==='archivado'),d=x=>x.datos||{};
  return `<div class="titulo" style="margin-bottom:6px"><h1 style="font-size:30px">Musicales de otros cursos</h1></div><div class="muted" style="margin-bottom:16px">Los cursos anteriores se guardan aquí. Se abren y se consultan, pero no se pueden editar por error.</div>
  ${ar.length?`<div class="pgrid">${ar.map(r=>{const q=d(r),m=q.dinero||{};return `<button type="button" class="pc" data-act="otroabre" data-id="${r.id}"><small>${cursoT(r.curso)}${r.curso_escolar?' · '+esc(r.curso_escolar):''}</small><b style="font-size:22px">${esc(r.nombre)}</b><span>${(q.alumnos||[]).length} alumnos · ${(q.escenas||[]).length} escenas${m.recaudado_entradas?' · '+eur2(m.recaudado_entradas)+' en entradas':''}</span></button>`}).join('')}</div>`:`<div class="card"><b>Todavía no hay cursos guardados.</b><p class="muted">Cuando acabe un curso, pulsa «Guardar este curso en el archivo» y quedará aquí. Los cursos anteriores a la app se pueden añadir pegando su JSON.</p></div>`}
  ${p?`<details class="card noprint" style="margin-top:16px"><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Guardar «${esc(p.nombre)}» en el archivo</summary><form data-form="archivar" style="margin-top:12px"><div class="fg"><label>Curso escolar<input name="curso_escolar" value="${esc(cursoEscolar(p))}" placeholder="2026-2027" required></label></div><div class="muted" style="margin:6px 0 10px;font-size:13px">Se guarda una copia con el reparto, la escaleta, las actuaciones, los técnicos, el dinero, los patrocinadores y las notas. El musical sigue funcionando como siempre.</div><div class="row" style="gap:8px"><button class="btn gold">Guardar en el archivo</button><button type="button" class="btn" data-act="jsonbaja">Descargar JSON</button></div></form></details>`:''}
  <details class="card noprint"><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Añadir un curso pegando su JSON</summary><form data-form="jsonimp" style="margin-top:12px"><label>JSON del curso<textarea name="json" rows="6" required placeholder='{"v":1,"proyecto":{"nombre":"…","curso":"1BACH"},…}'></textarea></label><label>Curso escolar<input name="curso_escolar" placeholder="2024-2025"></label><div style="margin-top:10px"><button class="btn gold">Añadir al archivo</button></div></form></details>
  ${p?`<details class="card noprint"><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Este musical: archivarlo o continuar en Bachillerato</summary><p class="muted" style="margin:10px 0">Archivarlo lo deja en solo historial, fuera del selector de arriba.</p><div class="row"><button class="btn" data-act="arch" data-id="${p.id}">${p.estado==='activo'?'Archivar este musical':'Reactivar este musical'}</button></div>${p.curso==='4ESO'?`<form data-form="derivar" style="margin-top:14px"><label>Nombre del nuevo proyecto de Bachillerato<input name="nombre" value="${esc(p.nombre)} (1º Bachillerato)" required></label><div class="muted">Alumnos que continúan:</div>${alumnosDe(p).map(a=>`<label style="flex-direction:row;align-items:center;gap:10px;color:var(--ink)"><input type="checkbox" name="al" value="${a.id}" checked style="width:auto;min-height:0"> ${nAl(a)}</label>`).join('')}<div><button class="btn gold">Crear proyecto de Bachillerato</button></div></form>`:''}</details>`:''}
  ${arch.length?`<div class="card noprint"><h3 style="margin-bottom:8px">Musicales archivados que aún se pueden abrir y editar</h3>${arch.map(x=>`<div class="row" style="justify-content:space-between;padding:6px 0"><span>${esc(x.nombre)} <span class="muted">· ${cursoT(x.curso)}</span></span><button class="btn sm" data-act="open" data-id="${x.id}">Abrir</button></div>`).join('')}</div>`:''}`;
}
/* ---------- acciones, cambios y formularios del módulo ---------- */
const guardaJson=(r,nombre)=>bajar(new Blob([JSON.stringify(r,null,1)],{type:'application/json'}),nombreArchivo(nombre)+'.json');
export const A_MUS={
  fab:()=>{view.fab=!view.fab;render()},
  volver:()=>volver(),
  ir:el=>{const d=el.dataset;view.fab=false;view.tab=d.tab;if(d.sub)view.sub=d.sub;if(d.conf)view.conf=d.conf;view.viaMas=d.tab==='conf'&&d.conf==='profes';view.mas=false;view.aid=null;view.from=null;view.otro=null;view.panel=null;view.buscar=false;window.scrollTo(0,0);render()},
  selmus:el=>{view.pid=el.dataset.id;view.aid=null;view.from=null;view.sel=null;view.evTab=null;view.cerrando=false;view.gid=null;view.rolSel=null;view.panel=null;view.mas=false;view.otro=null;view.escOpen=null;if(['home','otros'].includes(view.tab))view.tab='dia';render();window.scrollTo(0,0)},
  recsoff:()=>{view.recsOff=true;render()},
  pleg:el=>{view.pleg={...(view.pleg||{}),[el.dataset.k]:!(view.pleg&&view.pleg[el.dataset.k])};render()},
  otroabre:el=>{view.otro=el.dataset.id;window.scrollTo(0,0);render()},
  otrocierra:()=>{view.otro=null;render()},
  otrojson:el=>{const r=DB.archivo.find(x=>x.id===el.dataset.id);if(r)guardaJson({v:1,nombre:r.nombre,curso:r.curso,curso_escolar:r.curso_escolar,datos:r.datos},r.nombre+(r.curso_escolar?'-'+r.curso_escolar:''))},
  otrodel:async el=>{const r=DB.archivo.find(x=>x.id===el.dataset.id);if(!r||!confirm('¿Borrar «'+r.nombre+'» del archivo? Si no tienes su JSON descargado, se pierde.'))return;if(await del('archivo',r.id)){view.otro=null;toast('Borrado del archivo');render()}},
  jsonbaja:()=>{const p=P();if(p)guardaJson(instantanea(p),p.nombre)},
  evtdel:async el=>{const e=DB.eventos.find(x=>x.id===el.dataset.id);if(!e)return;if(await upd('eventos',e.id,{tareas:tareasDe(e).filter(t=>t.id!==el.dataset.t)}))render()}
};
export const C_MUS={
  evf:async el=>{const e=DB.eventos.find(x=>x.id===el.dataset.id);if(!e)return;const f=el.dataset.f;let v=el.value;
    if(f==='evaluacion')v=+v;else if(f==='peso')v=num(v)||1;else if(f==='fecha')v=v||null;else v=v.trim();
    if(f==='nombre'&&!v)return render();
    if(await upd('eventos',e.id,{[f]:v}))render()},
  evsin:async el=>{if(await upd('eventos',el.dataset.id,{sin_tramites:el.checked}))render()},
  evtok:async el=>{const e=DB.eventos.find(x=>x.id===el.dataset.id);if(!e)return;if(await upd('eventos',e.id,{tareas:tareasDe(e).map(t=>t.id===el.dataset.t?{...t,ok:el.checked}:t)}))render()},
  evttxt:async el=>{const e=DB.eventos.find(x=>x.id===el.dataset.id);if(!e)return;const v=el.value.trim();if(!v)return render();await upd('eventos',e.id,{tareas:tareasDe(e).map(t=>t.id===el.dataset.t?{...t,t:v}:t)})}
};
export const F_MUS={
  evtarea:async d=>{const e=DB.eventos.find(x=>x.id===d.id),t=String(d.t||'').trim();if(!e||!t)return;if(await upd('eventos',e.id,{tareas:[...tareasDe(e),{id:uid(),t,ok:false}]}))render()},
  archivar:async d=>{const p=P();if(!p)return;if(!(await ins('archivo',{nombre:p.nombre,curso:p.curso,curso_escolar:String(d.curso_escolar||'').trim(),datos:instantanea(p)})))return;toast('Curso guardado en el archivo');render()},
  jsonimp:async d=>{let o;try{o=JSON.parse(d.json)}catch(e){return toast('Ese JSON no es válido: '+e.message,7000)}
    const q=o&&o.datos?o.datos:o,pr=(q&&q.proyecto)||{},nombre=String(o.nombre||pr.nombre||'').trim(),curso=(o.curso||pr.curso)==='4ESO'?'4ESO':'1BACH';
    if(!nombre)return toast('Falta el nombre del musical («nombre» o «proyecto.nombre»).',7000);
    if(await ins('archivo',{nombre,curso,curso_escolar:String(d.curso_escolar||o.curso_escolar||'').trim(),datos:q})){toast('Curso añadido al archivo');render()}}
};
