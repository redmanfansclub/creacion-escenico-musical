import { DB } from './calculo.js';
import { RED } from './red.js';
import { $, GID, P, YO, auth, esc, hoy, misGrupos, profDe, view } from './datos.js';
import { renderLogin } from './sesion.js';
import { IC, set_stripN, stripLeft, stripN, vDia } from './hoy.js';
import { vAlumnosTab, vEvalTab, vFicha } from './evaluar.js';
import { overlays, pintaBuscar, vFaltas, vMotivosFicha, vNotas } from './fichas.js';
import { vMus, vOtros } from './musical.js';
import { vConf } from './config.js';
import { vEstad, subsEst } from './estadisticas.js';
import { vFuncion } from './funcion.js';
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
eng:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/><circle cx="12" cy="12" r="6.6"/></svg>',
atras:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
copia:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/></svg>',
compas:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
mus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.5h18"/><path d="M5 4.5c.7 5.4-.5 10.6-1 15h4.6c-.9-4.4-.4-9.6-.4-15"/><path d="M19 4.5c-.7 5.4.5 10.6 1 15h-4.6c.9-4.4.4-9.6.4-15"/></svg>',
salir:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H10M14 8l4 4-4 4M18 12H9"/></svg>'};
export const NOMBRES_TAB={dia:'Día a día',alumnos:'Alumnos',mus:'Musical',stats:'Estadísticas',eval:'Evaluación',conf:'Configuración',home:'Mis musicales',otros:'Musicales de otros cursos'};
export const SUB0={dia:'hoy',alumnos:'lista',mus:'por',stats:'musical',eval:'res'};
const cursoT=c=>c==='4ESO'?'4º ESO':'1º Bach.';
// Cada curso tiene su propio musical: 1º Bachillerato lleva toda la producción y 4º ESO lo esencial.
export const esBach=p=>!!p&&p.curso==='1BACH';
export function subsDe(tab,p){
  const ap=YO&&YO.tipo==='apoyo';
  if(tab==='dia')return [['hoy','Hoy'],['diario','Diario']];
  if(tab==='alumnos')return [['lista','Alumnos'],['roles','Roles'],...(YO?[]:[['mes','Mes'],['cls','Classroom']])];
  if(tab==='stats')return p?subsEst(p):[];
  if(tab==='eval')return [['res','Resumen']];
  if(tab==='mus'&&p&&!YO)return esBach(p)?[['por','Portada'],['esc','Escaleta'],['pj','Reparto artístico'],['guion','Guion'],['tec','Técnicos'],['cuentas','Cuentas'],['patro','Patrocinadores'],['tram','Trámites'],['act','Actuaciones'],['doc','Documentos']]:[['por','Portada'],['esc','Escaleta'],['pj','Reparto artístico'],['guion','Guion'],['tec','Técnicos en el Vico'],['act','Actuaciones'],['doc','Documentos']];
  return [];
}
export const tabsDe=p=>{if(!p)return [];const base=[['dia','Día a día'],['alumnos','Alumnos'],['mus','Musical'],['stats','Estadísticas'],['eval','Evaluación']];return base};
// Nube de sincronización: verde = todo guardado, ámbar = pendiente, gris = sin conexión
const NUBE=(est)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 18.5a4.6 4.6 0 0 1-.7-9.15A6 6 0 0 1 18 9.2a4.65 4.65 0 0 1-.6 9.3z"/>${est==='ok'?'<path d="M9.4 13.4l2.1 2.1 3.6-3.9"/>':est==='off'?'<path d="M5 4.5l14 15"/>':'<path d="M12 16.5v-5M9.8 13.6L12 11.4l2.2 2.2"/>'}</svg>`;
export function pintaBarra(){
  const p=P(),claro=document.body.classList.contains('light'),tabs=tabsDe(p);
  const ic=`<button class="sync" data-act="sync" aria-live="polite"></button>${p?`<button class="ico" data-act="buscar" aria-label="Buscar alumno" title="Buscar alumno (⌘K)">${IC.lupa}</button>`:''}<button class="ico" data-act="tam" aria-label="Tamaño de letra" title="Tamaño de letra"><b style="font-size:13px;letter-spacing:-.02em">A<span style="font-size:10px">a</span></b></button><button class="ico" data-act="tema" aria-label="Cambiar entre modo claro y oscuro" title="${claro?'Pasar a modo oscuro':'Pasar a modo claro'}">${claro?MOON:SUN}</button>${p&&!YO?`<button class="ico ${view.tab==='conf'?'on':''}" data-act="tab" data-v="conf" aria-label="Configuración y ajustes" title="Configuración y ajustes">${TI.eng}</button>`:''}`;
  const resto=YO?[]:[['otros','Musicales de otros cursos','archivo'],['conf-profes','Enlaces para compañeros','compas'],['home','Mis musicales y nuevo musical','home']];
  const enMas=['home','otros'].includes(view.tab)||(view.tab==='conf'&&view.conf==='profes'&&view.viaMas);
  let t=`<div class="curtain noprint"><button class="volver" data-act="volver" aria-label="Volver a la pantalla anterior" title="Volver a la pantalla anterior" hidden>${TI.atras}</button><div class="brand">${EMB()}<span class="htit"></span><div class="bt"><b>Creación Escénico-Musical</b><small>IES Infanta Elena · Departamento de Música</small><i class="by">by Manuel Esteve · v8.2.0</i></div></div>
  <nav class="nav" aria-label="Secciones">${tabs.map(([k,l])=>`<button class="${view.tab===k?'on':''}" data-act="tab" data-v="${k}">${l}</button>`).join('')}${resto.length?`<button class="${view.mas||enMas?'on':''}" data-act="mas" aria-haspopup="dialog">Más ▾</button>`:''}
  ${ic}${YO?`<span class="chip" style="align-self:center;margin-left:6px">${esc(YO.nombre)} · ${YO.tipo==='apoyo'?'apoyo de lengua':'profesor/a de música'}</span>`:''}</nav><div class="curtain-ic">${ic}</div></div>`;
  document.body.classList.toggle('sb',!!p);document.body.dataset.tab=view.tab||'';
  if(p){
    const act=DB.proyectos.filter(x=>x.estado==='activo'||x.id===p.id);
    t+=`<div class="musbar noprint"><div class="msel" role="group" aria-label="Musical">${YO?`<span class="mp on">${esc(p.nombre)}<i>${cursoT(p.curso)}</i></span>`:act.map(x=>`<button class="mp ${x.id===p.id?'on':''}" data-act="selmus" data-id="${x.id}" aria-pressed="${x.id===p.id}">${esc(x.nombre)}<i>${cursoT(x.curso)}</i></button>`).join('')+`<button class="mp nuevo" data-act="ir" data-tab="home" aria-label="Nuevo musical" title="Nuevo musical">＋</button>`}</div></div>`;
    const masFijo=YO?'':`<div class="sb-mas">${resto.map(([k,l,i])=>`<button class="${view.tab===k?'on':''}" ${k==='conf-profes'?'data-act="ir" data-tab="conf" data-conf="profes"':`data-act="ir" data-tab="${k}"`}>${TI[i]}<span>${l}</span></button>`).join('')}<button data-act="copiaseg" data-all="1">${TI.copia}<span>Copia de seguridad</span></button><button data-act="logout">${TI.salir}<span>Salir</span></button></div>`;
    t+=`<nav class="tabbar noprint" aria-label="Secciones"><div class="sb-brand"><i class="sb-rail"></i><div class="sb-cuerpo"><i class="sb-pl"></i><div class="sb-ct">${EMB('style="width:70px;height:52px"')}<b>Creación Escénico-Musical</b><small>IES Infanta Elena</small><em>by Manuel Esteve · v8.2.0</em></div><i class="sb-pl d"></i></div><i class="sb-dob"></i></div>${tabs.map(([k,l])=>`<button class="${view.tab===k&&!view.mas?'on':''}" data-act="tab" data-v="${k}">${TI[k]}<span>${l==='Evaluación'?'Evaluar':l==='Día a día'?'Día a día':l}</span></button>`).join('')}${resto.length?`<button class="masb ${view.mas||enMas?'on':''}" data-act="mas" aria-haspopup="dialog">${TI.mas}<span>Más</span></button>`:''}${masFijo}</nav>`;
  }
  if(view.mas&&!YO)t+=`<div class="ov noprint" data-act="mas"></div><div class="hoja-abajo noprint" role="dialog" aria-label="Más"><i class="asa"></i>${resto.map(([k,l,i])=>`<button class="${view.tab===k?'on':''}" ${k==='conf-profes'?'data-act="ir" data-tab="conf" data-conf="profes"':`data-act="ir" data-tab="${k}"`} ${!p&&k!=='home'&&k!=='conf-profes'?'':''}>${TI[i]}<span>${l}</span></button>`).join('')}<button data-act="copiaseg" data-all="1">${TI.copia}<span>Copia de seguridad</span></button><button data-act="logout">${TI.salir}<span>Salir</span></button></div>`;
  if(!YO&&p&&!view.mas){const q=esBach(p)?[['mus','cuentas','Apuntar un gasto'],['mus','esc','Nueva escena'],['alumnos','lista','Ver alumnado']]:[['mus','esc','Nueva escena'],['mus','act','Actuaciones'],['alumnos','lista','Ver alumnado']];
    t+=`<button class="fab noprint" data-act="fab" aria-label="Acciones rápidas" aria-expanded="${!!view.fab}">＋</button>${view.fab?`<div class="ov noprint" data-act="fab"></div><div class="fabm noprint">${q.map(([a,b,l])=>`<button data-act="ir" data-tab="${a}" data-sub="${b}">${l}</button>`).join('')}<button data-act="buscar">Buscar alumno</button></div>`:''}`}
  $('#top').innerHTML=t;pintaSync();
}
export function render(){
  if(!auth.user)return renderLogin();
  const y=window.scrollY;pintaBarra();const p=P();let h='';
  const LEG={esc:['mus','esc'],prod:['mus','tram'],archivo:['otros',null]};
  if(LEG[view.tab]){const [t,s2]=LEG[view.tab];view.tab=t;if(s2)view.sub=s2}
  if(view.tab!=='home'&&view.tab!=='otros'&&!p)view.tab='home';
  if(YO&&['home','conf','otros'].includes(view.tab))view.tab='dia';
  if(p&&SUB0[view.tab]&&view.tab!=='dia'&&!(subsDe(view.tab,p).some(([k])=>k===view.sub)))view.sub=SUB0[view.tab];
  if(view.tab==='dia'&&view.sub!=='diario')view.sub='hoy';
  if(view.tab==='home')h=vHome();
  else if(view.tab==='otros')h=vOtros(p);
  else if(view.tab==='dia')h=vDia(p);
  else if(view.tab==='mus')h=vMus(p);
  else if(view.tab==='stats')h=vEstad(p);
  else if(view.tab==='alumnos')h=view.aid?vFicha(p)+vFaltas(p)+vMotivosFicha(p)+vNotas(p):vAlumnosTab(p);
  else if(view.tab==='eval')h=view.aid?vFicha(p)+vFaltas(p)+vMotivosFicha(p)+vNotas(p):vEvalTab(p);
  else if(view.tab==='conf')h=vConf(p);
  if(view.vercomo&&YO)h=`<div class="vercomo noprint"><button class="vc-back" data-act="vercomoSalir" aria-label="Volver a mi vista">${TI.atras}Volver a mi vista</button><span>Estás viendo la app como <b>${esc(YO.nombre)}</b>. Lo que toques queda guardado de verdad.</span></div>`+h;
  const fn=view.fun!==null&&view.fun!==undefined&&!!p&&!view.aid;if(fn)h=vFuncion(p);document.body.classList.toggle('fn',fn);
  h+=overlays(p);const pr=document.querySelector('.panel-roles'),pst=pr?pr.scrollTop:0;
  $('#app').innerHTML=h;window.scrollTo(0,y);const np=document.querySelector('.panel-roles');if(np)np.scrollTop=pst;
  if(view.buscar){const q=$('#qalumno');if(q){q.focus();pintaBuscar(q.value)}}
  if(view.go){const e=document.getElementById(view.go);if(e)e.scrollIntoView({block:'start'});view.go=null}
  if(view.rolSel){const e=document.getElementById('rol-'+view.rolSel);if(e)e.scrollIntoView({block:'center'})}
 const sw=document.getElementById('stripwin');if(sw){const sl2=sw.querySelector('.dia.sel');if(sl2){const goal=Math.max(0,sl2.offsetLeft-sw.clientWidth/2+sl2.clientWidth/2);if(stripLeft!==null&&stripN===sw.children.length){sw.style.scrollSnapType='none';sw.scrollLeft=stripLeft;sw.style.scrollSnapType='';if(Math.abs(goal-stripLeft)>2)sw.scrollTo({left:goal,behavior:'smooth'})}else sw.scrollLeft=goal}else if(stripLeft!==null&&stripN===sw.children.length)sw.scrollLeft=stripLeft;set_stripN(sw.children.length)}
 const sl=document.querySelector('.strip.all .dia.sel');if(sl&&sl.parentElement){const c=sl.parentElement;c.scrollLeft=sl.offsetLeft-c.clientWidth/2+sl.clientWidth/2;if(c.scrollHeight>c.clientHeight+4)c.scrollTop=sl.offsetTop-c.clientHeight/2+sl.clientHeight/2}
 posRender();
 navHist();
}
/* Ajustes tras pintar: tablas como tarjetas en móvil, escena a pantalla completa y título al bajar */
function posRender(){
  document.querySelectorAll('table.rt').forEach(t=>{
    const hs=[...t.querySelectorAll('thead th')].map(x=>(x.childNodes[0]?x.childNodes[0].textContent:'').trim());
    t.querySelectorAll('tbody tr').forEach(tr=>{const tds=[...tr.children];if(tds.length!==hs.length){tr.classList.add('rt-full');return}tds.forEach((td,i)=>{if(hs[i]&&!td.dataset.l)td.dataset.l=hs[i]})});
  });
  document.body.classList.toggle('fs',!!document.querySelector('.esc.open')&&innerWidth<=700);
  const ht=document.querySelector('.curtain .htit');if(ht)ht.textContent=NOMBRES_TAB[view.tab]||'';
  alturaCab();
}
let _raf=0;
function alturaCab(){document.body.classList.toggle('hdr-min',innerWidth<=700&&scrollY>40);document.body.classList.toggle('scr',scrollY>140)}
addEventListener('scroll',()=>{if(_raf)return;_raf=requestAnimationFrame(()=>{_raf=0;alturaCab()})},{passive:true});
// ---- Historial: cada cambio de pantalla es un paso; «atrás» del navegador y la flecha ← vuelven a la anterior ----
let hn=0,restoring=false,lastSig=null,saltar=false;
/* Cada cambio de pantalla (incluida la sub-pestaña de la escaleta: Escenas, Canciones, Escenografía…) es un paso del historial */
const sigDe=()=>[view.tab,view.sub,view.pid,view.aid,view.conf,view.escSub,view.objModo].join('|');
const snap=()=>({tab:view.tab,sub:view.sub,pid:view.pid,aid:view.aid,conf:view.conf,viaMas:view.viaMas,escSub:view.escSub,objModo:view.objModo,numOpen:view.numOpen,escOpen:view.escOpen});
let yAntes=0;addEventListener('scroll',()=>{if(!restoring)yAntes=scrollY},{passive:true});
const hayVentana=()=>!!(view.buscar||view.motivo||view.hoja||view.panel||view.nota||view.mas||view.fab);
function navHist(){
  try{
    const s=sigDe();
    if(lastSig===null){history.replaceState({n:0,v:snap()},'');hn=0}
    else if(restoring)hn=(history.state&&history.state.n)||0;
    else if(s!==lastSig){history.replaceState({...(history.state||{}),y:yAntes},'');hn++;history.pushState({n:hn,v:snap()},'')}
    lastSig=s;
  }catch(e){}
  const b=document.querySelector('.volver');if(b)b.hidden=hn<1;
  document.body.classList.toggle('hasback',hn>0);
  if(!document.querySelector('.volver-fl')){const f=document.createElement('button');f.type='button';f.className='volver-fl noprint';f.dataset.act='volver';f.setAttribute('aria-label','Volver a la pantalla anterior');f.title='Volver a la pantalla anterior';f.innerHTML=TI.atras;document.body.appendChild(f)}
}
export function volver(){if(hn>0)history.back()}
addEventListener('popstate',e=>{
  if(saltar){saltar=false;return}
  const st=e.state;if(!st||!st.v)return;
  if(hayVentana()){   // con una ventana abierta, «atrás» solo la cierra y te deja donde estabas
    Object.assign(view,{mas:false,fab:false,buscar:false,motivo:null,hoja:false,panel:null,nota:null});
    saltar=true;history.go(1);render();return;
  }
  restoring=true;
  Object.assign(view,st.v,{mas:false,fab:false,buscar:false,motivo:null,hoja:false,panel:null,nota:null,from:null,otro:null});
  try{render()}finally{restoring=false}
  scrollTo(0,st.y||0);yAntes=st.y||0;
});
export function head(p,extra='',side='',under=''){return `<div style="margin-bottom:14px" class="noprint"><div class="row" style="justify-content:space-between;align-items:center"><div class="muted">${esc(p.nombre)} · ${p.curso==='4ESO'?'4º ESO':'1º Bachillerato'}${p.estado==='archivado'?' · archivado':''}</div>${YO?'':`<button class="ib" data-act="copiaseg" title="Copia de seguridad de este musical" aria-label="Copia de seguridad de este musical">${IC.dl}</button>`}</div><div class="titrow ${under?'dos':''}"><div class="tl"><div class="titulo"><h1 style="font-size:30px">${NOMBRES_TAB[view.tab]||''}</h1></div>${under}</div>${side}</div>${extra}</div>`}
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
/** Selector «Todos / grupo A / grupo B» de Alumnos y Estadísticas (solo si hay más de un grupo a la vista) */
export function grupoVisSel(p){
  const gs=misGrupos(p);if(gs.length<2)return '';const cur=gs.some(g=>g.id===view.gvis)?view.gvis:'';
  return `<div class="seg grp noprint" style="margin:0 0 12px;max-width:640px"><button class="${cur?'':'on'}" data-act="gvis" data-id="">Todos</button>${gs.map(g=>{const q=profDe(g);return `<button class="${g.id===cur?'on':''}" data-act="gvis" data-id="${g.id}">${esc(g.nombre)}${q?' · '+esc(q.nombre):''}</button>`}).join('')}</div>`;
}
export function grupoSel(p){
  const gs=misGrupos(p);if(gs.length<2)return '';const cur=GID();
  return `<div class="seg grp noprint" style="margin:0 0 12px;max-width:640px">${gs.map(g=>{const q=profDe(g);return `<button class="${g.id===cur?'on':''}" data-act="gsel" data-id="${g.id}">${esc(g.nombre)}${q?' · '+esc(q.nombre):''}</button>`}).join('')}</div>`;
}

// Nube de sincronización: siempre visible (verde guardado, ámbar pendiente, gris sin conexión)
export function pintaSync(){
  const e=RED.estado(),sin=!navigator.onLine||e.sinRed,est=sin?'off':(e.pend||e.enCurso)?'cur':'ok';
  document.querySelectorAll('.sync').forEach(b=>{
    b.className='sync '+est;
    b.innerHTML=NUBE(est)+(e.pend?`<span class="nn">${e.pend}</span>`:'');
    const tt=sin?(e.pend?'Sin conexión · '+e.pend+' cambio(s) guardados en este dispositivo':'Sin conexión · puedes seguir trabajando'):e.enCurso?'Sincronizando…':e.pend?e.pend+' cambio(s) sin enviar · pulsa para sincronizar':'Todo guardado en internet';
    b.title=tt;b.setAttribute('aria-label',tt);
  });
}
// Bloque plegable (por ejemplo, las estadísticas al final de una pantalla). El contenido solo se calcula si está abierto.
export function plegable(k,titulo,html){
  const o=!!(view.pleg&&view.pleg[k]);
  return `<div class="pleg noprint ${o?'open':''}"><button type="button" class="pleg-h" data-act="pleg" data-k="${k}" aria-expanded="${o}"><span>${titulo}</span><i class="chev" aria-hidden="true">›</i></button>${o?`<div class="pleg-b">${typeof html==='function'?html():html}</div>`:''}</div>`;
}
