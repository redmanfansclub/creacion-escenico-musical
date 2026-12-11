import { DB } from './calculo.js';
import { RED } from './red.js';
import { $, GID, P, YO, auth, esc, hoy, misGrupos, profDe, view } from './datos.js';
import { renderLogin } from './sesion.js';
import { IC, set_stripN, stripLeft, stripN, vDia } from './hoy.js';
import { vAlumnos, vEval, vFicha } from './evaluar.js';
import { overlays, pintaBuscar, vArchivo, vFaltas, vMotivosFicha, vNotas } from './fichas.js';
import { vProd, vStats } from './produccion.js';
import { vEsc } from './escaleta.js';
import { vConf } from './config.js';
/* ---------- estructura ---------- */
export const EMB=(extra='')=>`<svg class="emb" ${extra} viewBox="0 0 120 90" role="img" aria-label="CEM, Creación Escénico-Musical"><rect x="1.5" y="1.5" width="117" height="87" rx="14" fill="#241a22" stroke="#dcb45f" stroke-width="2"/><rect x="6" y="6" width="108" height="78" rx="10" fill="none" stroke="#dcb45f" stroke-opacity=".45" stroke-width="1"/><path d="M10 36H47C45 50 31 54 32 66C32.5 73 31 77 29 80H10Z" fill="#b0305c"/><path d="M110 36H73C75 50 89 54 88 66C87.5 73 89 77 91 80H110Z" fill="#b0305c"/><path d="M17 36C20 49 15 60 14 80" stroke="#7a1f3f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M103 36C100 49 105 60 106 80" stroke="#7a1f3f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M53 36L46 80H74L67 36Z" fill="#dcb45f" opacity=".13"/><rect x="8" y="9" width="104" height="27" rx="4" fill="#dcb45f"/><rect x="11" y="12" width="98" height="21" rx="2.5" fill="none" stroke="#241a22" stroke-opacity=".28"/><text x="61.5" y="29.4" text-anchor="middle" font-family="'Cinzel Decorative','Cinzel','Playfair Display',Georgia,serif" font-weight="900" font-size="19" letter-spacing="2.4" fill="#2a1318">CEM</text><rect x="8" y="80" width="104" height="4" rx="2" fill="#dcb45f"/></svg>`;

export const SUN='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>';
export const MOON='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>';
export const TI={
dia:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
alumnos:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.2c1.8.6 2.9 2.2 3.2 4.8"/></svg>',
esc:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.1"/><circle cx="4.5" cy="12" r="1.1"/><circle cx="4.5" cy="18" r="1.1"/></svg>',
prod:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7c0-1.1.9-2 2-2h12a2 2 0 0 1 2 2v2H4z"/><path d="M5 9h14l-1 10H6z"/><path d="M10 13h4"/></svg>',
eval:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
stats:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V5M19 20v-6"/></svg>',
mas:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/></svg>',
home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7c3-2 5-2 8 0 3-2 5-2 8 0v11c-3-2-5-2-8 0-3-2-5-2-8 0z"/><path d="M12 7v11"/></svg>',
conf:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
archivo:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5 9v9a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18V9M10 13h4"/></svg>',
salir:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H10M14 8l4 4-4 4M18 12H9"/></svg>'};
export function pintaBarra(){
  const p=P(),claro=document.body.classList.contains('light');
  const base=p?(YO?[['dia','Día a día'],['alumnos','Alumnos'],...(DB.enlaces.some(e=>e.proyecto_id===p.id&&e.visible)?[['prod','Producción']]:[]),['eval','Evaluar'],['stats','Estadísticas']]:[['dia','Día a día'],['alumnos','Alumnos'],['esc','Escaleta'],['archivo','Archivo'],['prod','Producción'],['eval','Evaluar'],['stats','Estadísticas']]):[];
  const tabs=base;
  const sy=`<button class="sync" data-act="sync" aria-live="polite" hidden></button>`;
  const ic=`${sy}${p?`<button class="ico" data-act="buscar" aria-label="Buscar alumno" title="Buscar alumno (⌘K)">${IC.lupa}</button>`:''}<button class="ico" data-act="tema" aria-label="Cambiar entre modo claro y oscuro" title="${claro?'Pasar a modo oscuro':'Pasar a modo claro'}">${claro?MOON:SUN}</button>`;
  let t=`<div class="curtain noprint"><div class="brand">${EMB()}<div class="bt"><b>Creación Escénico-Musical</b><small>IES Infanta Elena · Departamento de Música</small><i class="by">by Manuel Esteve</i></div></div>
  <nav class="nav" aria-label="Secciones">${tabs.map(([k,l])=>`<button class="${view.tab===k?'on':''}" data-act="tab" data-v="${k}">${l}</button>`).join('')}
  ${YO?'':`<button class="${view.tab==='home'?'on':''}" data-act="tab" data-v="home">Mis musicales</button>`}
  ${p&&!YO?`<button class="${view.tab==='conf'?'on':''}" data-act="tab" data-v="conf">Configuración</button>`:''}
  ${ic}${YO?`<span class="chip" style="align-self:center;margin-left:6px">${esc(YO.nombre)} · ${YO.tipo==='apoyo'?'apoyo de lengua':'profesor/a de música'}</span>`:'<button data-act="logout">Salir</button>'}</nav><div class="curtain-ic">${ic}${!p&&!YO?'<button data-act="logout">Salir</button>':''}</div></div>`;
  if(p){
    // barra de pestañas de móvil y iPad: lo principal siempre a mano; lo demás, en «Más»
    const ppal=YO?tabs:tabs.filter(([k])=>['dia','alumnos','esc','prod','eval'].includes(k)),resto=YO?[]:[...tabs.filter(([k])=>!['dia','alumnos','esc','prod','eval'].includes(k)),['conf','Configuración'],['home','Mis musicales']];
    const enMas=resto.some(([k])=>k===view.tab);
    t+=`<nav class="tabbar noprint" aria-label="Secciones">${ppal.map(([k,l])=>`<button class="${view.tab===k&&!view.mas?'on':''}" data-act="tab" data-v="${k}">${TI[k]}<span>${l==='Estadísticas'?'Estadíst.':l==='Producción'?'Producción':l}</span></button>`).join('')}${resto.length?`<button class="${view.mas||enMas?'on':''}" data-act="mas" aria-haspopup="dialog">${TI.mas}<span>Más</span></button>`:''}</nav>`;
    if(view.mas&&resto.length)t+=`<div class="ov noprint" data-act="mas"></div><div class="hoja-abajo noprint" role="dialog" aria-label="Más secciones"><i class="asa"></i>${resto.map(([k,l])=>`<button class="${view.tab===k?'on':''}" data-act="tab" data-v="${k}">${TI[k]||TI.mas}<span>${l}</span></button>`).join('')}<button data-act="logout">${TI.salir}<span>Salir</span></button></div>`;
  }
  $('#top').innerHTML=t;pintaSync();
}
export function render(){
  if(!auth.user)return renderLogin();
  const y=window.scrollY;pintaBarra();const p=P();let h='';
  if(view.tab!=='home'&&!p)view.tab='home';
  if(YO&&(['home','conf','archivo','esc'].includes(view.tab)||(view.tab==='prod'&&!DB.enlaces.some(e=>e.visible))))view.tab='dia';
  if(view.tab==='home')h=vHome();
  else if(view.tab==='dia')h=vDia(p);
  else if(view.tab==='archivo')h=vArchivo(p);
  else if(view.tab==='prod')h=vProd(p);
  else if(view.tab==='esc')h=vEsc(p);
  else if(view.tab==='alumnos')h=view.aid?vFicha(p)+vFaltas(p)+vMotivosFicha(p)+vNotas(p):vAlumnos(p);
  else if(view.tab==='eval')h=view.aid?vFicha(p)+vFaltas(p)+vMotivosFicha(p)+vNotas(p):vEval(p);
  else if(view.tab==='stats')h=vStats(p);
  else if(view.tab==='conf')h=vConf(p);
  h+=overlays(p);const pr=document.querySelector('.panel-roles'),pst=pr?pr.scrollTop:0;
  $('#app').innerHTML=h;window.scrollTo(0,y);const np=document.querySelector('.panel-roles');if(np)np.scrollTop=pst;
  if(view.buscar){const q=$('#qalumno');if(q){q.focus();pintaBuscar(q.value)}}
  if(view.go){const e=document.getElementById(view.go);if(e)e.scrollIntoView({block:'start'});view.go=null}
  if(view.rolSel){const e=document.getElementById('rol-'+view.rolSel);if(e)e.scrollIntoView({block:'center'})}
 const sw=document.getElementById('stripwin');if(sw){const sl2=sw.querySelector('.dia.sel');if(sl2){const goal=Math.max(0,sl2.offsetLeft-sw.clientWidth/2+sl2.clientWidth/2);if(stripLeft!==null&&stripN===sw.children.length){sw.style.scrollSnapType='none';sw.scrollLeft=stripLeft;sw.style.scrollSnapType='';if(Math.abs(goal-stripLeft)>2)sw.scrollTo({left:goal,behavior:'smooth'})}else sw.scrollLeft=goal}else if(stripLeft!==null&&stripN===sw.children.length)sw.scrollLeft=stripLeft;set_stripN(sw.children.length)}
 const sl=document.querySelector('.strip.all .dia.sel');if(sl&&sl.parentElement){const c=sl.parentElement;c.scrollLeft=sl.offsetLeft-c.clientWidth/2+sl.clientWidth/2;if(c.scrollHeight>c.clientHeight+4)c.scrollTop=sl.offsetTop-c.clientHeight/2+sl.clientHeight/2}
}
export function head(p,extra=''){return `<div style="margin-bottom:18px" class="noprint"><div class="row" style="justify-content:space-between;align-items:center"><div class="muted">${p.curso==='4ESO'?'4º ESO':'1º Bachillerato'} · ${esc(p.optativa||'')}${p.estado==='archivado'?' · archivado':''}</div>${YO?'':`<button class="ib" data-act="copiaseg" title="Copia de seguridad de este musical" aria-label="Copia de seguridad de este musical">${IC.dl}</button>`}</div><div class="titulo"><h1 style="font-size:32px">${esc(p.nombre)}</h1></div>${extra}</div>`}
export function vHome(){
  const act=DB.proyectos.filter(p=>p.estado==='activo');
  return `<div class="row" style="justify-content:space-between;margin-bottom:20px"><div><div class="muted">Tus proyectos</div><h1 style="font-size:36px">Mis musicales</h1></div></div>
  <div class="grid2">${act.length?act.map(p=>`<div class="card"><div style="color:var(--gold);font-weight:600">${p.curso==='4ESO'?'4º ESO':'1º Bachillerato'}</div><h2 style="font-size:26px;margin:4px 0">${esc(p.nombre)}</h2><div class="muted">${esc(p.optativa||'')} · ${DB.alumnos.filter(a=>a.proyecto_id===p.id).length} alumnos</div><div class="row" style="margin-top:14px"><button class="btn gold" data-act="open" data-id="${p.id}">Abrir</button></div></div>`).join(''):'<div class="card muted">Todavía no hay musicales. Crea el primero aquí abajo.</div>'}</div>
  <details class="card" ${act.length?'':'open'}><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Nuevo musical</summary>
  <form data-form="nuevo" style="margin-top:14px"><div class="fg"><label>Nombre del musical<input name="nombre" required></label>
  <label>Grupo<select name="curso"><option value="4ESO">4º ESO · Creaciones escénico-musicales</option><option value="1BACH">1º Bachillerato · Música, espectáculo y comunicación</option></select></label>
  <label>Inicio<input type="date" name="fecha_inicio" value="${hoy()}"></label><label>Fin<input type="date" name="fecha_fin"></label></div>
  <div><button class="btn gold" type="submit">Crear musical</button></div></form></details>
  <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn sm" data-act="copiaseg" data-all="1" title="Descarga todos tus musicales en un archivo">${IC.dl} Copia de seguridad</button></div>`;
}
export function subtabs(list,cur,act){return `<div class="sub noprint">${list.map(([k,l])=>`<button class="${cur===k?'on':''}" data-act="${act}" data-v="${k}">${l}</button>`).join('')}</div>`}
export function grupoSel(p){
  const gs=misGrupos(p);if(gs.length<2)return '';const cur=GID();
  return `<div class="seg noprint" style="margin:0 0 12px;max-width:640px">${gs.map(g=>{const q=profDe(g);return `<button class="${g.id===cur?'on':''}" data-act="gsel" data-id="${g.id}">${esc(g.nombre)}${q?' · '+esc(q.nombre):''}</button>`}).join('')}</div>`;
}

// Indicador de red: solo aparece cuando hay algo que decir (sin conexión o cambios pendientes)
export function pintaSync(){
  const e=RED.estado(),sin=!navigator.onLine||e.sinRed;
  document.querySelectorAll('.sync').forEach(b=>{
    if(!e.pend&&!sin&&!e.enCurso){b.hidden=true;return}
    b.hidden=false;b.className='sync '+(sin?'off':'cur');
    b.innerHTML='<i></i><span class="tx">'+(sin?'Sin conexión':e.enCurso?'Sincronizando':'Pendiente')+'</span>'+(e.pend?`<span class="nn">${e.pend}</span>`:'');
    b.title=e.pend?e.pend+' cambio(s) sin enviar':'Sin conexión: se guarda en este dispositivo';
  });
}
