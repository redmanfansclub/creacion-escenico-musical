import { DB, HOJA_DEF, MK, apDe, apVal, calcFinal, evCerrada, pendMotivo, pendMotivoRol, pendRol, reglas, rolesPorDefecto } from './calculo.js';
import { RED } from './red.js';
import { GID, P, PUEDE_ROLES, TBL, YO, alumnosDe, alumnosVis, auth, cerrDia, cerradaAlgunGrupo, del, fail, grupoDe, gruposDe, hoy, ins, modoAlumno, nomDe, numDe, puedeFicha, sb, setCierreDia, set_modoAlumno, set_view, tit, toast, uid, upd, view , esMio} from './datos.js';
import { init, renderLogin } from './sesion.js';
import { SUB0, render } from './marco.js';
import { agenda, diasSinCerrar, estadoDe, evActual, evDeSeguro, fd, horarioDe, listaEval, selActual, sesDe, sesionSel } from './hoy.js';
import { pendientesVal } from './evaluar.js';
import { htmlCuadrante, htmlFicha, htmlGrupo, htmlHoja, htmlReparto, pdfDoc } from './pdf.js';
import { ESTR, TRAM_INI, htmlPatro, mueveTram, patrocinadores } from './produccion.js';
import { guardaH, guardaR } from './cambios.js';
import { bajar, deshacer, nombreArchivo } from './utiles.js';
import { pulidoPend } from './planifica.js';
/* ---------- acciones ---------- */
export const ROLES_INI=[
['Escena','Actor/Actriz',10,10],['Escena','Narrador/a',10,10],['Escena','Presentador/a',5,5],['Escena','Extra',5,5],
['Danza','Coreógrafo/a',10,10],['Danza','Bailarín/a',10,10],['Música','Intérprete en directo',10,10],
['Producción','Regidor/a',10,10],['Diseño y construcción','Escenógrafo/a',10,10],['Diseño y construcción','Técnico de decorados',10,10],['Diseño y construcción','Vestuario',5,5],
['Función','Técnico de sonido y luces',5,5],['Comunicación','Prensa, cartelería y redes',5,5],['Libre','Rol libre 1',5,5,true],['Libre','Rol libre 2',5,5,true]];
export const rolesIni=pid=>ROLES_INI.map(([bl,n,td,tr,l],i)=>({proyecto_id:pid,nombre:n,bloque:bl,tope_dia:td,tope_rol:tr,es_libre:!!l,orden:i}));
export const nextColor=(cur,c)=>c==='falta'?(cur==='falta'?'falta_j':cur==='falta_j'?null:'falta'):(cur===c?null:c);
export function avisoSinRol(){if(view.tab!=='conf'||view.conf!=='reparto')return;const p=P();if(!p)return;const n=alumnosDe(p).filter(a=>!DB.asignaciones.some(x=>x.alumno_id===a.id)).length;if(n)toast(n+' alumno(s) siguen sin rol. Puedes dejarlo así o volver a Reparto de roles.',6000)}
export const A={
  stfil:el=>{view.stEv=el.dataset.v;render()},
  tema:()=>{const l=!document.body.classList.contains('light');document.body.classList.toggle('light',l);localStorage.setItem('pe_theme',l?'l':'d');render()},
  delnota:async el=>{if(confirm('¿Borrar esta anotación?')){await del('notas',el.dataset.id);render()}},
  normalizar:async()=>{const p=P(),cambios=[];alumnosDe(p).forEach(a=>{const m=a.nombre.match(/^\s*(\d+)[\s.\-]+(.+)$/),nombre=tit(m?m[2]:a.nombre),numero=m?+m[1]:(a.numero??null);if(nombre!==a.nombre||numero!==(a.numero??null))cambios.push([a.id,{nombre,numero}])});
    if(!cambios.length)return toast('Ya está todo normalizado.');if(!confirm(`Se normalizarán ${cambios.length} alumno(s): el número pasa a su casilla y el nombre a minúsculas con inicial. ¿Continuar?`))return;
    await Promise.all(cambios.map(([id,pt])=>upd('alumnos',id,pt)));toast('Listo');render()},
  tab:el=>{avisoSinRol();view.mas=false;view.tab=el.dataset.v;if(SUB0[view.tab])view.sub=SUB0[view.tab];view.otro=null;view.viaMas=false;view.aid=null;view.from=null;view.cerrando=false;view.evTab=null;view.evFin=null;view.evq=null;view.rolSel=null;view.panel=null;render()},
  sub:el=>{view.sub=el.dataset.v;view.rolSel=null;render()},
  conf:el=>{avisoSinRol();view.conf=el.dataset.v;render()},
  open:el=>{set_view({...view,tab:'dia',sub:'hoy',pid:el.dataset.id,aid:null,cerrando:false,sel:null,evTab:null});render()},
  logout:async()=>{
    if(RED.pend()&&!confirm('Hay '+RED.pend()+' cambio(s) sin enviar a internet. Si sales ahora se perderán. ¿Salir de todos modos?'))return;
    view.mas=false;await RED.olvida();await sb.auth.signOut();
  },
  sync:async()=>{const e=RED.estado();if(!e.pend&&!e.sinRed){toast('Todo guardado en internet.');return}
    if(e.sinRed&&!navigator.onLine){toast(e.pend?e.pend+' cambio(s) guardados en este dispositivo; se enviarán al volver la red.':'Sin conexión: puedes seguir trabajando; todo se enviará al volver la red.');return}
    toast('Sincronizando…');await RED.reintenta();toast(RED.pend()?'Aún hay '+RED.pend()+' cambio(s) pendientes.':'Todo guardado en internet.')},
  reintentar:()=>{init()},
  amode:el=>{auth.mode=el.dataset.v;renderLogin()},
  dia:el=>{view.sel={fecha:el.dataset.f,clave:el.dataset.k};view.evTab=null;view.cerrando=false;render()},
  irdia:el=>{view.tab='dia';view.sub='hoy';view.sel={fecha:el.dataset.f,clave:el.dataset.k};view.evTab=null;view.cerrando=false;window.scrollTo(0,0);render()},
  irhorario:()=>{view.tab='conf';view.conf='horario';render()},
  evtab:el=>{const p=P(),e=+el.dataset.v,ag=agenda(p),lst=listaEval(p,ag,e),hy=hoy();
    const pend=lst.filter(d=>d.tipo==='clase'&&d.fecha<=hy&&['pend','curso'].includes(estadoDe(p,d))),pas=lst.filter(d=>d.fecha<=hy&&estadoDe(p,d)!=='festivo'),hoyD=pas.filter(d=>d.tipo==='clase'&&estadoDe(p,d)!=='sinclase'),d=(e===evActual(p)&&hoyD.length?hoyD[hoyD.length-1]:null)||pend[0]||pas[pas.length-1]||lst.find(x=>estadoDe(p,x)!=='festivo')||lst[0];
    view.evTab=e;if(d)view.sel={fecha:d.fecha,clave:d.clave};view.cerrando=false;render()},
  mark:async el=>{const p=P(),ag=agenda(p),d=selActual(p,ag);if(!d)return;const est=estadoDe(p,d);
    if(est==='cerrado')return toast('Día cerrado: pulsa Reabrir para cambiar una marca.');
    if(est==='festivo'||est==='sinclase')return toast('Ese día no es de clase.');
    const s=await sesionSel(p);if(!s)return;const aid=el.dataset.a,m=DB.marcas.find(x=>x.sesion_id===s.id&&x.alumno_id===aid),nc=nextColor(m?m.color:null,el.dataset.c);
    DB.marcas=DB.marcas.filter(x=>x!==m);
    if(!nc){
      const vacio=s.tipo==='clase'&&!cerradaAlgunGrupo(s)&&!DB.marcas.some(x=>x.sesion_id===s.id);
      if(vacio)DB.sesiones=DB.sesiones.filter(x=>x.id!==s.id);
      render();
      if(m){const {error}=await sb.from('pe_marcas').delete().eq('id',m.id);if(error)fail(error)}
      if(vacio){const {error}=await sb.from('pe_sesiones').delete().eq('id',s.id);if(error)fail(error)}
      return}
    const nn=nc==='naranja'||nc==='rojo',eraNn=!!m&&(m.color==='naranja'||m.color==='rojo');
    const tk=d.fecha+'|'+d.clave+'|'+aid,rd=(nc==='falta'||nc==='falta_j')?null:((m&&Array.isArray(m.roles_dia)&&m.roles_dia.length)?m.roles_dia:((view.rolesTmp&&view.rolesTmp[tk])||rolesPorDefecto(aid,s.evaluacion,d.fecha)));if(view.rolesTmp)delete view.rolesTmp[tk];
    const row={id:m?m.id:uid(),proyecto_id:p.id,sesion_id:s.id,alumno_id:aid,color:nc,motivo:(nc==='falta_j'||nn)&&m?(m.motivo||''):'',motivos:nn?(eraNn&&Array.isArray(m.motivos)?m.motivos:[]):null,roles_dia:rd,colores_rol:null,motivos_rol:null};DB.marcas.push(row);if(nn&&!eraNn)view.motivo={mid:row.id};render();
    const {error}=await sb.from('pe_marcas').upsert(row,{onConflict:'sesion_id,alumno_id'});if(error)fail(error)},
  sinclase:async el=>{const p=P(),f=el.dataset.f,k=el.dataset.k||'clase',s=sesDe(p,f,k),n=s?DB.marcas.filter(m=>m.sesion_id===s.id).length:0;
    if(!confirm(n?`Ese día tiene ${n} marca(s) que se borrarán. ¿Marcarlo como festivo / sin clase?`:'¿Marcar ese día como festivo / sin clase? No contará para la nota.'))return;
    if(s){if(n){const {error}=await sb.from('pe_marcas').delete().eq('sesion_id',s.id);if(error)return fail(error);DB.marcas=DB.marcas.filter(m=>m.sesion_id!==s.id)}await upd('sesiones',s.id,{sin_clase:true,cerrada:true,motivo:el.dataset.m||''})}
    else await ins('sesiones',{proyecto_id:p.id,fecha:f,clave:k,tipo:'clase',nombre:'',peso:1,evaluacion:evDeSeguro(p,f),cerrada:true,sin_clase:true,motivo:el.dataset.m||''});
    view.sel={fecha:f,clave:k};render()},
  convertir:async el=>{const s=sesDe(P(),el.dataset.f,el.dataset.k||'clase');if(s&&await del('sesiones',s.id)){view.sel={fecha:el.dataset.f,clave:el.dataset.k||'clase'};render()}},
  delextra:async el=>{if(!confirm('¿Borrar este día extra y sus marcas?'))return;const s=sesDe(P(),el.dataset.f,el.dataset.k);if(s&&await del('sesiones',s.id)){DB.marcas=DB.marcas.filter(m=>m.sesion_id!==s.id);view.sel=null;render()}},
  fjust:async el=>{const m=DB.marcas.find(x=>x.id===el.dataset.id);if(!m)return;await upd('marcas',m.id,{color:m.color==='falta'?'falta_j':'falta'});render()},
  vmark:async el=>{const p=P(),aid=el.dataset.a,f=+el.dataset.f,x=DB.vico.find(v=>v.alumno_id===aid&&v.funcion===f),nc=nextColor(x?x.color:null,el.dataset.c);
    DB.vico=DB.vico.filter(v=>v!==x);
    if(!nc){render();if(x){const {error}=await sb.from('pe_vico').delete().eq('id',x.id);if(error)fail(error)}return}
    const row={id:x?x.id:uid(),proyecto_id:p.id,alumno_id:aid,funcion:f,color:nc,valor_manual:nc==='falta_j'&&x?x.valor_manual:null};DB.vico.push(row);render();
    const {error}=await sb.from('pe_vico').upsert(row,{onConflict:'alumno_id,funcion'});if(error)fail(error)},
  cerrar:async()=>{const p=P(),d=selActual(p,agenda(p));if(!d)return;const s=await sesionSel(p);if(!s)return;
    const mm=DB.marcas.filter(m=>m.sesion_id===s.id),gA=alumnosDe(p,GID()),idsG=new Set(gA.map(a=>a.id)),n=gA.filter(a=>!mm.some(m=>m.alumno_id===a.id)&&!apDe(s.id,a.id)).length,nm=mm.filter(m=>idsG.has(m.alumno_id)&&(pendMotivo(m)||pendMotivoRol(m))).length,nr=mm.filter(m=>idsG.has(m.alumno_id)&&pendRol(m,s.evaluacion)).length;
    if(n||nm||nr){view.cerrando=true;toast(`${n?`Faltan ${n} alumno(s) por marcar. `:''}${nm?`Falta el motivo en ${nm} marca(s). `:''}${nr?`Falta elegir el rol de ${nr} alumno(s). `:''}El día no se cierra hasta completarlo.`,6500);render();return}
    if(confirm(`Todo completo. ¿Cerrar el ${fd(d.fecha)}?`)){await setCierreDia(s.id,GID(),true);view.cerrando=false;view.sel={fecha:d.fecha,clave:d.clave};toast('Día cerrado');const pk=pulidoPend(p,d.fecha).filter(k=>!((view.pulirNo||{})[d.fecha]||[]).includes(k));if(pk.length)view.pulir={fecha:d.fecha,keys:pk};render()}},
  vertodos:()=>{view.cerrando=false;render()},
  reabrir:async()=>{const p=P(),d=selActual(p,agenda(p));if(d&&d.ses){if(evCerrada(p,d.ses.evaluacion,GID()))return toast('La evaluación está cerrada: no se pueden cambiar sus días.');await setCierreDia(d.ses.id,GID(),false);render()}},
  gvis:el=>{view.gvis=el.dataset.id||'';render()},
  gsel:el=>{view.gid=el.dataset.id;view.sel=null;render()},
  evfin:el=>{view.evFin=+el.dataset.v;render()},
  rolcolor:async el=>{const p=P(),sel=selActual(p,agenda(p)),s=sel&&sel.ses;if(!s)return;if(cerrDia(s,GID()))return toast('Día cerrado: pulsa Reabrir para cambiar.');
    const m=DB.marcas.find(x=>x.sesion_id===s.id&&x.alumno_id===el.dataset.a);if(!m||m.color==='falta'||m.color==='falta_j')return;
    const rid=el.dataset.r,c=el.dataset.c,cr={...(m.colores_rol||{})},mr={...(m.motivos_rol||{})},cur=cr[rid]||m.color;
    if(c===m.color||c===cur){delete cr[rid];delete mr[rid]}else{cr[rid]=c;if(c==='naranja'||c==='rojo'){mr[rid]=mr[rid]||[];view.motivo={kind:'mrol',mid:m.id,rol:rid}}else delete mr[rid]}
    await upd('marcas',m.id,{colores_rol:Object.keys(cr).length?cr:null,motivos_rol:Object.keys(mr).length?mr:null});render()},
  roldia:async el=>{const p=P(),aid=el.dataset.a,rid=el.dataset.r,sel=selActual(p,agenda(p));if(!sel)return;const s=sel.ses;if(s&&cerrDia(s,GID()))return toast('Día cerrado: pulsa Reabrir para cambiar.');
    const evn=s?s.evaluacion:evDeSeguro(p,sel.fecha),m=s?DB.marcas.find(x=>x.sesion_id===s.id&&x.alumno_id===aid):null,key=sel.fecha+'|'+sel.clave+'|'+aid;
    const cur=(m&&Array.isArray(m.roles_dia)&&m.roles_dia.length)?m.roles_dia:((view.rolesTmp&&view.rolesTmp[key])||(m?[]:rolesPorDefecto(aid,evn,sel.fecha))),nu=cur.includes(rid)?cur.filter(x=>x!==rid):[...cur,rid];
    if(m&&m.color!=='falta'&&m.color!=='falta_j'){const patch={roles_dia:nu};if(cur.includes(rid)){const cr={...(m.colores_rol||{})},mr={...(m.motivos_rol||{})};delete cr[rid];delete mr[rid];patch.colores_rol=Object.keys(cr).length?cr:null;patch.motivos_rol=Object.keys(mr).length?mr:null}await upd('marcas',m.id,patch)}else{(view.rolesTmp=view.rolesTmp||{})[key]=nu}
    render()},
  elige:async el=>{const val=el.dataset.k==='val',m=(val?DB.valoraciones:DB.marcas).find(x=>x.id===el.dataset.id);if(!m)return;await upd(val?'valoraciones':'marcas',m.id,{elige_ap:!m.elige_ap});toast(m.elige_ap?'Se usa la valoración del apoyo':'Se usa la tuya');render()},
  apmark:async el=>{const p=P(),aid=el.dataset.a,c=el.dataset.c,vv=view.apDia,ag=agenda(p).filter(d=>d.tipo==='clase'&&d.fecha<=hoy()&&!d.festivo&&!(d.ses&&d.ses.sin_clase)),cur=(vv&&ag.find(d=>d.fecha===vv.f&&d.clave===vv.k))||ag[ag.length-1];if(!cur)return;
    let s=cur.ses;if(!s){const r=await ins('sesiones',{proyecto_id:p.id,fecha:cur.fecha,clave:cur.clave,tipo:'clase',nombre:'',peso:1,evaluacion:evDeSeguro(p,cur.fecha),cerrada:false,sin_clase:false});if(!r)return;s=r[0]}
    const ex=apDe(s.id,aid);
    if(ex&&ex.color===c){DB.apMarcas=DB.apMarcas.filter(x=>x!==ex);render();const {error}=await sb.from('pe_ap_marcas').delete().eq('id',ex.id);if(error)fail(error);return}
    const nn=c==='naranja'||c==='rojo',eraNn=!!ex&&(ex.color==='naranja'||ex.color==='rojo');
    const row={id:ex?ex.id:uid(),proyecto_id:p.id,sesion_id:s.id,alumno_id:aid,prof_id:YO?YO.id:null,color:c,motivo:ex?(ex.motivo||''):'',motivos:nn?(eraNn&&Array.isArray(ex.motivos)?ex.motivos:[]):null};
    DB.apMarcas=DB.apMarcas.filter(x=>x!==ex);DB.apMarcas.push(row);if(nn&&!eraNn)view.motivo={kind:'apm',mid:row.id};render();
    const {error}=await sb.from('pe_ap_marcas').upsert(row,{onConflict:'sesion_id,alumno_id,prof_id'});if(error)fail(error)},
  apval:async el=>{const p=P(),e=+el.dataset.e,aid=el.dataset.a,rid=el.dataset.r,c=el.dataset.c,ex=apVal(aid,rid,e);
    if(ex&&ex.color===c){DB.apValoraciones=DB.apValoraciones.filter(x=>x!==ex);render();const {error}=await sb.from('pe_ap_valoraciones').delete().eq('id',ex.id);if(error)fail(error);return}
    const nn=c==='naranja'||c==='rojo',eraNn=!!ex&&(ex.color==='naranja'||ex.color==='rojo');
    const row={id:ex?ex.id:uid(),proyecto_id:p.id,alumno_id:aid,rol_id:rid,evaluacion:e,prof_id:YO?YO.id:null,color:c,motivos:nn?(eraNn&&Array.isArray(ex.motivos)?ex.motivos:[]):null,comentario:ex?(ex.comentario||''):''};
    DB.apValoraciones=DB.apValoraciones.filter(x=>x!==ex);DB.apValoraciones.push(row);if(nn&&!eraNn)view.motivo={kind:'apv',mid:row.id};render();
    const {error}=await sb.from('pe_ap_valoraciones').upsert(row,{onConflict:'alumno_id,rol_id,evaluacion,prof_id'});if(error)fail(error)},
  irfin:el=>{view.tab='eval';view.sub='res';view.evFin=+el.dataset.e;view.evq=+el.dataset.e;view.aid=null;view.from=null;window.scrollTo(0,0);render()},
  valrol:async el=>{const p=P(),e=+el.dataset.e,alv=DB.alumnos.find(x=>x.id===el.dataset.a);if(alv&&evCerrada(p,e,alv.grupo_id))return toast('Evaluación cerrada: pulsa Reabrir para cambiar una valoración.');
    const aid=el.dataset.a,rid=el.dataset.r,c=el.dataset.c,cur=DB.valoraciones.find(v=>v.alumno_id===aid&&v.rol_id===rid&&Number(v.evaluacion)===e);
    if(cur&&cur.color===c){DB.valoraciones=DB.valoraciones.filter(v=>v!==cur);render();const {error}=await sb.from('pe_valoraciones').delete().eq('id',cur.id);if(error)fail(error);return}
    const nn=c==='naranja'||c==='rojo',eraNn=!!cur&&(cur.color==='naranja'||cur.color==='rojo');
    const row={id:cur?cur.id:uid(),proyecto_id:p.id,alumno_id:aid,rol_id:rid,evaluacion:e,color:c,motivos:nn?(eraNn&&Array.isArray(cur.motivos)?cur.motivos:[]):null,comentario:cur?(cur.comentario||''):''};
    DB.valoraciones=DB.valoraciones.filter(v=>v!==cur);DB.valoraciones.push(row);if(nn&&!eraNn)view.motivo={kind:'val',mid:row.id};render();
    const {error}=await sb.from('pe_valoraciones').upsert(row,{onConflict:'alumno_id,rol_id,evaluacion'});if(error)fail(error)},
  cerrarval:async()=>{const p=P(),e=view.evFin||evActual(p),gid=GID(),dsc=diasSinCerrar(p,e);if(!esMio(DB.grupos.find(g=>g.id===gid)))return toast('Cada profesor cierra la evaluación de sus propios grupos.');if(dsc.length)return toast(`No se puede cerrar la ${e}ª evaluación: faltan por cerrar ${dsc.length} día(s) (${dsc.slice(0,6).map(d=>fd(d.fecha).slice(0,5)).join(', ')}${dsc.length>6?'…':''}). Cada día debe estar cerrado o marcado como sin clase.`,9000);const 
      idsG=new Set(alumnosDe(p,gid).map(a=>a.id)),pm=DB.valoraciones.filter(v=>v.proyecto_id===p.id&&Number(v.evaluacion)===e&&idsG.has(v.alumno_id)&&pendMotivo(v)).length;
    if(pm)return toast(`Falta el motivo en ${pm} valoración(es) en naranja o rojo. La evaluación no se cierra hasta completarlo.`,7000);
    const fv=pendientesVal(p,e,gid);if(!confirm(fv?`Quedan ${fv} rol(es) sin valorar: se calcularán solo con la media diaria. ¿Cerrar la ${e}ª evaluación?`:`¿Cerrar la ${e}ª evaluación? A partir de ahora su nota incluye la actuación.`))return;
    const ex=DB.cierres.find(c=>c.proyecto_id===p.id&&c.grupo_id===gid&&Number(c.evaluacion)===e);if(ex)await upd('cierres',ex.id,{cerrada:true});else await ins('cierres',{proyecto_id:p.id,grupo_id:gid,evaluacion:e,cerrada:true,fecha:hoy()});toast('Evaluación cerrada');render()},
  reabrirval:async()=>{const p=P(),e=view.evFin||evActual(p);if(!esMio(DB.grupos.find(g=>g.id===GID())))return toast('Solo el profesor del grupo puede reabrir su evaluación.');const ex=DB.cierres.find(c=>c.proyecto_id===p.id&&c.grupo_id===GID()&&Number(c.evaluacion)===e);if(ex){await upd('cierres',ex.id,{cerrada:false});toast('Evaluación reabierta');render()}},
  evgrupo:async el=>{const p=P(),eid=el.dataset.id,gid=el.dataset.g,c=el.dataset.c,ex=DB.evGrupo.find(x=>x.evento_id===eid&&x.grupo_id===gid);
    if(ex&&ex.color===c){DB.evGrupo=DB.evGrupo.filter(x=>x!==ex);render();const {error}=await sb.from('pe_ev_grupo').delete().eq('id',ex.id);if(error)fail(error);return}
    const row={id:ex?ex.id:uid(),proyecto_id:p.id,evento_id:eid,grupo_id:gid,color:c};DB.evGrupo=DB.evGrupo.filter(x=>x!==ex);DB.evGrupo.push(row);render();
    const {error}=await sb.from('pe_ev_grupo').upsert(row,{onConflict:'evento_id,grupo_id'});if(error)fail(error)},
  delfest:async el=>{await guardaH({festivos:horarioDe(P()).festivos.filter((_,i)=>i!==+el.dataset.i)})},
  delev:async el=>{if(confirm('¿Borrar el evento?')){await del('eventos',el.dataset.id);render()}},
  ficha:(el,e)=>{e.preventDefault();const alf=DB.alumnos.find(x=>x.id===el.dataset.id);if(alf&&!puedeFicha(alf))return toast('Solo puedes abrir la ficha de tus alumnos.');if(!view.aid)view.from={tab:view.tab,sub:view.sub,conf:view.conf,sel:view.sel,evTab:view.evTab,evRoles:view.evRoles,y:window.scrollY};view.aid=el.dataset.id;view.buscar=false;view.panel=null;view.rolSel=null;set_modoAlumno(false);if(!['eval','alumnos'].includes(view.tab))view.tab='alumnos';view.go=el.dataset.go||null;window.scrollTo(0,0);render()},
  back:()=>{const f=view.from;view.aid=null;view.from=null;set_modoAlumno(false);if(f){Object.assign(view,f);render();window.scrollTo(0,f.y||0)}else render()},
  fichanav:el=>{const als=alumnosVis(P()),i=als.findIndex(a=>a.id===view.aid),n=als[(i+(+el.dataset.d)+als.length)%als.length];if(n){view.aid=n.id;window.scrollTo(0,0);render()}},
  irdia2:el=>{view.from=null;view.aid=null;view.tab='dia';view.sub='hoy';view.sel={fecha:el.dataset.f,clave:el.dataset.k};view.evTab=null;view.cerrando=false;window.scrollTo(0,0);render()},
  irvico:()=>{view.aid=null;view.from=null;view.tab='eval';view.sub='res';view.evq=3;view.evFin=3;render()},
  verrol:el=>{view.aid=null;view.from=null;view.tab='alumnos';view.sub='roles';view.rolSel=el.dataset.id;view.panel=null;render()},
  mas:()=>{view.mas=!view.mas;render()},
  tramed:()=>{view.tramEd=!view.tramEd;render()},
  cuabre:el=>{view.cuOpen=view.cuOpen===el.dataset.id?null:el.dataset.id;render()},
  cunuevo:()=>{view.cuNuevo=!view.cuNuevo;render()},
  cuform:el=>{view.cuForm=el.dataset.v;render()},
  cufiltro:el=>{view.cuF=el.dataset.v;render()},
  tramsec:el=>{const c={...(view.tramCol||{})};c[el.dataset.s]=!c[el.dataset.s];view.tramCol=c;render()},
  tramcargar:async()=>{const p=P();let o=0;const rows=[];TRAM_INI.forEach(([sc,ts],si)=>ts.forEach((t,i)=>rows.push({proyecto_id:p.id,seccion:sc,texto:t,hecho:si===0&&i===0,fecha:null,orden:o++})));if(await ins('tramites',rows)){toast('Lista cargada: ya puedes editarla');render()}},
  tramup:el=>mueveTram(el.dataset.id,-1),
  tramdown:el=>mueveTram(el.dataset.id,1),
  tramdel:async el=>{if(confirm('¿Quitar esta tarea?')){await del('tramites',el.dataset.id);render()}},
  cuentadel:async el=>{if(confirm('¿Borrar este apunte?')){await del('cuentas',el.dataset.id);render()}},
  patpdf:()=>{const p=P();pdfDoc('Patrocinadores - '+p.nombre,htmlPatro(p))},
  patcopiar:async()=>{const p=P(),pats=patrocinadores(p),st=nv=>{const n=ESTR[nv]??0;return n?'★'.repeat(n):'·'},t='Patrocinadores · '+p.nombre+'\n(★★★ logo grande · ★★ mediano · ★ pequeño · · mínimo)\n\n'+pats.map(x=>st(x.nivel)+'  '+x.nombre+(x.logo?'':'  (falta el logo)')).join('\n');try{await navigator.clipboard.writeText(t);toast('Listado copiado')}catch(e){prompt('Copia el listado:',t)}},
  evroles:el=>{view.evRoles=+el.dataset.v;render()},
  evtodos:el=>{view.verTodos=el.dataset.v==='1';render()},
  eveval:el=>{view.evq=+el.dataset.v;view.evFin=view.evq;render()},
  rolespanel:el=>{if(!PUEDE_ROLES())return;view.panel={aid:el.dataset.id};render()},
  cerrarpanel:()=>{view.panel=null;render()},
  nota:el=>{const p=P(),d=selActual(p,agenda(p));view.nota={aid:el.dataset.id,fecha:d?d.fecha:hoy()};render()},
  cerrarnota:()=>{view.nota=null;render()},
  buscar:()=>{view.buscar=true;render()},
  cerrarbuscar:()=>{view.buscar=false;render()},
  hoja:()=>{view.hoja=true;render()},
  cerrarhoja:()=>{view.hoja=false;render()},
  pdfhoja:()=>pdfDoc('Qué significa cada color',htmlHoja(P())),
  hojadef:async()=>{if(confirm('¿Restaurar los textos originales de los cinco colores?'))await guardaR({hoja:HOJA_DEF})},
  calcauto:async()=>{if(confirm('¿Volver al texto automático?'))await guardaR({texto_calculo:''})},
  motivosel:el=>{view.motivo={mid:el.dataset.id,kind:el.dataset.k||'marca',rol:el.dataset.r||null};render()},
  cerrarmotivo:()=>{view.motivo=null;render()},
  motivotoggle:async el=>{const kd=MK[el.dataset.k||'marca'],m=kd.arr().find(x=>x.id===el.dataset.m);if(!m)return;const n=el.dataset.n;
    if(el.dataset.k==='mrol'){const rid=el.dataset.r,mr={...(m.motivos_rol||{})},cur=mr[rid]||[];mr[rid]=cur.includes(n)?cur.filter(x=>x!==n):[...cur,n];await upd('marcas',m.id,{motivos_rol:mr});render();return}
    const cur=Array.isArray(m.motivos)?m.motivos:[],nu=cur.includes(n)?cur.filter(x=>x!==n):[...cur,n];await upd(kd.t,m.id,{motivos:nu});render()},
  quitaad:async el=>{await upd('asignaciones',el.dataset.id,{valor_adaptado:null});toast('Adaptado quitado: el rol vuelve a su valor normal');render()},
  copiaenlace:async el=>{const x=DB.profesores.find(q=>q.id===el.dataset.id);if(!x)return;const url=location.href.split('#')[0].split('?')[0]+'?t='+x.token;try{await navigator.clipboard.writeText(url);toast('Enlace copiado')}catch(e){prompt('Copia este enlace:',url)}},
  regenlink:async el=>{const x=DB.profesores.find(q=>q.id===el.dataset.id);if(!x)return;if(confirm('¿Crear un enlace nuevo para '+x.nombre+'? El anterior dejará de funcionar.')){await upd('profesores',x.id,{token:uid().replace(/-/g,'')+uid().replace(/-/g,'').slice(0,8)});toast('Enlace nuevo creado');render()}},
  delenl:async el=>{const e=DB.enlaces.find(q=>q.id===el.dataset.id);if(e&&confirm('¿Quitar «'+e.nombre+'»?')){await del('enlaces',e.id);render()}},
  copiaseg:el=>{const todo=el.dataset.all==='1',ps=todo?DB.proyectos:[P()],ids=new Set(ps.map(x=>x.id)),out={app:'CEM · Creación Escénico-Musical',version:1,fecha:new Date().toISOString(),proyectos:ps,datos:{}};
    Object.keys(TBL).forEach(k=>{if(k!=='proyectos')out.datos[k]=DB[k].filter(r=>ids.has(r.proyecto_id)).map(r=>k==='profesores'?(({token,...q})=>q)(r):r)});
    bajar(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}),`CEM-copia-${todo?'todos-los-musicales':nombreArchivo(ps[0].nombre)}-${hoy()}.json`);toast('Copia de seguridad descargada')},
  xlsnotas:()=>{const p=P(),n=v=>v===null||v===undefined||isNaN(v)?'':String(Math.round(v*100)/100).replace('.',','),t=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    const filas=[['Nº','Alumno/a','Grupo','1ª evaluación','2ª evaluación','3ª evaluación','Nota final calculada','Redondeada','Manual','Nota a publicar'].map(t)];
    alumnosDe(p).forEach(a=>{const f=calcFinal(p,a),ev=f.ev.map(x=>x.nota===null?null:(x.notaFinalEv??x.nota)),man=a.nota_manual!==null&&a.nota_manual!==undefined&&a.nota_manual!=='',red=f.final===null?null:Math.round(f.final),pub=man?Number(a.nota_manual):red;
      filas.push([numDe(a)??'',t(nomDe(a)),t((grupoDe(a)||{}).nombre||''),...ev.map(n),n(f.final),red===null?'':red,man?n(Number(a.nota_manual)):'',pub===null?'':n(pub)])});
    bajar(new Blob(['\ufeff'+filas.map(r=>r.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),`notas-${nombreArchivo(p.nombre)}-${hoy()}.csv`);toast('Notas exportadas: ábrelas con Excel')},
  deshacer:()=>deshacer(),
  pdfreparto:()=>pdfDoc('Reparto del musical',htmlReparto(P())),
  pdfcuadrante:()=>pdfDoc('Cuadrante de técnicos',htmlCuadrante(P())),
  delprof:async el=>{const x=DB.profesores.find(q=>q.id===el.dataset.id);if(!x)return;if(DB.grupos.some(g=>g.profesor_id===x.id))return toast('Ese profesor tiene un grupo asignado: cambia antes el profesor del grupo.',5000);if(confirm('¿Quitar a '+x.nombre+'? Sus marcas y valoraciones se conservan en las notas.')){await del('profesores',x.id);render()}},
  delgrupo:async el=>{const p=P(),g=DB.grupos.find(q=>q.id===el.dataset.id);if(!g)return;if(alumnosDe(p,g.id).length)return toast('Ese grupo todavía tiene alumnos: muévelos antes a otro grupo.',5000);if(gruposDe(p).length<2)return toast('Tiene que haber al menos un grupo.');if(confirm('¿Quitar el grupo '+g.nombre+'?')){await del('grupos',g.id);render()}},
  delmot:async el=>{await guardaR({motivos:reglas(P()).motivos.filter((_,i)=>i!==+el.dataset.i)})},
  modo:()=>{set_modoAlumno(!modoAlumno);render()},
  print:()=>window.print(),
  pdffull:()=>{const p=P(),a=DB.alumnos.find(x=>x.id===view.aid);if(a)pdfDoc('Informe - '+nomDe(a),htmlFicha(p,a,false))},
  pdfalu:()=>{const p=P(),a=DB.alumnos.find(x=>x.id===view.aid);if(a)pdfDoc('Mi seguimiento - '+nomDe(a),htmlFicha(p,a,true))},
  pdfgrupo:()=>{const p=P();pdfDoc('Resumen de evaluación - '+p.nombre,htmlGrupo(p),true)},
  arch:async el=>{const p=DB.proyectos.find(x=>x.id===el.dataset.id);await upd('proyectos',p.id,{estado:p.estado==='activo'?'archivado':'activo'});toast(p.estado==='archivado'?'Musical archivado':'Musical reactivado');render()},
  delp:async el=>{if(confirm('¿Borrar este musical y TODOS sus datos? No se puede deshacer.')){await del('proyectos',el.dataset.id);DB.alumnos=DB.alumnos.filter(x=>x.proyecto_id!==el.dataset.id);set_view({...view,tab:'home',pid:null});render()}},
  delal:async el=>{if(confirm('¿Borrar al alumno y todos sus datos?')){const id=el.dataset.id;await del('alumnos',id);['asignaciones','marcas','vico'].forEach(k=>DB[k]=DB[k].filter(x=>x.alumno_id!==id));render()}},
  delasg:async el=>{await del('asignaciones',el.dataset.id);render()},
  delrol:async el=>{if(DB.asignaciones.some(x=>x.rol_id===el.dataset.id))return toast('Hay alumnos con este rol. Quítaselo primero.');await del('roles',el.dataset.id);render()}
};
