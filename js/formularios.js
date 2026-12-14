import { COLORES, DB, HOJA_DEF, penalJust, reglas, topesDe } from './calculo.js';
import { $, GID, P, YO, fmt, gruposDe, hoy, ins, limpia, nomDe, num, parseAl, rolesDe, set_verVal, set_view, tit, toast, uid, upd, verVal, view } from './datos.js';
import { render } from './marco.js';
import { evDeSeguro, horarioDe } from './hoy.js';
import { urlSegura } from './produccion.js';
import { rolesIni } from './acciones.js';
import { guardaH, guardaR } from './cambios.js';
export const F={
  tram:async d=>{const p=P(),mx=Math.max(-1,...DB.tramites.filter(t=>t.proyecto_id===p.id).map(t=>t.orden||0));if(await ins('tramites',{proyecto_id:p.id,seccion:(d.seccion||'').trim()||'Otros',texto:d.texto.trim(),hecho:false,fecha:d.fecha||null,orden:mx+1})){toast('Tarea añadida');render()}},
  patro:async d=>{if(!d.nombre.trim())return;if(await ins('cuentas',{proyecto_id:view.pid,tipo:'ingreso',categoria:'Patrocinio',concepto:d.nombre.trim(),importe:Math.round(num(d.importe)*100)/100,fecha:d.fecha||hoy(),logo:false,nota:''})){toast('Aportación apuntada');render()}},
  gasto:async d=>{if(await ins('cuentas',{proyecto_id:view.pid,tipo:'gasto',categoria:d.categoria,concepto:d.concepto.trim(),importe:Math.round(num(d.importe)*100)/100,fecha:d.fecha||hoy(),nota:''})){toast('Gasto apuntado');render()}},
  ingr:async d=>{if(await ins('cuentas',{proyecto_id:view.pid,tipo:'ingreso',categoria:d.categoria,concepto:d.concepto.trim(),importe:Math.round(num(d.importe)*100)/100,fecha:d.fecha||hoy(),nota:''})){toast('Ingreso apuntado');render()}},
  entr:async d=>{const r=reglas(P()),z=(r.entradas||[]).find(x=>x.n===d.zona),q=Math.max(0,Math.round(num(d.cantidad))),pr=d.precio===''||d.precio===undefined?Number(z?z.p:0):num(d.precio);if(!q)return toast('Pon cuántas entradas.');if(await ins('cuentas',{proyecto_id:view.pid,tipo:'ingreso',categoria:'Entradas',concepto:d.zona,cantidad:q,precio:pr,funcion:+d.funcion,importe:Math.round(q*pr*100)/100,fecha:d.fecha||hoy(),nota:''})){toast('Entradas apuntadas');render()}},
  entcfg:async d=>{const z=[];for(let i=0;i<5;i++){const n=(d['zn'+i]||'').trim();if(n)z.push({n,p:Math.max(0,num(d['zp'+i]))})}if(!z.length)return toast('Pon al menos una zona.');await guardaR({entradas:z,funciones:[(d.f0||'').trim()||'Función 1',(d.f1||'').trim()||'Función 2']})},
  nivcfg:async d=>{const g=num(d.g),m=num(d.m),x=num(d.x);if(!(g>m&&m>x))return toast('Tiene que cumplirse: grande desde > mediano desde > mínimo hasta.',6000);await guardaR({patro:{grande:g,mediano:m,minimo:x}})},
  hoja:async d=>{const h={};COLORES.forEach(c=>h[c]=d['h_'+c]||HOJA_DEF[c]);await guardaR({hoja:h})},
  motnuevo:async d=>{if(!d.nombre.trim())return;await guardaR({motivos:[...reglas(P()).motivos,{n:d.nombre.trim(),a:d.ambito}]})},
  calculo:async d=>{await guardaR({texto_calculo:d.texto.trim()})},
  notarapida:async d=>{const n=view.nota;if(!n)return;if(await ins('notas',{proyecto_id:view.pid,alumno_id:n.aid,fecha:n.fecha,texto:d.texto.trim(),prof_id:YO?YO.id:null})){view.nota=null;toast('Nota guardada en su registro');render()}},
  clases:async d=>{const cl=[];for(let i=0;i<6;i++)if(d['c_d'+i]&&d['c_h'+i])cl.push({dia:+d['c_d'+i],hora:d['c_h'+i]});await guardaH({clases:cl})},
  fechas:async d=>guardaH({desde:d.desde||'',evals:[d.fin1||'',d.fin2||''],inis:[d.ini2||'',d.ini3||'']}),
  horas:async d=>{const hs=[];for(let i=0;i<9;i++)if(d['h_n'+i]&&d['h_i'+i]&&d['h_f'+i])hs.push({n:d['h_n'+i].trim(),ini:d['h_i'+i],fin:d['h_f'+i],recreo:!!d['h_r'+i]});if(!hs.length)return toast('Pon al menos una hora.');await guardaH({horas:hs})},
  festivo:async d=>guardaH({festivos:[...horarioDe(P()).festivos,{nombre:d.nombre||'Festivo',ini:d.ini,fin:d.fin||d.ini}]}),
  semana:async d=>{const dt=new Date(d.dia+'T12:00:00'),l=new Date(dt),v=new Date(dt);l.setDate(dt.getDate()-((dt.getDay()+6)%7));v.setDate(l.getDate()+4);const iso=x=>x.toISOString().slice(0,10);await guardaH({festivos:[...horarioDe(P()).festivos,{nombre:d.nombre||'Semana festiva',ini:iso(l),fin:iso(v)}]})},
  extra:async d=>{const p=P(),peso=d.peso_otro?num(d.peso_otro):(num(d.peso)||1),clave='extra-'+Date.now().toString(36);const r=await ins('sesiones',{proyecto_id:p.id,fecha:d.fecha,clave,tipo:'extra',nombre:d.nombre.trim(),peso,evaluacion:evDeSeguro(p,d.fecha),cerrada:false,sin_clase:false});if(r){view.sel={fecha:d.fecha,clave};view.cerrando=false;toast('Día extra añadido');render()}},
  nuevo:async d=>{const r=await ins('proyectos',{nombre:limpia(d.nombre),curso:d.curso,optativa:d.curso==='4ESO'?'Creaciones escénico-musicales':'Música, espectáculo y comunicación',fecha_inicio:d.fecha_inicio||null,fecha_fin:d.fecha_fin||null,estado:'activo',reglas:{}});if(!r)return;await ins('roles',rolesIni(r[0].id));const jf=DB.profesores.find(x=>x.es_jefe),pr0=await ins('profesores',{proyecto_id:r[0].id,nombre:jf?jf.nombre:'Jefe de departamento',tipo:'musica',es_jefe:true,activo:true});if(pr0)await ins('grupos',{proyecto_id:r[0].id,nombre:'Grupo 1',profesor_id:pr0[0].id,orden:0});set_view({...view,tab:'conf',conf:'alumnos',pid:r[0].id,gid:null});toast('Musical creado. Añade ahora los alumnos.');render()},
  datos:async d=>{if(await upd('proyectos',view.pid,{nombre:limpia(d.nombre),optativa:d.optativa,fecha_inicio:d.fecha_inicio||null,fecha_fin:d.fecha_fin||null,notas:d.notas})){toast('Guardado');render()}},
  evento:async d=>{if(await ins('eventos',{proyecto_id:view.pid,nombre:d.nombre,tipo:d.tipo,evaluacion:+d.evaluacion,fecha:d.fecha||null,sede:d.sede,peso:num(d.peso)||1})){render()}},
  alumno:async d=>{if(await ins('alumnos',{proyecto_id:view.pid,numero:d.numero?+d.numero:null,nombre:tit(d.nombre),grupo:'',grupo_id:d.gid||GID()})){render()}},
  enlace:async d=>{if(await ins('enlaces',{proyecto_id:view.pid,categoria:d.cat,nombre:d.nombre.trim(),url:urlSegura(d.url),importante:false,visible:false,orden:DB.enlaces.filter(e=>e.proyecto_id===view.pid).length})){toast('Enlace añadido');render()}},
  profe:async d=>{if(await ins('profesores',{proyecto_id:view.pid,nombre:d.nombre.trim(),tipo:d.tipo==='apoyo'?'apoyo':'musica',es_jefe:false,activo:true,token:uid().replace(/-/g,'')+uid().replace(/-/g,'').slice(0,8)})){toast('Profesor añadido');render()}},
  grupo:async d=>{if(await ins('grupos',{proyecto_id:view.pid,nombre:d.nombre.trim(),profesor_id:d.prof,orden:gruposDe(P()).length})){toast('Grupo añadido');render()}},
  nota:async d=>{if(await ins('notas',{proyecto_id:view.pid,alumno_id:view.aid,fecha:d.fecha||hoy(),texto:d.texto.trim(),prof_id:YO?YO.id:null})){render()}},
  importar:async d=>{const ya=new Set(DB.alumnos.filter(a=>a.proyecto_id===view.pid).map(a=>nomDe(a).toLowerCase()));const rows=[];String(d.lista||'').split(/\r?\n/).forEach(l=>{const r=parseAl(l);if(r.nombre&&!ya.has(r.nombre.toLowerCase())){ya.add(r.nombre.toLowerCase());rows.push({proyecto_id:view.pid,...r,grupo_id:d.gid||GID()})}});if(!rows.length)return toast('No hay alumnos nuevos.');if(await ins('alumnos',rows)){toast(rows.length+' alumno(s) importados');render()}},
  rol:async d=>{const rs=rolesDe(P()),t=v=>Math.max(0,Math.min(10,num(v)));if(await ins('roles',{proyecto_id:view.pid,nombre:d.nombre,bloque:d.bloque||'',tope_dia:t(d.tope_dia),tope_rol:t(d.tope_rol),es_libre:true,orden:rs.length})){render()}},
  manual:async d=>{if(await upd('alumnos',view.aid,{nota_manual:d.nota_manual===''?null:num(d.nota_manual),comentario_manual:d.comentario_manual,notas_privadas:d.notas_privadas})){toast('Guardado');render()}},
  reglas:async d=>{const p=P(),r=reglas(p);const rub={},bon={};COLORES.forEach(c=>{rub[c]=num(d['rub_'+c]);bon[c]=num(d['bon_'+c])});
    const esc2=[...r.escala_just];[3,4,5,6,7].forEach(i=>esc2[i]=num(d['j'+i]));
    const nr={rubrica:rub,bonus:bon,pesos_eval:[num(d.pe0),num(d.pe1),num(d.pe2)],peso_diaria:(()=>{const w1=num(d.pd),w2=num(d.pr);return w1+w2>0?Math.max(0,Math.min(100,w1/(w1+w2)*100)):68.75})(),peso_actuacion:d.pa===''||d.pa===undefined?20:Math.max(0,Math.min(100,num(d.pa))),falta_sj_resta:num(d.sj_resta),falta_sj_cuenta_cero:!!d.sj_cero,escala_just:esc2,mas_just_resta:num(d.mas_j),aviso_amarillo:num(d.av_a),aviso_rojo:num(d.av_r),vico_peso:num(d.v_peso),vico_w:[num(d.vw1)||1,num(d.vw2)||2],vico_tope:num(d.v_tope),vico_tope_activo:!!d.v_tope_on};
    set_verVal(!!d.ver);localStorage.setItem('pe_ver',verVal?'1':'0');
    if(await upd('proyectos',p.id,{reglas:{...(p.reglas||{}),...nr}})){toast('Reglas guardadas');render()}},
  sim:(d,f)=>{const p=P(),r=reglas(p),ev=+d.ev,ids=[...f.querySelectorAll('input[name=rol]:checked')].map(x=>x.value);
    const media=Number(r.rubrica[d.col]),pd=r.peso_diaria/100,pr=1-pd,rl=ids.map(id=>DB.roles.find(q=>q.id===id)||{});
    const D=Math.min(10,rl.reduce((t,x)=>t+media*topesDe(x).dia/10,0)),Rv=d.vr?Math.min(10,rl.reduce((t,x)=>t+Number(r.rubrica[d.vr])*topesDe(x).rol/10,0)):null,base=Math.min(10,rl.reduce((t,x)=>t+topesDe(x).dia,0));
    const pen=num(d.sj)*r.falta_sj_resta+penalJust(num(d.j),r),real=Rv===null?Math.max(0,D-pen):Math.max(0,pd*D-pen)+pr*Rv,clase=Math.min(10,real);
    let act=null;if(d.ac==='falta')act=0;else if(d.ac==='falta_j')act=(d.avj===''||d.avj===undefined)?null:num(d.avj);else if(d.ac)act=Number(r.rubrica[d.ac]);
    const wA=r.peso_actuacion/100,nota=act===null?clase:Math.min(10,(1-wA)*clase+wA*act);
    $('#simres').innerHTML=`<div class="card"><div class="muted">Máximo de sus roles en el día: ${fmt(base)} · nota del día ${fmt(D)} · media diaria ${media} · valoración del rol ${d.vr?r.rubrica[d.vr]:'sin valorar'} · resta por faltas ${fmt(pen)}</div><div class="muted" style="margin-top:6px">Clase: <b>${fmt(clase)}</b>${real>10?' (trabajo real '+fmt(real)+')':''}${act!==null?` · Actuación: <b>${fmt(act)}</b> (${r.peso_actuacion} %)`:''}</div><div class="big">${fmt(nota)}</div><div class="muted">${act!==null?'Nota de la evaluación ya cerrada.':'Sin actuación: la nota es solo de clase.'}</div></div>`},
  derivar:async(d,f)=>{const p=P(),ids=[...f.querySelectorAll('input[name=al]:checked')].map(x=>x.value);const r=await ins('proyectos',{nombre:d.nombre,curso:'1BACH',optativa:'Música, espectáculo y comunicación',estado:'activo',reglas:p.reglas||{},origen_id:p.id});if(!r)return;const np=r[0];
    await ins('roles',rolesDe(p).map(x=>({proyecto_id:np.id,nombre:x.nombre,bloque:x.bloque,tope_dia:x.tope_dia,tope_rol:x.tope_rol,es_libre:x.es_libre,orden:x.orden})));
    const ens=DB.enlaces.filter(x=>x.proyecto_id===p.id);if(ens.length)await ins('enlaces',ens.map(e=>({proyecto_id:np.id,categoria:e.categoria,nombre:e.nombre,url:e.url,importante:e.importante,visible:e.visible,orden:e.orden||0})));
    const pmap={},gmap={};
    const pfs=DB.profesores.filter(x=>x.proyecto_id===p.id);if(pfs.length)await ins('profesores',pfs.map(x=>{const id=uid();pmap[x.id]=id;return {id,proyecto_id:np.id,nombre:x.nombre,tipo:x.tipo,es_jefe:x.es_jefe,activo:true}}));
    const gfs=gruposDe(p);if(gfs.length)await ins('grupos',gfs.map(g=>{const id=uid();gmap[g.id]=id;return {id,proyecto_id:np.id,nombre:g.nombre,profesor_id:pmap[g.profesor_id],orden:g.orden||0}}));
    await ins('alumnos',ids.map(id=>{const a=DB.alumnos.find(q=>q.id===id);return {proyecto_id:np.id,nombre:a.nombre,grupo:'',grupo_id:gmap[a.grupo_id]||null}}));
    set_view({...view,pid:np.id,tab:'conf',conf:'reparto'});toast('Proyecto de Bachillerato creado. Reparte los roles.');render()}
};
