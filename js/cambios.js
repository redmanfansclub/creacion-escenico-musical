import { DB, MK, asgEvs, reglas } from './calculo.js';
import { P, fail, ins, num, sb, toast, uid, upd, view } from './datos.js';
import { render } from './marco.js';
import { evsDesde, sesDe, sesionSel } from './hoy.js';
import { A } from './acciones.js';
import { patrocinadores, urlSegura } from './produccion.js';
export const C={
  sinmot:async el=>{if(!el.value)return;const m=el.value;el.value='';await A.sinclase({dataset:{f:el.dataset.f,k:el.dataset.k,m}})},
  sinmotcambia:async el=>{const s=DB.sesiones.find(x=>x.id===el.dataset.id);if(s){await upd('sesiones',s.id,{motivo:el.value});render()}},
  noeval:async el=>{const p=P(),f=el.dataset.f,k=el.dataset.k||'clase';let s=sesDe(p,f,k);
    if(!s){view.sel={fecha:f,clave:k};s=await sesionSel(p)}if(!s)return;await upd('sesiones',s.id,{no_eval:el.checked});toast(el.checked?'Día no evaluable: no cuenta para nadie':'Vuelve a contar');render()},
  motivo:async el=>{const kd=MK[el.dataset.k||'marca'],m=kd.arr().find(x=>x.id===el.dataset.id);if(m)await upd(kd.t,m.id,{motivo:el.value})},
  apdia:el=>{const [f,k]=el.value.split('|');view.apDia={f,k};render()},
  proftipo:async el=>{const x=DB.profesores.find(q=>q.id===el.dataset.id);if(!x)return;if(el.value==='apoyo'&&DB.grupos.some(g=>g.profesor_id===x.id)){toast('Ese profesor tiene un grupo asignado: cambia antes el profesor del grupo.',5000);render();return}await upd('profesores',x.id,{tipo:el.value});render()},
  profact:async el=>{await upd('profesores',el.dataset.id,{activo:el.checked});toast(el.checked?'Enlace activado':'Enlace desactivado: ya no funciona');render()},
  enlnom:async el=>{const n=el.value.trim();if(n)await upd('enlaces',el.dataset.id,{nombre:n});render()},
  enlurl:async el=>{const u=el.value.trim();if(u)await upd('enlaces',el.dataset.id,{url:urlSegura(u)});render()},
  enlimp:async el=>{await upd('enlaces',el.dataset.id,{importante:el.checked});render()},
  enlvis:async el=>{await upd('enlaces',el.dataset.id,{visible:el.checked});toast(el.checked?'El profesorado lo verá con su enlace':'Ya no lo ve el profesorado');render()},
  personaje:async el=>{await upd('asignaciones',el.dataset.id,{personaje:el.value.trim()||null});render()},
  profnom:async el=>{const n=el.value.trim();if(n)await upd('profesores',el.dataset.id,{nombre:n});render()},
  grnom:async el=>{const n=el.value.trim();if(n)await upd('grupos',el.dataset.id,{nombre:n});render()},
  grprof:async el=>{await upd('grupos',el.dataset.id,{profesor_id:el.value});render()},
  algrupo:async el=>{await upd('alumnos',el.dataset.id,{grupo_id:el.value});toast('Alumno cambiado de grupo');render()},
  motnom:async el=>{const m=[...reglas(P()).motivos],i=+el.dataset.i;m[i]={...m[i],n:el.value.trim()||m[i].n};await guardaR({motivos:m})},
  motamb:async el=>{const m=[...reglas(P()).motivos],i=+el.dataset.i;m[i]={...m[i],a:el.value};await guardaR({motivos:m})},
  resest:async el=>{const p=P(),eid=el.dataset.e,aid=el.dataset.a,est=el.value,cur=DB.resultados.find(x=>x.evento_id===eid&&x.alumno_id===aid);
    if(est==='participa'){if(cur){DB.resultados=DB.resultados.filter(x=>x!==cur);render();const {error}=await sb.from('pe_resultados').delete().eq('id',cur.id);if(error)fail(error)}return}
    const row={id:cur?cur.id:uid(),proyecto_id:p.id,evento_id:eid,alumno_id:aid,estado:est,valor_manual:est==='falta_j'&&cur?cur.valor_manual:null,motivo:(est==='falta_j'||est==='penalizado')&&cur?(cur.motivo||''):''};
    DB.resultados=DB.resultados.filter(x=>x!==cur);DB.resultados.push(row);render();const {error}=await sb.from('pe_resultados').upsert(row,{onConflict:'evento_id,alumno_id'});if(error)fail(error)},
  resval:async el=>{const x=DB.resultados.find(q=>q.id===el.dataset.id);if(x){await upd('resultados',x.id,{valor_manual:el.value===''?null:num(el.value)});render()}},
  tramhecho:async el=>{await upd('tramites',el.dataset.id,{hecho:el.checked});render()},
  tramtxt:async el=>{const v=el.value.trim();if(v)await upd('tramites',el.dataset.id,{texto:v});render()},
  tramfecha:async el=>{await upd('tramites',el.dataset.id,{fecha:el.value||null});render()},
  driveurl:async el=>{const u=el.value.trim();await guardaR({drive:u?urlSegura(u):''})},
  logotog:async el=>{const x=patrocinadores(P()).find(q=>q.k===el.dataset.k);if(!x)return;for(const id of x.ids)await upd('cuentas',id,{logo:el.checked});render()},
  cuenta:async el=>{const c=DB.cuentas.find(x=>x.id===el.dataset.id);if(!c)return;const f=el.dataset.f;let patch={};
    if(f==='importe')patch.importe=Math.max(0,num(el.value));
    else if(f==='cantidad'||f==='precio'){const q=f==='cantidad'?Math.max(0,Math.round(num(el.value))):(c.cantidad||0),pr=f==='precio'?Math.max(0,num(el.value)):(c.precio||0);patch={cantidad:q,precio:pr,importe:Math.round(q*pr*100)/100}}
    else if(f==='fecha')patch.fecha=el.value||null;
    else patch[f]=el.value;
    await upd('cuentas',c.id,patch);render()},
  comval:async el=>{const kd=MK[el.dataset.k||'val'],v=kd.arr().find(q=>q.id===el.dataset.id);if(v)await upd(kd.t,v.id,{comentario:el.value})},
  adapt:async el=>{await upd('asignaciones',el.dataset.id,{valor_adaptado:el.value===''?null:num(el.value)});render()},
  vman:async el=>{await upd('vico',el.dataset.id,{valor_manual:el.value===''?null:num(el.value)});render()},
  rolf:async el=>{const f=el.dataset.f,txt=f==='nombre'||f==='bloque';await upd('roles',el.dataset.id,{[f]:txt?el.value:Math.max(0,Math.min(10,num(el.value)))});render()},
  nivel:async el=>{await upd('asignaciones',el.dataset.id,{nivel:el.value||null});render()},
  genero:async el=>{await upd('alumnos',el.dataset.id,{genero:el.value||null});render()},
  addrol:async el=>{if(!el.value)return;await ins('asignaciones',{proyecto_id:view.pid,alumno_id:el.dataset.a,rol_id:el.value,factor:1,evals:evsDesde(P())});render()},
  evasg:async el=>{const x=DB.asignaciones.find(q=>q.id===el.dataset.id);if(!x)return;const e=+el.dataset.e,cur=asgEvs(x),nuevo=el.checked?[...new Set([...cur,e])].sort():cur.filter(v=>v!==e);await upd('asignaciones',x.id,{evals:nuevo});render()}
};
export const guardaH=async patch=>{const p=P(),ok=await upd('proyectos',p.id,{horario:{...(p.horario||{}),...patch}});if(ok){toast('Guardado');render()}};
export const guardaR=async patch=>{const p=P();if(await upd('proyectos',p.id,{reglas:{...(p.reglas||{}),...patch}})){toast('Guardado');render();return true}};
