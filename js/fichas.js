import { COLORES, DB, MK, NOMBRE_COLOR, asgEvs, calcEval, calcFinal, descRol, fmtTopes, generoDe, marcaDe, reglas , rolClase, rolNom} from './calculo.js';
import { $, ES_JEFE, P, PUEDE_ROLES, alumnosDe, alumnosSel, alumnosVis, cerrDia, cerradaAlgunGrupo, esc, fmt, hoy, modoAlumno, nAl, nomDe, numDe, pct, rolesDe, view } from './datos.js';
import { agenda, estadoDe, fd } from './hoy.js';
import { rolesDeAl } from './evaluar.js';
import { evChecks, nivelSel } from './config.js';
import { plan, sesionesHechas } from './planifica.js';
export const incid=(p,a)=>DB.marcas.filter(m=>m.alumno_id===a.id&&(m.color==='naranja'||m.color==='rojo')).map(m=>({m,s:DB.sesiones.find(x=>x.id===m.sesion_id)})).filter(x=>x.s&&!x.s.sin_clase).sort((x,y)=>x.s.fecha.localeCompare(y.s.fecha));
export function vMotivosFicha(p){
  if(modoAlumno)return '';const a=DB.alumnos.find(x=>x.id===view.aid);if(!a)return '';
  const it=incid(p,a).reverse(),cnt={};it.forEach(({m})=>(m.motivos||[]).forEach(n=>cnt[n]=(cnt[n]||0)+1));
  return `<div class="card noprint" id="motivos"><h3 style="font-size:20px;margin-bottom:6px">Motivos y aspectos a mejorar</h3>${it.length?`<div style="margin-bottom:8px">${Object.entries(cnt).sort((x,y)=>y[1]-x[1]).map(([n,c])=>`<span class="chip">${esc(n)} · ${c}</span> `).join('')||'<span class="muted">Ninguna marca tiene motivo registrado todavía.</span>'}</div>${it.map(({m,s})=>{const ok=Array.isArray(m.motivos)&&m.motivos.length;
    return `<div class="fila"><div style="min-width:150px"><b>${fd(s.fecha)}</b><div class="muted" style="font-size:13px">${s.evaluacion}ª evaluación</div></div><i class="sh c-${m.color}" style="--p:${pct(p,m.color)}%"></i><div style="flex:1;min-width:200px">${ok?esc(m.motivos.join(' · ')):'<span class="chip y">sin motivo registrado</span>'}${m.motivo?`<div class="muted" style="font-size:13px">${esc(m.motivo)}</div>`:''}</div><button class="btn sm" data-act="motivosel" data-id="${m.id}">${ok?'Cambiar':'Añadir motivo'}</button></div>`}).join('')}`:'<span class="muted">Este alumno no tiene marcas en naranja ni en rojo.</span>'}</div>`;
}
export function vNotas(p){
  if(modoAlumno)return '';
  const ns=DB.notas.filter(n=>n.alumno_id===view.aid).sort((x,y)=>(y.fecha||'').localeCompare(x.fecha||'')||(y.created_at||'').localeCompare(x.created_at||''));
  return `<div class="card noprint"><h3 style="font-size:20px;margin-bottom:10px">Registro de notas del profesor</h3>
  <form data-form="nota"><div class="fg"><label>Fecha<input type="date" name="fecha" value="${hoy()}"></label></div><label>Anotación<textarea name="texto" required placeholder="Se ha esforzado mucho en el baile…"></textarea></label><div><button class="btn gold">Añadir al registro</button></div></form>
  <div style="margin-top:14px">${ns.length?ns.map(n=>`<div class="line" style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)"><div><b>${esc(n.fecha||'')}</b><div>${esc(n.texto)}</div></div><button class="btn sm red" data-act="delnota" data-id="${n.id}">Borrar</button></div>`).join(''):'<span class="muted">Todavía no hay anotaciones.</span>'}</div></div>`;
}
export function vStatsClase(p){
  const r=reglas(p),als=alumnosSel(p),ev=view.stEv||'all',ids=new Set(als.map(a=>a.id));
  const ses=DB.sesiones.filter(s=>s.proyecto_id===p.id&&cerradaAlgunGrupo(s)&&!s.sin_clase&&(ev==='all'||s.evaluacion===+ev)).sort((x,y)=>x.fecha.localeCompare(y.fecha));
  const col=(s,a)=>{const m=marcaDe(s.id,a.id);return m?m.color:'verde'},cuenta=(s,a)=>cerrDia(s,a.grupo_id);
  const val=c=>c==='falta'?(r.falta_sj_cuenta_cero?0:null):c==='falta_j'?null:Number(r.rubrica[c]);
  const cnt={verde:0,lima:0,amarillo:0,naranja:0,rojo:0,falta:0,falta_j:0};
  let total=0;ses.forEach(s=>als.forEach(a=>{if(cuenta(s,a)){cnt[col(s,a)]++;total++}}));
  const pc=n=>total?Math.round(n*1000/total)/10:0;
  const sec=(t,h)=>`<div class="card" style="margin:0"><h3 style="font-size:19px;margin-bottom:10px">${t}</h3>${h}</div>`;
  const kpi=(n,l)=>`<div class="card" style="text-align:center;margin:0"><div class="big">${n}</div><div class="muted">${l}</div></div>`;
  const bar=(l,n,max,c)=>`<div style="margin:7px 0"><div class="row" style="justify-content:space-between;font-size:13px"><span>${l}</span><b>${n}</b></div><div class="bar"><i style="width:${max?n*100/max:0}%;background:${c}"></i></div></div>`;
  const vacio='<span class="muted">Se rellenará cuando cierres días de clase.</span>';
  const vals=[];ses.forEach(s=>als.forEach(a=>{const v=val(col(s,a));if(v!==null)vals.push(v)}));
  const medio=vals.length?vals.reduce((t,v)=>t+v,0)/vals.length:null;
  const marcas=DB.marcas.filter(m=>ids.has(m.alumno_id)&&ses.some(s=>s.id===m.sesion_id)).length;
  const faltas=cnt.falta+cnt.falta_j;
  /* evolución por día */
  const dia=ses.map(s=>{const v=[];als.forEach(a=>{const x=val(col(s,a));if(x!==null)v.push(x)});return {f:s.fecha,k:s.clave||'clase',m:v.length?v.reduce((t,x)=>t+x,0)/v.length:null}});
  const cc=m=>m>=9?'#63d08f':m>=7?'#b9e35c':m>=5?'#f2bb43':m>=3?'#f08a3c':'#ef6f6f';
  /* faltas por día de la semana */
  const diasCl=new Set(ses.map(s=>new Date(s.fecha+'T12:00:00').getDay())),dsem=[0,0,0,0,0];ses.forEach(s=>als.forEach(a=>{const c=col(s,a);if(c==='falta'||c==='falta_j'){const d=new Date(s.fecha+'T12:00:00').getDay();if(d>=1&&d<=5)dsem[d-1]++}}));
  /* rachas y faltas por alumno */
  const rach=als.map(a=>{let m=0,c=0,f=0;ses.forEach(s=>{const k=col(s,a);if(k==='verde'){c++;m=Math.max(m,c)}else c=0;if(k==='falta'||k==='falta_j')f++});return {a,m,f}});
  const topR=[...rach].sort((x,y)=>y.m-x.m).filter(x=>x.m>0).slice(0,3),sinF=rach.filter(x=>!x.f),masF=[...rach].sort((x,y)=>y.f-x.f).filter(x=>x.f>0).slice(0,3);
  /* roles */
  const rs=rolesDe(p),asg=DB.asignaciones.filter(x=>ids.has(x.alumno_id)&&(ev==='all'||asgEvs(x).includes(+ev)));
  const porRol=rs.map(r=>({r,n:asg.filter(x=>x.rol_id===r.id).length}));
  const blq={};rs.forEach(r=>{const b=r.bloque||'Otros';blq[b]=blq[b]||new Set();asg.filter(x=>x.rol_id===r.id).forEach(x=>blq[b].add(x.alumno_id))});
  const bl=Object.entries(blq).map(([b,st])=>[b,st.size]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]);
  const multi=als.map(a=>({a,rs:rolesDeAl(a)})).filter(x=>x.rs.length>1).sort((x,y)=>y.rs.length-x.rs.length||y.rs.reduce((t,q)=>t+q.v,0)-x.rs.reduce((t,q)=>t+q.v,0)).slice(0,3);
  const conRol=als.filter(a=>asg.some(x=>x.alumno_id===a.id)).length;
  /* distribución de notas */
  const fin=als.map(a=>calcFinal(p,a).final).filter(x=>x!==null),B=[['Menos de 5',x=>x<5,'#ef6f6f'],['De 5 a 6,9',x=>x>=5&&x<7,'#f2bb43'],['De 7 a 8,9',x=>x>=7&&x<9,'#b9e35c'],['9 o más',x=>x>=9,'#63d08f']];
  /* nombre y primer apellido (pantalla para uso interno del profesor) */
  const nm=x=>{const a=x.a||x,n=nomDe(a),i=n.indexOf(','),pn=i<0?n:n.slice(i+1).trim().split(' ')[0],ap=i<0?'':n.slice(0,i).trim().split(' ')[0];return `<a href="#" class="lnk" data-act="ficha" data-id="${a.id}" title="${esc(n)}">${esc((pn+' '+ap).trim())}</a>`};
  const rest=agenda(p).filter(d=>d.tipo==='clase'&&d.fecha>=hoy()&&!['festivo','sinclase','cerrado'].includes(estadoDe(p,d))).length;
  const media=v=>v.reduce((t,x)=>t+x,0)/v.length,sd=v=>{const m=media(v);return Math.sqrt(media(v.map(x=>(x-m)**2)))};
  const stA=als.map(a=>{const v=[];ses.forEach(s=>{const x=val(col(s,a));if(x!==null)v.push(x)});const h=Math.floor(v.length/2);
    return {a,verdes:ses.filter(s=>col(s,a)==='verde').length,fsj:ses.filter(s=>col(s,a)==='falta').length,mej:v.length>=4?media(v.slice(h))-media(v.slice(0,h)):null,sd:v.length>=3?sd(v):null}});
  const mx=k=>stA.filter(x=>x[k]!==null&&x[k]>0).sort((x,y)=>y[k]-x[k])[0];
  const rec=(l,v)=>`<div class="row" style="justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span>${l}</span><b style="text-align:right">${v}</b></div>`;
  const best=dia.filter(d=>d.m!==null).sort((x,y)=>y.m-x.m),rV=mx('verdes'),rF=mx('fsj'),rM=mx('mej'),rS=mx('sd');
  const records=(rV?rec('Más días en verde',`${nm(rV)} · ${rV.verdes}`):'')+(topR[0]?rec('Mejor racha seguida',`${nm(topR[0])} · ${topR[0].m} días`):'')+(rF?rec('Más faltas sin justificar',`${nm(rF)} · ${rF.fsj}`):'')+(rM?rec('El remontador (más mejora)',`${nm(rM)} · +${fmt(rM.mej)}`):'')+(rS?rec('El de los altibajos',nm(rS)):'')+(best.length?rec('Día estrella del grupo',`<a href="#" class="lnk" data-act="irdia2" data-f="${best[0].f}" data-k="${best[0].k}">${fd(best[0].f)}</a> · ${fmt(best[0].m)}`):'')+(best.length>1?rec('Día más flojo',`<a href="#" class="lnk" data-act="irdia2" data-f="${best[best.length-1].f}" data-k="${best[best.length-1].k}">${fd(best[best.length-1].f)}</a> · ${fmt(best[best.length-1].m)}`):'');
  return `<div class="seg noprint">${[['all','Todo el curso'],['1','1ª eval.'],['2','2ª eval.'],['3','3ª eval.']].map(([k,l])=>`<button class="${ev===k?'on':''}" data-act="stfil" data-v="${k}">${l}</button>`).join('')}<button data-act="print" style="max-width:130px">Imprimir</button></div>
  <div class="grid3" style="margin-bottom:16px">${kpi(als.length,'alumnos')}${kpi(conRol+' / '+als.length,'con rol')}${kpi(ses.length,'días de clase cerrados')}${kpi(rest,'clases por delante')}${kpi(marcas,'marcas puestas')}${kpi(faltas,'faltas')}${kpi(medio===null?'—':fmt(medio),'color medio del grupo')}</div>
  <div class="grid2">
  ${sec('Colores del grupo',ses.length?`<div class="bar" style="height:20px;margin-bottom:10px">${COLORES.map(c=>`<i class="c-${c}" style="width:${pc(cnt[c])}%;background:var(--c)"></i>`).join('')}<i style="width:${pc(faltas)}%;background:var(--mut)"></i></div><div class="row">${COLORES.map(c=>`<span class="chip"><i class="sh c-${c}" style="--p:${pct(p,c)}%;width:12px;height:12px;vertical-align:-1px"></i> ${pc(cnt[c])} %</span>`).join('')}<span class="chip">Faltas ${pc(faltas)} %</span></div>`:vacio)}
  ${sec('Evolución del grupo por día',ses.length?`<div class="cols">${dia.map(d=>`<div title="${d.f}: ${d.m===null?'—':fmt(d.m)}" style="height:${d.m===null?0:Math.max(4,d.m*10)}%;background:${d.m===null?'transparent':cc(d.m)}"></div>`).join('')}</div><div class="row muted" style="justify-content:space-between;font-size:12px;margin-top:4px"><span>${esc(dia[0].f)}</span><span>${esc(dia[dia.length-1].f)}</span></div>`:vacio)}
  ${sec('Asistencia',ses.length?`<div class="big" style="margin-bottom:6px">${fmt(100-pc(faltas))} %</div><div class="muted" style="margin-bottom:8px">de asistencia del grupo</div>${sinF.length?`<div style="margin-bottom:8px"><b>Sin ninguna falta (${sinF.length}):</b> ${sinF.slice(0,8).map(nm).join(' · ')}${sinF.length>8?' …':''}</div>`:''}${masF.length?`<div><b>Con más faltas:</b> ${masF.map(x=>nm(x)+' ('+x.f+')').join(' · ')}</div>`:''}`:vacio)}
  ${sec('Faltas por día de la semana',ses.length&&faltas?['Lunes','Martes','Miércoles','Jueves','Viernes'].map((d,i)=>diasCl.has(i+1)?bar(d,dsem[i],Math.max(...dsem),'var(--bad)'):'').join(''):(ses.length?'<span class="muted">Ninguna falta registrada.</span>':vacio))}
  ${sec('Quién más falta (con y sin justificar)',ses.length&&faltas?(()=>{const l=als.map(a=>{let sj=0,j=0;ses.forEach(s=>{const c=col(s,a);if(c==='falta')sj++;else if(c==='falta_j')j++});return {a,sj,j,t:sj+j}}).filter(x=>x.t).sort((x,y)=>y.t-x.t||y.sj-x.sj).slice(0,8),mx=Math.max(1,...l.map(x=>x.t));return l.map(x=>`<div style="margin:7px 0"><div class="row" style="justify-content:space-between;font-size:13px"><span>${nm(x)}</span><b>${x.t}${x.sj&&x.j?` <small style="font-weight:400">(${x.sj} sin just. + ${x.j} just.)</small>`:x.j?' <small style="font-weight:400">just.</small>':' <small style="font-weight:400">sin just.</small>'}</b></div><div class="bar" style="display:flex"><i style="width:${x.sj*100/mx}%;background:var(--bad)"></i><i style="width:${x.j*100/mx}%;background:color-mix(in srgb,var(--mut) 60%,transparent)"></i></div></div>`).join('')})():'<span class="muted">Ninguna falta registrada.</span>')}
  ${sec('Racha de oro (días seguidos en verde)',topR.length?topR.map((x,i)=>`<div class="row" style="justify-content:space-between;padding:4px 0"><span>${['1.º','2.º','3.º'][i]} ${nm(x)}</span><b>${x.m} días</b></div>`).join(''):vacio)}
  ${sec('Récords de la clase',ses.length?(records||'<span class="muted">Aún no hay suficientes datos.</span>'):vacio)}
  ${sec('Motivos más frecuentes (naranja y rojo)',ses.length?(()=>{const idsS=new Set(ses.map(x=>x.id)),incAl=als.map(a=>({a,m:DB.marcas.filter(x=>x.alumno_id===a.id&&idsS.has(x.sesion_id)&&(x.color==='naranja'||x.color==='rojo'))})).filter(x=>x.m.length);if(!incAl.length)return '<span class="muted">No hay marcas en naranja ni en rojo.</span>';
    const mc={};incAl.forEach(x=>x.m.forEach(m=>(m.motivos||[]).forEach(n=>mc[n]=(mc[n]||0)+1)));const top=Object.entries(mc).sort((x,y)=>y[1]-x[1]).slice(0,7),sin=incAl.reduce((t,x)=>t+x.m.filter(m=>!Array.isArray(m.motivos)||!m.motivos.length).length,0);
    return (top.length?top.map(([n,c])=>bar(esc(n),c,top[0][1],'var(--bad)')).join(''):'<span class="muted">Aún no hay motivos registrados.</span>')+`<div style="margin-top:10px"><b>Más marcas:</b> ${[...incAl].sort((x,y)=>y.m.length-x.m.length).slice(0,4).map(x=>nm(x)+' ('+x.m.length+')').join(' · ')}</div>`+(sin?`<div class="muted" style="margin-top:6px">${sin} marca(s) sin motivo.</div>`:'')})():vacio)}
  ${sec('Reparto por bloque',bl.length?bl.map(([b,n])=>bar(esc(b),n,als.length||1,'var(--gold)')).join(''):'<span class="muted">Aún no hay roles repartidos.</span>')}
  ${sec('Roles más repartidos',(()=>{const t=[...porRol].filter(x=>x.n).sort((x,y)=>y.n-x.n).slice(0,5),v=porRol.filter(x=>!x.n&&!x.r.es_libre);return (t.length?t.map(x=>bar(esc(x.r.nombre),x.n,t[0].n,'var(--gold)')).join(''):'<span class="muted">Aún no hay roles repartidos.</span>')+(v.length?`<div style="margin-top:10px"><b>Sin cubrir:</b> ${v.map(x=>`<span class="chip">${esc(x.r.nombre)}</span>`).join(' ')}</div>`:'')})())}
  ${sec('Los multiusos (más roles)',multi.length?multi.map(x=>`<div style="padding:6px 0"><b>${nm(x)}</b> · ${x.rs.length} roles<div>${x.rs.map(q=>`<span class="rol">${esc(q.n)}</span>`).join('')}</div></div>`).join(''):'<span class="muted">Nadie tiene más de un rol todavía.</span>')}
  ${sec('Distribución de notas calculadas',fin.length?B.map(([l,fn,c])=>bar(l,fin.filter(fn).length,fin.length,c)).join(''):vacio)}
  </div><p class="muted" style="margin-top:14px">Las estadísticas usan solo los días de clase cerrados.</p>`;
}
export function detalleEv(p,a,x,e,alu){
  const r=reglas(p),forma=(c,v)=>`<i class="sh c-${c}" style="--p:${pct(p,c)}%;width:14px;height:14px"></i>`;
  const rl=x.roles.map(q=>`<span class="chip" style="display:inline-flex;align-items:center;gap:6px">${esc(q.nombre)} ${q.val?forma(q.val)+(alu?'':' '+fmt(q.vn)):'<span class="muted">sin valorar</span>'}</span>`).join(' ');
  const ac=x.actItems.map(({e:ev,v,c,falta,faltaJ,na,pend})=>`<span class="chip" style="display:inline-flex;align-items:center;gap:6px">${esc(ev.nombre)} ${falta?'· falta':c?forma(c)+(alu?'':' '+fmt(v)):faltaJ?'· justificada'+(!alu&&v!==null?' '+fmt(v):''):'· sin nota'}</span>`).join(' ');
  return `${rl?`<div style="margin-top:10px"><span class="muted" style="font-size:12px">Valoración de roles:</span> ${rl}</div>`:''}${ac?`<div style="margin-top:6px"><span class="muted" style="font-size:12px">Actuación:</span> ${ac}</div>`:''}${(!alu&&x.roles.length>1&&x.ses)?`<div style="margin-top:6px"><span class="muted" style="font-size:12px">Días por rol:</span> ${x.roles.map(q=>`<span class="chip">${esc(q.nombre)} · ${q.dias}</span>`).join(' ')}</div>`:''}${alu?'':`<div class="muted" style="font-size:13px;margin-top:8px">${x.clase===null?'':`Clase ${fmt(x.clase)}`}${x.act!==null?` · Actuación ${fmt(x.act)} (${r.peso_actuacion} %)`:''}${x.ses>0&&x.act===null?(x.hasAct?' · falta poner la nota de la actuación':' · no hay actuación en esta evaluación: créala en Musical → Actuaciones'):''}</div>`}`;
}
export function vFaltas(p){
  if(modoAlumno)return '';const a=DB.alumnos.find(x=>x.id===view.aid);if(!a)return '';
  const fl=DB.marcas.filter(m=>m.alumno_id===a.id&&(m.color==='falta'||m.color==='falta_j')).map(m=>({m,s:DB.sesiones.find(x=>x.id===m.sesion_id)})).filter(x=>x.s&&!x.s.sin_clase).sort((x,y)=>y.s.fecha.localeCompare(x.s.fecha));
  return `<div class="card noprint" id="faltas"><h3 style="font-size:20px;margin-bottom:6px">Faltas</h3>${fl.length?fl.map(({m,s})=>{const j=m.color==='falta_j';
    return `<div class="fila"><div style="min-width:150px"><b>${fd(s.fecha)}</b><div class="muted" style="font-size:13px">${s.evaluacion}ª evaluación${s.tipo==='extra'?' · '+esc(s.nombre):''}</div></div><span class="stchip ${j?'':'fill'}" style="--k:${j?'var(--j-bg)':'var(--f-bg)'};${j?'color:var(--ink)':'color:var(--f-fg);border-color:var(--f-bd)'}">${j?'Justificada':'Sin justificar'}</span>${j?`<input style="flex:1;min-width:160px;min-height:38px" value="${esc(m.motivo||'')}" placeholder="Motivo (médico, familia…)" aria-label="Motivo" data-chg="motivo" data-id="${m.id}">`:'<span style="flex:1"></span>'}<button class="btn sm ${j?'':'gold'}" data-act="fjust" data-id="${m.id}">${j?'Quitar justificación':'Justificar'}</button></div>`}).join(''):'<span class="muted">Este alumno no tiene faltas.</span>'}</div>`;
}
export function panelRoles(p){
  const a=DB.alumnos.find(x=>x.id===view.panel.aid);if(!a)return '';
  const as=DB.asignaciones.filter(x=>x.alumno_id===a.id),rs=rolesDe(p);
  const tot=e=>{const c=calcEval(p,a,e);return fmt(c.maxDia)};
  return `<div class="ov" data-act="cerrarpanel"></div><aside class="panel-roles" role="dialog" aria-modal="true" aria-label="Roles de ${esc(nomDe(a))}">
  <div class="pr-head"><div><div class="muted" style="font-size:12px">Roles de</div><h2>${nAl(a)}</h2></div><button class="btn sm" data-act="cerrarpanel">Cerrar</button></div>
  <div class="muted" style="font-size:13px;margin:8px 0 4px">Marca en qué evaluaciones cuenta cada rol. Las evaluaciones que no marques no cambian. Con varios roles, la nota de cada día los suma, con un máximo de 10.</div>
  ${as.length?as.map(x=>{const ro=DB.roles.find(q=>q.id===x.rol_id)||{},ad=x.valor_adaptado!==null&&x.valor_adaptado!==undefined;
    return `<div class="pr-item"><div class="row" style="justify-content:space-between"><span class="rol ${rolClase(ro)}">${esc(rolNom(ro,x,a))} <small>${fmtTopes(ro,x)}</small></span><span class="row" style="gap:6px">${ad&&ES_JEFE?`<button class="btn sm" data-act="quitaad" data-id="${x.id}">Quitar adaptado</button>`:''}<button class="btn sm red" data-act="delasg" data-id="${x.id}">Quitar rol</button></span></div>
    <div class="muted" style="font-size:12.5px;margin-top:6px">${esc(descRol(ro,x))}</div>
    <label style="margin-top:8px">Personaje o tarea (opcional)<input value="${esc(x.personaje||'')}" data-chg="personaje" data-id="${x.id}" placeholder="Tess, Jai, luces de la escena 3…"></label>
    ${nivelSel(x,ro)||ES_JEFE?`<div class="fg">${nivelSel(x,ro)?`<label>Nivel${nivelSel(x,ro)}</label>`:''}${ES_JEFE?`<label>Nota máxima adaptada<input type="number" step="0.5" min="0" max="10" placeholder="la del rol" value="${ad?x.valor_adaptado:''}" data-chg="adapt" data-id="${x.id}"></label>`:''}</div>`:''}${evChecks(x)}</div>`}).join(''):'<div class="chip r" style="margin:10px 0">Sin ningún rol</div>'}
  <label style="margin-top:6px">Añadir un rol<select data-chg="addrol" data-a="${a.id}"><option value="">+ Elegir rol…</option>${rs.filter(r=>!as.some(x=>x.rol_id===r.id)).map(r=>`<option value="${r.id}">${esc(r.nombre)} (${fmtTopes(r)})</option>`).join('')}</select></label>
  <div class="muted" style="font-size:12px;margin-top:6px">Un rol nuevo cuenta desde la evaluación actual en adelante.</div>
  <div class="card" style="margin:16px 0 0"><b>Máximo que suman sus roles en un día</b><div class="muted" style="margin-top:4px">1ª: ${tot(1)} · 2ª: ${tot(2)} · 3ª: ${tot(3)}</div></div></aside>`;
}
export function overlays(p){
  if(!p)return '';
  if(view.motivo){const kind=view.motivo.kind||'marca',kd=MK[kind],m=kd.arr().find(x=>x.id===view.motivo.mid);if(m){const isMr=kind==='mrol',rid=view.motivo.rol,rolK=kd.ambito==='rol',a=DB.alumnos.find(x=>x.id===m.alumno_id),se=m.sesion_id?DB.sesiones.find(x=>x.id===m.sesion_id):null,ro=(isMr?rid:m.rol_id)?DB.roles.find(x=>x.id===(isMr?rid:m.rol_id)):null,colM=isMr?((m.colores_rol||{})[rid]||m.color):m.color,r=reglas(p),cat=r.motivos.filter(x=>rolK?x.a!=='dia':x.a!=='rol'),sel=isMr?(((m.motivos_rol||{})[rid])||[]):(Array.isArray(m.motivos)?m.motivos:[]);
    return `<div class="ov" data-act="cerrarmotivo"></div><div class="modal" role="dialog" aria-modal="true"><h3 style="display:flex;align-items:center;gap:10px"><i class="sh c-${colM}" style="--p:${pct(p,colM)}%;width:26px;height:26px"></i>¿Por qué ${colM}?</h3><div class="muted">${esc(nomDe(a))}${se?' · '+fd(se.fecha):''}${ro?' · rol «'+esc(ro.nombre)+'»':''}. Elige al menos un motivo: queda como evidencia.</div><div class="mchips">${cat.map(x=>`<button type="button" class="mchip ${sel.includes(x.n)?'on':''}" data-act="motivotoggle" data-k="${kind}" data-m="${m.id}" data-r="${rid||''}" data-n="${esc(x.n)}">${esc(x.n)}</button>`).join('')||'<span class="muted">No hay motivos definidos.</span>'}</div>${isMr?'':`<label>Comentario (opcional)<input value="${esc(rolK?(m.comentario||''):(m.motivo||''))}" data-chg="${rolK?'comval':'motivo'}" data-k="${kind}" data-id="${m.id}" placeholder="Algo más que quieras anotar…"></label>`}<div class="row" style="margin-top:12px"><button class="btn gold" data-act="cerrarmotivo">Listo</button>${sel.length?'':'<span class="muted" style="font-size:13px">Sin motivo no se podrá cerrar.</span>'}</div></div>`}}
  if(view.hoja){const r=reglas(p);return `<div class="ov" data-act="cerrarhoja"></div><div class="modal" role="dialog" aria-modal="true"><h3>Qué significa cada color</h3>${COLORES.map(c=>`<div class="hoja-row"><i class="sh c-${c}" style="--p:${pct(p,c)}%;width:30px;height:30px"></i><div><b>${NOMBRE_COLOR[c]}</b><div class="muted">${esc(r.hoja[c])}</div></div></div>`).join('')}<div class="row" style="margin-top:12px"><button class="btn" data-act="cerrarhoja">Cerrar</button><button class="btn gold" data-act="pdfhoja">PDF para el aula</button></div></div>`}
  if(view.pulir&&view.pulir.keys.length){const els=plan(p).todos,h=sesionesHechas(p);
    return `<div class="ov" data-act="pulidocierra"></div><div class="modal" role="dialog" aria-modal="true"><h3>¿Está pulido?</h3><div class="muted" style="margin-bottom:10px">Lo trabajado el ${fd(view.pulir.fecha)} ya ha llegado a las sesiones previstas. Si dices «Sí», pasa a pulido y a partir de ahora trabajarlo contará como repaso. Con «Aún no» seguirá sumando sesiones y te lo volveré a preguntar.</div>${view.pulir.keys.map(k=>{const e=els.find(x=>x.k===k);return e?`<div class="fila" style="padding:8px 0;border-top:1px solid var(--line)"><div style="flex:1;min-width:150px"><b>${e.kind==='b'?'♪ ':''}${esc(e.nombre)}</b><div class="muted" style="font-size:12.5px">${h.get(k)||0} sesiones trabajadas · previstas ${e.prev}</div></div><button class="btn gold" data-act="pulido" data-k="${k}" data-v="si">Sí, pulido</button><button class="btn" data-act="pulido" data-k="${k}" data-v="no">Aún no</button></div>`:''}).join('')}<div class="row" style="margin-top:12px"><button class="btn" data-act="pulidocierra">Decidir más tarde</button></div></div>`}
  if(view.panel&&PUEDE_ROLES())return panelRoles(p);
  if(view.nota){const a=DB.alumnos.find(x=>x.id===view.nota.aid);if(a)return `<div class="ov" data-act="cerrarnota"></div><div class="modal" role="dialog" aria-modal="true"><h3>Nota sobre ${esc(nomDe(a))}</h3><div class="muted" style="margin-bottom:10px">Se guarda en su registro de notas con la fecha ${fd(view.nota.fecha)}.</div><form data-form="notarapida"><textarea name="texto" required placeholder="Está mirando el móvil…"></textarea><div class="row"><button class="btn gold">Guardar nota</button><button type="button" class="btn" data-act="cerrarnota">Cancelar</button></div></form></div>`}
  if(view.buscar)return `<div class="ov" data-act="cerrarbuscar"></div><div class="modal" role="dialog" aria-modal="true" aria-label="Buscar alumno"><input id="qalumno" placeholder="Buscar alumno por nombre o número…" autocomplete="off" aria-label="Buscar alumno"><div id="bres"></div></div>`;
  return '';
}
export function pintaBuscar(q){const p=P(),norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),t=norm(q).trim();
  const r=alumnosVis(p).filter(a=>!t||norm(nomDe(a)).includes(t)||String(numDe(a)||'')===t).slice(0,12);
  $('#bres').innerHTML=r.length?r.map(a=>`<button class="btn res" data-act="ficha" data-id="${a.id}">${nAl(a)}</button>`).join(''):'<div class="muted" style="padding:10px 4px">No hay nadie con ese nombre.</div>'}
