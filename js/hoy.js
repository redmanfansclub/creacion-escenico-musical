import { COLORES, rolClase, rolNom, DB, apDe, asgEvs, calcEval, evCerrada, pendMotivo, pendMotivoRol, pendRol, reglas, rolesPorDefecto } from './calculo.js';
import { GID, P, PUEDE_ROLES, YO, alumnosDe, cerrDia, esc, evDeFecha, fmt, hoy, ins, nAl, nomDe, pct, verVal, view } from './datos.js';
import { grupoSel, head, subtabs } from './marco.js';
import { pendientesVal, vHoyAp } from './evaluar.js';
import { vRecs } from './musical.js';
import { vDiario, vTrabajo } from './diario.js';
export function vDia(p){
  const ap=YO&&YO.tipo==='apoyo';
  if(view.sub==='diario')return head(p,'',ap?'':vRecs(p),subtabs([['hoy','Hoy'],['diario','Diario']],'diario','sub'))+vDiario(p);
  return head(p,'',ap?'':vRecs(p),subtabs([['hoy','Hoy'],['diario','Diario']],'hoy','sub'))+grupoSel(p)+(ap?vHoyAp(p):vHoy(p));
}
/* ---------- calendario ---------- */
export const DOW=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],DOWL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
export const fd=f=>f?f.split('-').reverse().join('/'):'';
export const HORAS_DEF=[{n:'1ª',ini:'08:30',fin:'09:25'},{n:'2ª',ini:'09:25',fin:'10:20'},{n:'3ª',ini:'10:20',fin:'11:15'},{n:'Recreo',ini:'11:15',fin:'11:45',recreo:true},{n:'4ª',ini:'11:45',fin:'12:40'},{n:'5ª',ini:'12:40',fin:'13:35'},{n:'6ª',ini:'13:35',fin:'14:30'}];
export function horarioDe(p){const h=(p&&p.horario)||{};return {horas:(h.horas&&h.horas.length)?h.horas:HORAS_DEF,clases:h.clases||[],festivos:h.festivos||[],evals:h.evals||[],inis:h.inis||[],desde:h.desde||''}}
export const addD=(f,n)=>{const d=new Date(f+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
export function evDe(p,f){const h=horarioDe(p),[a,b]=h.evals;if(!(a&&b))return evDeFecha(f);const s2=h.inis[0]||addD(a,1),s3=h.inis[1]||addD(b,1),fin=p.fecha_fin||'9999-12-31';return f<=a?1:f<s2?0:f<=b?2:f<s3?0:f<=fin?3:0}
export function evDeSeguro(p,f){const e=evDe(p,f);if(e)return e;const h=horarioDe(p),[a,b]=h.evals;return f<(h.inis[0]||addD(a,1))?1:f<(h.inis[1]||addD(b,1))?2:3}
export const evActual=p=>evDeSeguro(p,hoy());
export const evR=p=>view.evRoles||evActual(p);
export const evsDesde=p=>{const e=evActual(p);return [1,2,3].filter(v=>v>=e)};

export function listaEval(p,ag,e){const ev=d=>d.ses?d.ses.evaluacion:evDeSeguro(p,d.fecha),nc=d=>['festivo','sinclase'].includes(estadoDe(p,d)),l=ag.filter(d=>ev(d)===e);while(l.length&&nc(l[0]))l.shift();while(l.length&&nc(l[l.length-1]))l.pop();return l}
export const festivoDe=(p,f)=>horarioDe(p).festivos.find(x=>f>=x.ini&&f<=(x.fin||x.ini));
export function diasGenerados(p){
  const h=horarioDe(p),ini=[p.fecha_inicio||'',h.desde||''].sort().pop(),fin=p.fecha_fin||hoy(),out=[];
  if(!ini||!h.clases.length)return out;
  const d=new Date(ini+'T12:00:00');
  for(let k=0;k<900;k++,d.setDate(d.getDate()+1)){
    const f=d.toISOString().slice(0,10);if(f>fin)break;
    h.clases.filter(c=>+c.dia===d.getDay()).forEach(c=>{if(evDe(p,f)===0)return;const hr=h.horas.find(x=>x.n===c.hora)||{};out.push({fecha:f,clave:'clase',hora:c.hora,ini:hr.ini,fin:hr.fin,festivo:festivoDe(p,f)})});
  }
  return out;
}
export const MOTIVOS_SC=['Festivo','Huelga','Profesor ausente (con guardia)','Actividad del centro','Otro'];
export const optsMotivoSC=cur=>MOTIVOS_SC.map(m=>`<option value="${m}" ${cur===m?'selected':''}>${m}</option>`).join('')+(cur&&!MOTIVOS_SC.includes(cur)?`<option selected>${esc(cur)}</option>`:'');
export const sesDe=(p,f,k)=>DB.sesiones.find(s=>s.proyecto_id===p.id&&s.fecha===f&&(s.clave||'clase')===k);
export function agenda(p){
  const m=new Map();
  diasGenerados(p).forEach(d=>m.set(d.fecha+'|'+d.clave,{...d,tipo:'clase',peso:1,nombre:''}));
  DB.sesiones.filter(s=>s.proyecto_id===p.id).forEach(s=>{const k=s.fecha+'|'+(s.clave||'clase'),g=m.get(k)||{fecha:s.fecha,clave:s.clave||'clase',festivo:festivoDe(p,s.fecha)};m.set(k,{...g,tipo:s.tipo||'clase',peso:Number(s.peso??1),nombre:s.nombre||''})});
  return [...m.values()].map(d=>({...d,ses:sesDe(p,d.fecha,d.clave)})).sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.clave.localeCompare(b.clave));
}
export function estadoDe(p,d){const s=d.ses,g=GID();if(s&&s.sin_clase)return 'sinclase';if(s&&cerrDia(s,g))return 'cerrado';if(d.festivo&&!s)return 'festivo';const n=s?DB.marcas.filter(x=>x.sesion_id===s.id&&DB.alumnos.some(a=>a.id===x.alumno_id&&a.grupo_id===g)).length:0;return n?'curso':'pend'}
export const pendientes=p=>{const hy=hoy();return agenda(p).filter(d=>d.tipo==='clase'&&d.fecha<=hy&&['pend','curso'].includes(estadoDe(p,d)))};
export const diasSinCerrar=(p,e)=>listaEval(p,agenda(p),e).filter(d=>d.tipo==='clase'&&d.fecha<=hoy()&&['pend','curso'].includes(estadoDe(p,d)));
export function selActual(p,ag){
  const v=view.sel;if(v){const d=ag.find(x=>x.fecha===v.fecha&&x.clave===v.clave);if(d)return d}
  return defDia(p,ag);
}
/* El día que se abre por defecto: hoy o, si hoy no hay clase, el último día de clase que ya ha llegado */
export function defDia(p,ag){
  const hy=hoy(),hoyClase=ag.filter(d=>d.tipo==='clase'&&d.fecha<=hy&&!['festivo','sinclase'].includes(estadoDe(p,d)));
  if(hoyClase.length)return hoyClase[hoyClase.length-1];
  const pas=ag.filter(d=>d.fecha<=hy&&estadoDe(p,d)!=='festivo');
  return pas.length?pas[pas.length-1]:(ag.find(d=>estadoDe(p,d)!=='festivo')||ag[0]);
}
export async function sesionSel(p){const d=selActual(p,agenda(p));if(!d)return null;if(d.ses)return d.ses;const r=await ins('sesiones',{proyecto_id:p.id,fecha:d.fecha,clave:d.clave,tipo:'clase',nombre:'',peso:1,evaluacion:evDeSeguro(p,d.fecha),cerrada:false,sin_clase:false});return r&&r[0]}
export const IC={
  fin:'<svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="6" width="9" height="6.5" rx="1.5" fill="currentColor"/><path d="M4.5 6V4.5a2.5 2.5 0 0 1 5 0V6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  curso:'<svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 1.5A5.5 5.5 0 0 1 7 12.5z" fill="currentColor"/></svg>',
  pend:'<svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="2.5 2"/></svg>',
  fest:'<svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  ok:'<svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>'
};
IC.dl='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>';
IC.undo='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
IC.edit='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
IC.nota='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-5.5A8 8 0 1 1 21 12z"/></svg>';
IC.lupa='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
export const stCol={pend:'var(--st-ini)',curso:'var(--st-prog)',cerrado:'var(--st-fin)',festivo:'var(--mut)',sinclase:'var(--mut)'},stTxt={pend:'Pendiente',curso:'En curso',cerrado:'Cerrado',festivo:'Festivo',sinclase:'Sin clase'},stIc={pend:IC.pend,curso:IC.curso,cerrado:IC.fin,festivo:IC.fest,sinclase:IC.fest};
export function colorBtns(cur,act,extra,off,motivo,sinFalta){
  const r=reglas(P()).rubrica;
  return `<div class="mk${sinFalta?' sf':''}">${motivo||COLORES.map(c=>`<button class="cb c-${c} ${cur===c?'on':''}" style="--p:${pct(P(),c)}%" data-act="${act}" data-c="${c}" ${extra||''} ${off?'disabled':''} aria-label="${c}"><i class="sh"></i>${verVal?`<small>${r[c]}</small>`:''}</button>`).join('')}${sinFalta?'':`<button class="fb ${cur==='falta'?'f':''} ${cur==='falta_j'?'j':''}" data-act="${act}" data-c="falta" ${extra||''} ${off?'disabled':''}><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${cur==='falta_j'?'M2.5 7.5l3 3 6-7':'M3 3l8 8M11 3l-8 8'}"/></svg>${cur==='falta_j'?'Justificada':'Falta'}</button>`}</div>`;
}
/* Icono de una marca: el mismo del Día a día (cuadrado del color con su círculo de nota, o botón de falta), para usarlo también en Mes */
export const iconoMarca=(c,p,cls='')=>c==='falta'||c==='falta_j'
  ?`<span class="fb ${c==='falta'?'f':'j'} ${cls}"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${c==='falta_j'?'M2.5 7.5l3 3 6-7':'M3 3l8 8M11 3l-8 8'}"/></svg></span>`
  :`<span class="cb on c-${c} ${cls}" style="--p:${pct(p,c)}%"><i class="sh"></i></span>`;
export let stripLeft=null,stripN=0;
export function vHoy(p){
  const als=alumnosDe(p,GID()),ag=agenda(p);
  const extra=YO?'':`<details class="card noprint" style="margin-top:12px"><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Añadir un día extra (ensayo, Vico, función…)</summary><form data-form="extra" style="margin-top:12px"><div class="fg"><label>Qué es<input name="nombre" list="extras" required placeholder="Ensayo extra"><datalist id="extras"><option value="Ensayo extra"><option value="Ensayo en el Teatro Vico"><option value="Función"></datalist></label><label>Fecha<input type="date" name="fecha" value="${hoy()}" required></label><label>Cuánto cuenta<select name="peso"><option value="0.5">La mitad (×0,5)</option><option value="1" selected>Como un día normal (×1)</option><option value="2">El doble (×2)</option></select></label><label>Otro valor (opcional)<input type="number" step="0.1" min="0.1" name="peso_otro" placeholder="por ejemplo 3"></label></div><div><button class="btn gold">Añadir</button></div></form></details>`;
  if(!ag.length)return `<div class="phone"><div class="card"><b>Todavía no hay días de clase.</b><p class="muted">Configura tus días y horas en Configuración → Horario y calendario, o añade un día extra.</p><button class="btn gold" data-act="irhorario">Ir al horario</button></div>${extra}</div>`;
  const sel=selActual(p,ag),est=estadoDe(p,sel),s=sel.ses,ev=s?s.evaluacion:evDeSeguro(p,sel.fecha);
  const marks=s?DB.marcas.filter(m=>m.sesion_id===s.id):[],pend=als.filter(a=>!marks.some(m=>m.alumno_id===a.id)&&!(s&&apDe(s.id,a.id))),otrosPend=pendientes(p).filter(d=>!(d.fecha===sel.fecha&&d.clave===sel.clave)),falMot=als.filter(a=>{const m=marks.find(x=>x.alumno_id===a.id);return m&&(pendMotivo(m)||pendMotivoRol(m))}),falRol=als.filter(a=>{const m=marks.find(x=>x.alumno_id===a.id);return m&&pendRol(m,ev)});
  const rest=ag.filter(d=>d.tipo==='clase'&&d.fecha>=hoy()&&!['festivo','sinclase','cerrado'].includes(estadoDe(p,d))).length;
  const evOf=d=>d.ses?d.ses.evaluacion:evDeSeguro(p,d.fecha);
  const tab=view.evTab||evOf(sel),lst=listaEval(p,ag,tab),idx=lst.findIndex(d=>d.fecha===sel.fecha&&d.clave===sel.clave);
  const btnDia=d=>{const e=estadoDe(p,d),on=d.fecha===sel.fecha&&d.clave===sel.clave;return `<button class="dia ${on?'sel':''}" style="--k:${stCol[e]}" data-act="dia" data-f="${d.fecha}" data-k="${d.clave}"><b>${DOW[new Date(d.fecha+'T12:00:00').getDay()]} ${d.fecha.slice(8)}/${d.fecha.slice(5,7)}</b><span style="color:var(--k)">${stIc[e]}</span><span class="muted">${d.tipo==='extra'?'Extra ×'+fmt(d.peso):stTxt[e]}</span></button>`};
    const evBtns=`<div class="seg ev3">${[1,2,3].map(e=>`<button class="${tab===e?'on':''} ${e===evActual(p)?'cur':''}" data-act="evtab" data-v="${e}">${e}ª evaluación</button>`).join('')}</div>`;
  const df=defDia(p,ag),first=lst[0],last=lst[lst.length-1],gb=(d,t,c)=>`<button class="btn sm navb ${c||''}" data-act="dia" data-f="${d.fecha}" data-k="${d.clave}">${t}</button>`,esDef=df&&df.fecha===sel.fecha&&df.clave===sel.clave;
  const navb=lst.length?`<div class="navb-row">${idx!==0?gb(first,'« Primer día'):'<span></span>'}${df&&!esDef?gb(df,df.fecha===hoy()?'Ir a hoy':'Ir al último evaluado','gold'):'<span></span>'}${idx!==lst.length-1?gb(last,'Último día »'):'<span></span>'}</div>`:'';
  const nav=lst.length?`${navb}<div class="strip win" id="stripwin">${lst.map(btnDia).join('')}</div><details class="drawer"><summary>Ver todos los días de la ${tab}ª evaluación (${lst.length})</summary><div class="strip all">${lst.map(btnDia).join('')}</div></details>`:`<div class="card muted">No hay días de clase en la ${tab}ª evaluación. Revisa el horario y las fechas en Configuración.</div>`;
  const horaTxt=sel.ini?` · ${sel.hora} hora (${sel.ini}–${sel.fin})`:'';
  const cab=`${evBtns}${nav}<div class="muted" style="margin:8px 0">${DOWL[new Date(sel.fecha+'T12:00:00').getDay()]} ${fd(sel.fecha)}${horaTxt}${sel.tipo==='extra'?' · '+esc(sel.nombre)+' ×'+fmt(sel.peso):''}</div>${vTrabajo(p,sel.fecha)}`;
  if(est==='festivo')return `<div class="phone">${cab}<div class="card"><b>Festivo${festivoDe(p,sel.fecha)?': '+esc(festivoDe(p,sel.fecha).nombre||''):''}</b><p class="muted">Este día no cuenta para la nota. Para cambiarlo, edita los festivos en Configuración → Horario y calendario.</p></div>${extra}</div>`;
  if(est==='sinclase')return `<div class="phone">${cab}<div class="card"><b>Sin clase${sel.ses&&sel.ses.motivo?': '+esc(sel.ses.motivo):''}</b><p class="muted">No cuenta para la nota de nadie.</p>${YO?'':`<label>Motivo<select data-chg="sinmotcambia" data-id="${sel.ses.id}">${optsMotivoSC(sel.ses.motivo||'Otro')}</select></label><button class="btn gold" style="margin-top:10px" data-act="convertir" data-f="${sel.fecha}" data-k="${sel.clave}">Convertir en día de clase</button>`}</div>${extra}</div>`;
  const lstE=listaEval(p,ag,ev).filter(d=>d.tipo==='clase'&&!['festivo','sinclase'].includes(estadoDe(p,d))),ult=lstE.slice(-2),pv=pendientesVal(p,ev,GID());
  const finBanner=(!evCerrada(p,ev,GID())&&ult.length&&sel.fecha>=ult[0].fecha&&pv>0)?`<div class="warn" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>Últimos días de la ${ev}ª evaluación: faltan ${pv} valoración(es) de roles.</span><button class="btn sm" data-act="irfin" data-e="${ev}">Ir a Fin de evaluación</button></div>`:'';
  const evC=evCerrada(p,ev,GID()),locked=est==='cerrado'||evC,cierre=!!view.cerrando&&!locked,lista=cierre?als.filter(a=>pend.includes(a)||falMot.includes(a)||falRol.includes(a)):als,r=reglas(p);
  return `<div class="phone">${cab}
  <div class="row" style="margin-bottom:8px"><span class="stchip ${locked?'fill':''}" style="--k:${stCol[est]}">${stIc[est]}${stTxt[est]}${est==='curso'||est==='pend'?' · '+(als.length-pend.length)+' de '+als.length:''}</span>${sel.tipo==='clase'?`<span class="muted" style="font-size:13px">Quedan ${rest} clase(s) por delante</span>`:''}${als.length&&!locked?`<span class="row cierra-r" style="margin-left:auto;gap:6px">${cierre?'<button class="btn sm" data-act="vertodos">Ver todos</button>':''}<button class="btn sm cierra" data-act="cerrar">Cerrar el día</button></span>`:''}<button class="ib" style="${als.length&&!locked?'':'margin-left:auto;'}font-weight:800" title="Qué significa cada color" aria-label="Qué significa cada color">?</button></div>
  <div class="prog"><i style="width:${als.length?(als.length-pend.length)*100/als.length:0}%"></i></div>${finBanner}${otrosPend.length?`<div class="warn">Tienes ${otrosPend.length} día${otrosPend.length>1?'s':''} anterior${otrosPend.length>1?'es':''} sin cerrar: ${otrosPend.map(d=>`<button class="btn sm" style="margin:2px 4px 2px 0" data-act="irdia" data-f="${d.fecha}" data-k="${d.clave}">${DOW[new Date(d.fecha+'T12:00:00').getDay()].slice(0,3)} ${fd(d.fecha).slice(0,5)}</button>`).join('')}</div>`:''}
  ${locked?(evC?`<div class="lockbar"><span>La ${ev}ª evaluación de este grupo está cerrada: ya no se pueden cambiar sus días.</span></div>`:'<div class="lockbar"><span>Día cerrado: no se puede cambiar.</span><button class="btn" data-act="reabrir" style="margin-left:auto">Reabrir</button></div>'):''}
  ${cierre?((pend.length||falMot.length||falRol.length)?`<div class="warn r">${pend.length?`Faltan ${pend.length} alumno(s) por marcar. `:''}${falMot.length?`Falta el motivo de ${falMot.length} alumno(s) en naranja o rojo. `:''}${falRol.length?`Falta elegir el rol de ${falRol.length} alumno(s). `:''}El día no se cierra hasta completarlo.</div>`:'<div class="warn" style="background:var(--ok);color:#fff">Todo completo. Ya puedes cerrar el día.</div>'):''}
  <div class="${locked?'locked':''}"><div class="cards lista-hoy">${lista.length?lista.map(a=>{const m=marks.find(x=>x.alumno_id===a.id),ap=s?apDe(s.id,a.id):null,c=m?m.color:null,has=!!c||!!ap,col=COLORES.includes(c)?`var(--c-${c})`:c==='falta'?'var(--f-bd)':c==='falta_j'?'var(--j-bg)':'var(--line)';
    const cv=calcEval(p,a,ev),rls=DB.asignaciones.filter(x=>x.alumno_id===a.id&&asgEvs(x).includes(ev)).map(x=>DB.roles.find(q=>q.id===x.rol_id)).filter(Boolean);
    const asgM={};DB.asignaciones.filter(x=>x.alumno_id===a.id).forEach(x=>asgM[x.rol_id]=x);const pjm={};DB.asignaciones.filter(x=>x.alumno_id===a.id).forEach(x=>pjm[x.rol_id]=x.personaje||'');
    const tmpKey=sel.fecha+'|'+sel.clave+'|'+a.id,actv=(m&&Array.isArray(m.roles_dia)&&m.roles_dia.length)?m.roles_dia:((view.rolesTmp&&view.rolesTmp[tmpKey])||(m?[]:rolesPorDefecto(a.id,ev,sel.fecha))),multi=rls.length>1,needR=multi&&!actv.some(x=>rls.some(q=>q.id===x))&&!(m&&(c==='falta'||c==='falta_j'));
    const chips=rls.length?rls.map(ro=>`<button type="button" class="rolchip tg ${rolClase(ro)} ${actv.includes(ro.id)||!multi?'on':''}" data-act="roldia" data-a="${a.id}" data-r="${ro.id}" ${locked||!multi?'disabled':''} title="${multi?'Pulsa los roles que ha hecho hoy':'Su único rol'}">${esc(rolNom(ro,asgM[ro.id],a))}${pjm[ro.id]?`<small style="opacity:.6;font-weight:500;margin-left:5px">· ${esc(pjm[ro.id])}</small>`:''}</button>`).join('')+(needR&&!locked?'<span class="chip r">¿Qué rol ha hecho?</span>':''):`<span class="rolchip" ${PUEDE_ROLES()?`data-act="rolespanel" data-id="${a.id}" style="cursor:pointer"`:''}>sin rol${PUEDE_ROLES()?' · añadir':''}</span>`;
    const lk=`data-act="ficha" data-id="${a.id}" data-go="faltas" style="cursor:pointer" title="Ver sus faltas"`;
    const av=cv.fj>=r.aviso_rojo?`<span class="chip r" ${lk}>${cv.fj} justif.</span>`:cv.fj>=r.aviso_amarillo?`<span class="chip y" ${lk}>${cv.fj} justif.</span>`:'';
    const motChips=(m&&(c==='naranja'||c==='rojo'))?(Array.isArray(m.motivos)?(m.motivos.length?`<span class="chip" style="cursor:pointer" data-act="motivosel" data-id="${m.id}" title="Cambiar los motivos">${esc(m.motivos[0])}${m.motivos.length>1?' +'+(m.motivos.length-1):''}</span>`:`<span class="chip r" style="cursor:pointer" data-act="motivosel" data-id="${m.id}">Falta el motivo</span>`):`<span class="chip y" style="cursor:pointer" data-act="motivosel" data-id="${m.id}">sin motivo</span>`):'';
    const apChip=ap?`<span class="chip" style="display:inline-flex;align-items:center;gap:6px" title="Valoración del apoyo de lengua">Apoyo <i class="sh c-${ap.color}" style="--p:${pct(p,ap.color)}%;width:14px;height:14px"></i></span>${m&&c!=='falta'&&c!=='falta_j'&&c!==ap.color?`<button class="btn sm" data-act="elige" data-k="marca" data-id="${m.id}">${m.elige_ap?'Usar la mía':'Usar la suya'}</button>`:''}`:'';
    const idsAct=(m&&Array.isArray(m.roles_dia))?m.roles_dia.filter(x=>rls.some(q=>q.id===x)):[];
    const miniRoles=(m&&c!=='falta'&&c!=='falta_j'&&idsAct.length>=2)?`<div class="rf">${idsAct.map(rid=>{const ro=rls.find(q=>q.id===rid),cr=(m.colores_rol||{})[rid],mv=((m.motivos_rol||{})[rid])||[],nn2=cr==='naranja'||cr==='rojo';return `<div class="rr"><span class="rname">${esc(rolNom(ro,asgM[rid],a))}</span>${colorBtns(cr||c,'rolcolor',`data-a="${a.id}" data-r="${rid}"`,locked,null,true)}${nn2?(mv.length?`<span class="chip" style="cursor:pointer" data-act="motivosel" data-k="mrol" data-id="${m.id}" data-r="${rid}">${esc(mv[0])}${mv.length>1?' +'+(mv.length-1):''}</span>`:`<span class="chip r" style="cursor:pointer" data-act="motivosel" data-k="mrol" data-id="${m.id}" data-r="${rid}">Falta el motivo</span>`):''}</div>`}).join('')}</div>`:'';
    return `<div class="tj ${has?'has':''} ${cierre&&(!has||falMot.includes(a)||falRol.includes(a))?'pen':''}" style="--k:${col}"><div class="who"><b><a href="#" class="lnk" data-act="ficha" data-id="${a.id}">${nAl(a)}</a>${locked?'<span class="lockico" aria-hidden="true">'+IC.fin+'</span>':''}</b><span class="sub2">${chips}${has?'<span class="tag ok">'+IC.ok+'Marcado'+(!c&&ap?' (apoyo)':'')+'</span>':'<span class="tag">Sin marcar</span>'}${av}${motChips}${apChip}</span></div>${colorBtns(c,'mark',`data-a="${a.id}"`,locked,c==='falta_j'?(locked?`<div class="motivo-in muted">Motivo: ${esc(m.motivo||'—')}</div>`:`<div class="motivo-in"><input value="${esc(m.motivo||'')}" placeholder="Motivo (médico, familia…)" aria-label="Motivo de la justificación" data-chg="motivo" data-id="${m.id}"></div>`):'')}<div class="acts">${PUEDE_ROLES()?`<button class="ib" data-act="rolespanel" data-id="${a.id}" aria-label="Cambiar roles de ${esc(nomDe(a))}" title="Cambiar roles">${IC.edit}</button>`:''}<button class="ib" data-act="nota" data-id="${a.id}" aria-label="Nota rápida sobre ${esc(nomDe(a))}" title="Nota rápida">${IC.nota}</button></div>${miniRoles}</div>`}).join(''):(als.length?'':'<div class="card muted">Añade alumnos en Configuración.</div>')}</div></div>
  ${!YO&&!locked&&!marks.length&&sel.tipo==='clase'?`<div style="margin-top:12px"><label>Hoy no hay clase<select data-chg="sinmot" data-f="${sel.fecha}" data-k="${sel.clave}"><option value="">Elegir el motivo…</option>${optsMotivoSC('')}</select></label></div>`:''}
  ${!YO&&sel.tipo==='clase'?`<label class="chk" style="margin-top:12px"><input type="checkbox" ${sel.ses&&sel.ses.no_eval?'checked':''} data-chg="noeval" data-f="${sel.fecha}" data-k="${sel.clave}"> Día no evaluable: no cuenta para la media de nadie (por ejemplo, si faltó casi toda la clase)</label>`:''}
  ${sel.tipo==='extra'&&!locked?`<div style="margin-top:12px"><button class="btn red" data-act="delextra" data-f="${sel.fecha}" data-k="${sel.clave}">Borrar este día extra</button></div>`:''}
  ${extra}</div>`;
}

export const set_stripN=v=>{stripN=v};
export const set_stripLeft=v=>{stripLeft=v};
