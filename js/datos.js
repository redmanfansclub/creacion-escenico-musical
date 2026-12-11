
const SB_URL='https://uaqktciswfjzcorrevrh.supabase.co',SB_KEY='sb_publishable_JoSi5-B_NIAD12NDtpaSQw_Yxp6HMbj';
// Cada petición tiene un tiempo máximo: con cobertura mala se trata como «sin conexión», no se queda colgada.
const conLimite=ms=>(url,op={})=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);if(op.signal)op.signal.addEventListener('abort',()=>c.abort());return fetch(url,{...op,signal:c.signal}).finally(()=>clearTimeout(t))};
const sb0=window.supabase.createClient(SB_URL,SB_KEY,{global:{fetch:conLimite(20000)}}),TOKEN=new URLSearchParams(location.search).get('t');
let YO=null,ES_JEFE=true;
const sb=RED.envuelve(TOKEN?(()=>{
  const inv=t=>Object.keys(TBL).find(k=>TBL[k]===t);
  const w=async(t,op,fila,id)=>{const k=inv(t);if(!k)return {error:{message:'Tabla no permitida'}};
    for(const f of (Array.isArray(fila)?fila:[fila])){const {data,error}=await sb0.rpc('pe_prof_escribe',{p_token:TOKEN,p_tabla:k,p_op:op,p_fila:f,p_id:id||null});if(error)return {error};if(data&&data.error)return {error:{message:data.error}}}
    return {error:null}};
  return {auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){}},from:t=>({insert:r=>w(t,'insert',r),upsert:r=>w(t,'upsert',r),update:pt=>({eq:(c,v)=>w(t,'update',pt,v)}),delete:()=>({eq:(c,v)=>c==='id'?w(t,'delete',{},v):Promise.resolve({error:{message:'No permitido'}})}),select:async()=>({data:[],error:null})})}
})():sb0);
const TBL={proyectos:'pe_proyectos',alumnos:'pe_alumnos',roles:'pe_roles',asignaciones:'pe_asignaciones',sesiones:'pe_sesiones',marcas:'pe_marcas',eventos:'pe_eventos',vico:'pe_vico',notas:'pe_notas',valoraciones:'pe_valoraciones',resultados:'pe_resultados',cierres:'pe_cierres',profesores:'pe_profesores',grupos:'pe_grupos',cierresDia:'pe_cierres_dia',evGrupo:'pe_ev_grupo',apMarcas:'pe_ap_marcas',apValoraciones:'pe_ap_valoraciones',enlaces:'pe_enlaces',cuentas:'pe_cuentas',tramites:'pe_tramites'};
const $=s=>document.querySelector(s),uid=()=>crypto.randomUUID(),hoy=()=>new Date().toISOString().slice(0,10);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const num=v=>{const n=Number(String(v).replace(',','.'));return isNaN(n)?0:n};
const fmt=n=>n===null||n===undefined?'—':(Math.round(n*10)/10).toString().replace('.',',');
const evDeFecha=f=>{const m=+f.slice(5,7);return m>=9?1:m<=3?2:3};
let auth={mode:'login',user:null},view={tab:'home',sub:'hoy',pid:null,aid:null,conf:'datos'};
let fecha=hoy(),evalSel=evDeFecha(hoy()),verVal=localStorage.getItem('pe_ver')==='1',modoAlumno=false;
const P=()=>DB.proyectos.find(p=>p.id===view.pid);
const eMay=s=>s===s.toUpperCase()&&s!==s.toLowerCase();
const titulo=s=>String(s).trim().toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
const tit=s=>eMay(s)?titulo(s):s;
const numDe=a=>{if(a.numero!==null&&a.numero!==undefined)return a.numero;const m=String(a.nombre).match(/^\s*(\d+)[\s.\-]+/);return m?+m[1]:null};
const nomDe=a=>tit(String(a.nombre).replace(/^\s*\d+[\s.\-]+/,'').trim());
const pct=(p,c)=>Math.max(0,Math.min(100,Number(reglas(p).rubrica[c])*10));
const ordAl=(x,y)=>(numDe(x)??1e9)-(numDe(y)??1e9)||nomDe(x).localeCompare(nomDe(y),'es');
const esAdaptado=a=>DB.asignaciones.some(x=>x.alumno_id===a.id&&x.valor_adaptado!==null&&x.valor_adaptado!==undefined);
const alumnosDe=(p,gid)=>DB.alumnos.filter(a=>a.proyecto_id===p.id&&(!gid||a.grupo_id===gid)).sort(ordAl);
const PUEDE_ROLES=()=>ES_JEFE||!!YO;
const gruposDe=p=>DB.grupos.filter(g=>g.proyecto_id===p.id).sort((a,b)=>(a.orden??0)-(b.orden??0)||String(a.nombre).localeCompare(String(b.nombre),'es'));
const profDe=g=>DB.profesores.find(x=>x.id===g.profesor_id);
const grupoDe=a=>DB.grupos.find(g=>g.id===a.grupo_id);
const misGrupos=p=>YO&&YO.tipo==='musica'?gruposDe(p).filter(g=>g.profesor_id===YO.id):gruposDe(p);
const alumnosVis=p=>YO&&YO.tipo==='musica'?alumnosDe(p).filter(a=>misGrupos(p).some(g=>g.id===a.grupo_id)):alumnosDe(p);
const puedeFicha=a=>!YO||YO.tipo==='apoyo'||misGrupos(P()).some(g=>g.id===a.grupo_id);
const GID=()=>{const p=P();if(!p)return null;const gs=misGrupos(p);if(view.gid&&gs.some(g=>g.id===view.gid))return view.gid;const mio=YO?null:gs.find(g=>{const q=profDe(g);return q&&q.es_jefe});return (mio||gs[0]||{}).id||null};
const cerrDia=(s,gid)=>DB.cierresDia.some(x=>x.sesion_id===s.id&&x.grupo_id===gid&&x.cerrada);
const cerradaAlgunGrupo=s=>DB.cierresDia.some(x=>x.sesion_id===s.id&&x.cerrada);
const setCierreDia=async(sid,gid,val)=>{const ex=DB.cierresDia.find(x=>x.sesion_id===sid&&x.grupo_id===gid);if(ex)return upd('cierresDia',ex.id,{cerrada:val});return ins('cierresDia',{proyecto_id:P().id,sesion_id:sid,grupo_id:gid,cerrada:val})};
const limpia=s=>String(s||'').replace(/["“”«»]/g,'').trim();
function parseAl(l){const m=l.match(/^\s*(\d+)[\s.\-;\t]+(.+)$/),num=m?+m[1]:null,r=(m?m[2]:l).split(/[;\t]/).map(x=>x.trim());return {numero:num,nombre:tit(r[0]||''),grupo:r[1]||''}}
const nAl=a=>(numDe(a)?numDe(a)+'. ':'')+esc(nomDe(a));
const rolesDe=p=>DB.roles.filter(r=>r.proyecto_id===p.id).sort((x,y)=>x.orden-y.orden);
function toast(m,ms=3500){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',ms)}
function fail(e){console.warn(e);const m=String(e.message||e);toast(/Load failed|Failed to fetch|NetworkError/i.test(m)?'No hay conexión con Supabase. Si usas Safari, prueba en ventana privada o desactiva extensiones y bloqueadores para esta web.':/column|schema cache/i.test(m)?'Falta ejecutar el último SQL de actualización en Supabase ('+m+')':'No se pudo guardar: '+m,9000)}
async function ins(k,rows){const arr=Array.isArray(rows)?rows:[rows];arr.forEach(x=>x.id=x.id||uid());const {error}=await sb.from(TBL[k]).insert(arr);if(error){fail(error);return null}DB[k].push(...arr);return arr}
async function upd(k,id,patch){const {error}=await sb.from(TBL[k]).update(patch).eq('id',id);if(error){fail(error);return false}Object.assign(DB[k].find(x=>x.id===id),patch);return true}
async function del(k,id){const {error}=await sb.from(TBL[k]).delete().eq('id',id);if(error){fail(error);return false}DB[k]=DB[k].filter(x=>x.id!==id);return true}
// Aplica unos datos (del servidor o los guardados en el dispositivo)
function aplicaDatos(src){Object.keys(TBL).forEach(k=>{DB[k]=src[k]||[]});DB.proyectos.sort((a,b)=>(a.created_at||'').localeCompare(b.created_at||''))}
// Lee todo del servidor. Devuelve {datos} o {sinRed:true} o {error}
async function traeDatos(){
  if(TOKEN){
    const {data,error}=await sb0.rpc('pe_prof_datos',{p_token:TOKEN}).then(r=>r,e=>({error:e}));
    if(error&&RED.esRed(error))return {sinRed:true};
    if(error||!data||data.error)return {error:error||{message:(data&&data.error)||'Enlace no válido.'}};
    return {datos:data,yo:data.yo};
  }
  const keys=Object.keys(TBL);
  const res=await Promise.all(keys.map(k=>sb.from(TBL[k]).select('*').then(r=>r,e=>({error:e}))));
  if(res.some(r=>r.error&&RED.esRed(r.error)))return {sinRed:true};
  const OPC=['apMarcas','apValoraciones','enlaces','cuentas','tramites'];let faltaE=false;
  res.forEach((r,i)=>{if(r.error&&OPC.includes(keys[i])){r.data=[];r.error=null;faltaE=true}});
  const bad=res.find(r=>r.error);
  if(bad)return {error:bad.error};
  const datos={};keys.forEach((k,i)=>datos[k]=res[i].data||[]);
  return {datos,faltaE};
}
async function loadData(){
  $('#app').innerHTML='<div class="card muted" style="text-align:center">Cargando…</div>';
  if(RED.pend()&&RED.hayRed())await RED.vacia();       // primero se sube lo que quedó pendiente
  const r=await traeDatos();
  if(r.sinRed){
    const s=await RED.snap();
    if(!s){$('#app').innerHTML='<div class="card"><b>Sin conexión.</b><p class="muted">Todavía no hay datos guardados en este dispositivo. Conéctate una vez a internet para que la app los guarde; después podrás abrirla sin conexión.</p><button class="btn gold" data-act="reintentar">Reintentar</button></div>';return}
    aplicaDatos(s.db);render();toast('Sin conexión: se muestran los datos guardados en este dispositivo ('+new Date(s.t).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'). Lo que apuntes se enviará al volver la red.',7000);return
  }
  if(r.error){$('#app').innerHTML=`<div class="card"><b>No se pudieron cargar los datos.</b><p class="muted">${esc(r.error.message)}</p><p class="muted">¿Has ejecutado en Supabase todos los archivos SQL, hasta la última actualización?</p></div>`;return}
  aplicaDatos(r.datos);RED.guarda(snapObj());
  render();await autoNormaliza();render();
  if(r.faltaE)toast('Falta ejecutar algún archivo SQL de actualización (G, I, J o K) en Supabase.',9000);
}
// Al volver la red y vaciar la cola: se leen de nuevo los datos del servidor, sin molestar si estás escribiendo
async function refresca(){
  const el=document.activeElement;if(el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)){setTimeout(refresca,8000);return}
  const r=await traeDatos();if(!r.datos)return;
  aplicaDatos(r.datos);RED.guarda(snapObj());render();
}
const snapObj=()=>TOKEN?{...DB,yo:YO}:DB;
RED.fuente(snapObj);RED.alVaciar(refresca);
async function autoNormaliza(){
  if(!DB.alumnos.length||!('numero' in DB.alumnos[0]))return;
  const cambios=[];
  DB.alumnos.forEach(a=>{if(/^\s*\d+[\s.\-]/.test(a.nombre)||eMay(a.nombre)){const nombre=nomDe(a),numero=numDe(a);if(nombre!==a.nombre||numero!==(a.numero??null))cambios.push([a.id,{nombre,numero}])}});
  if(!cambios.length)return;
  await Promise.all(cambios.map(([id,pt])=>upd('alumnos',id,pt)));
  toast(cambios.length+' alumno(s) ordenados: número aparte y nombre con inicial.');
}
