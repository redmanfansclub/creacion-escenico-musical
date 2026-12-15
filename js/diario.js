import { DB } from './calculo.js';
import { P, TBL, YO, del, esc, fail, hoy, ins, sb, toast, uid, upd, view } from './datos.js';
import { render, subtabs } from './marco.js';
import { escenasDe, numerosDe, etq, nomEsc } from './escaleta.js';
import { DOWL, evDeSeguro, fd } from './hoy.js';
import { estTaller, sesionesHechas } from './planifica.js';
import { clsEst, clsK, estMapa, marcaEsc } from './estado.js';
import { presDe, nombrePres, evVivo, PRES_MUS } from './presentaciones.js';
import { mapaHtml, celE, celB, celR } from './mapa.js';
/* =====================================================================
   Diario de clase: qué escenas y bailes se han trabajado cada día.
   Sirve de recordatorio y de histórico; se puede rellenar de días pasados.
   Claves: «e:<id de escena>» y «b:<id de escena>» (el baile de esa escena).
   ===================================================================== */
const ordenE=(a,b)=>(a.acto||1)-(b.acto||1)||(a.orden||0)-(b.orden||0);
export function trabajables(p){
  const ss=escenasDe(p).sort(ordenE),L=numerosDe(p),tx=x=>x.n+' · '+(x.titulo||'Canción')+(x.version?' ('+x.version+')':'');
  const out=[];
  ss.forEach(e=>{
    out.push({k:'e:'+e.id,t:'e',acto:e.acto||1,txt:nomEsc(e)});
    L.filter(x=>x.escena_id===e.id).forEach(x=>out.push({k:'b:'+x.id,t:'b',acto:e.acto||1,txt:tx(x),esc:etq(e)}))
  });
  const ult=Math.max(1,...ss.map(e=>e.acto||1));
  DB.objetos.filter(o=>o.proyecto_id===p.id&&o.taller).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),'es')).forEach(o=>out.push({k:'o:'+o.id,t:'o',acto:0,txt:o.nombre}));
  presDe(p).sort((a,b)=>(a.orden||0)-(b.orden||0)).forEach(x=>{const ev=x.evento_id&&DB.eventos.find(q=>q.id===x.evento_id);out.push({k:'r:'+x.id,t:'r',acto:x.evento_id?'E':PRES_MUS[x.clave][1],txt:nombrePres(x),ev:!!x.evento_id,vivo:!x.evento_id||evVivo(ev)})});
  DB.pases.filter(q=>q.proyecto_id===p.id).sort((a,b)=>(a.orden||0)-(b.orden||0)).forEach(q=>out.push({k:'p:'+q.id,t:'p',acto:q.acto||ult,txt:q.nombre||'Pase'}));
  DB.tareas.filter(t=>t.proyecto_id===p.id).sort(ordenT).forEach(t=>out.push({k:'t:'+t.id,t:'t',acto:'T',txt:t.nombre,grupo:t.grupo||'',tid:t.id,gi:grupoIdx(p,t.grupo||'')}));
  return out;
}
const ordenT=(a,b)=>(a.orden||0)-(b.orden||0)||String(a.nombre).localeCompare(String(b.nombre),'es');
export const gruposT=p=>[...new Set(DB.tareas.filter(t=>t.proyecto_id===p.id).sort(ordenT).map(t=>t.grupo||''))];
const grupoIdx=(p,g)=>Math.max(0,gruposT(p).indexOf(g))%6;
export const puedeT=t=>!YO||t.prof_id===YO.id;
/* Resumen de lo trabajado en una evaluación (para el Resumen de Evaluación; solo lectura) */
export function vTrabajado(p,e){
  const evD=f=>{const s=DB.sesiones.find(x=>x.proyecto_id===p.id&&x.fecha===f);return s?Number(s.evaluacion):evDeSeguro(p,f)};
  const dias=DB.diario.filter(d=>d.proyecto_id===p.id&&(d.items||[]).length&&evD(d.fecha)===e).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const sin=DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.sin_clase&&Number(s.evaluacion)===e).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const noev=DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.no_eval&&Number(s.evaluacion)===e);
  if(!dias.length&&!sin.length)return '';
  return `<details class="card noprint" style="margin-top:14px"><summary style="cursor:pointer;font-weight:600;color:var(--gold)">Lo trabajado en clase en la ${e}ª evaluación (${dias.length} ${dias.length===1?'día':'días'})</summary><div style="margin-top:10px">${dias.map(d=>{const ch=chipsDe(p,d);return `<div class="erow"><div class="enom"><b>${esc(fechaTxt(d.fecha))}</b>${noev.some(s=>s.fecha===d.fecha)?' <span class="chip y">no evaluable</span>':''}</div><div class="tw-l">${ch.map(chip).join('')}</div></div>`}).join('')||'<div class="muted">Todavía no hay días apuntados en el diario.</div>'}${sin.length?`<div class="muted" style="margin-top:10px">Sin clase: ${sin.map(s=>fechaTxt(s.fecha)+' ('+esc(s.motivo||'sin clase')+')').join(' · ')}</div>`:''}</div></details>`;
}
export const diaDe=(p,f)=>DB.diario.find(d=>d.proyecto_id===p.id&&d.fecha===f);
const chipsDe=(p,d)=>{const m=new Map(trabajables(p).map(x=>[x.k,x]));return (d&&d.items||[]).map(k=>m.get(k)).filter(Boolean)};
/* Notas del día: la del profesor jefe (pe_diario.nota) y la de cada profesor (pe_diario_notas, con su nombre) */
const nomProf=id=>(DB.profesores.find(x=>x.id===id)||{}).nombre||'Profesor';
const nomJefe=()=>String((DB.profesores.find(x=>x.es_jefe)||{}).nombre||'Manuel').split(/\s+/)[0];
export const miNota=(p,f)=>YO?DB.diarioNotas.find(n=>n.proyecto_id===p.id&&n.fecha===f&&n.prof_id===YO.id):null;
export function notasDia(p,f){
  const d=diaDe(p,f),out=[];
  if(d&&d.nota)out.push({q:YO?nomJefe():'Tú',t:d.nota});
  DB.diarioNotas.filter(n=>n.proyecto_id===p.id&&n.fecha===f&&n.texto&&!(YO&&n.prof_id===YO.id)).sort((a,b)=>nomProf(a.prof_id).localeCompare(nomProf(b.prof_id),'es')).forEach(n=>out.push({q:nomProf(n.prof_id),t:n.texto}));
  return out;
}
const notasHtml=(p,f,sinJefe)=>{const L=notasDia(p,f).filter(x=>!(sinJefe&&x.q==='Tú'));return L.length?`<div class="trab-nc">${L.map(x=>`<div class="nc"><small>${esc(x.q)}</small><div>${esc(x.t)}</div></div>`).join('')}</div>`:''};
const fechaTxt=f=>DOWL[new Date(f+'T12:00:00').getDay()]+' '+fd(f);
const pre=x=>x.t==='b'?'♪ ':x.t==='o'?'🔨 ':x.t==='r'?'🎤 ':'';
const chip=x=>`<span class="qc ${x.t}">${pre(x)}${esc(x.txt)}</span>`;
/* ---------- panel para marcar lo trabajado en una fecha ---------- */
function bloqueTareas(p,f,L,on){
  const T=L.filter(x=>x.t==='t'),gs=[...new Set(T.map(x=>x.grupo))],ed=view.tareaEd,tEd=ed&&ed!=='new'?DB.tareas.find(t=>t.id===ed):null;
  const chipT=x=>{const t=DB.tareas.find(q=>q.id===x.tid);return `<span class="tw-w"><button type="button" class="tw t tk${x.gi} ${on.has(x.k)?'on':''}" data-act="trabajotog" data-f="${f}" data-k="${x.k}" aria-pressed="${on.has(x.k)}">${esc(x.txt)}</button>${t&&puedeT(t)?`<button type="button" class="tw-ed" data-act="tareaed" data-id="${x.tid}" aria-label="Editar la tarea ${esc(x.txt)}" title="Editar o borrar">✎</button>`:''}</span>`};
  const form=ed?`<form data-form="tareasave" class="tarea-f"><input type="hidden" name="id" value="${tEd?tEd.id:''}"><input type="hidden" name="f" value="${f}"><input name="nombre" required maxlength="60" placeholder="Qué habéis hecho (leer el guion, grabar voces…)" value="${esc(tEd?tEd.nombre:'')}" aria-label="Nombre de la tarea"><input name="grupo" list="tgrupos" maxlength="30" placeholder="Grupo (Guion, Acto I, Voces…)" value="${esc(tEd?tEd.grupo:(view.tareaGrupo||''))}" aria-label="Grupo de la tarea"><datalist id="tgrupos">${[...new Set(['Guion','Acto I','Acto II','Voces','Casting','Otras',...gs.filter(Boolean)])].map(g=>`<option value="${esc(g)}">`).join('')}</datalist><span class="row" style="gap:6px"><button class="btn sm gold" type="submit">${tEd?'Guardar':'Crear y marcar hoy'}</button><button type="button" class="btn sm" data-act="tareaed" data-id="">Cancelar</button>${tEd?'<button type="button" class="btn sm bad" data-act="tareadel" data-id="'+tEd.id+'">Borrar</button>':''}</span></form>`:'';
  return `<div class="tw-ac tw-tareas">${gs.length?gs.map(g=>`<small>${g?'Tareas · '+esc(g):'Tareas de clase'}</small><div class="tw-l">${T.filter(x=>x.grupo===g).map(chipT).join('')}</div>`).join(''):'<small>Tareas de clase</small><div class="muted" style="font-size:12.5px">Crea aquí lo que hacéis en clase además de las escenas (leer el guion, grabar voces, casting…).</div>'}<div class="tw-l" style="margin-top:6px">${ed?'':'<button type="button" class="tw add" data-act="tareaed" data-id="new">+ tarea</button>'}</div>${form}</div>`;
}
function panel(p,f,sinNota,soloT){
  const L=trabajables(p),d=diaDe(p,f),on=new Set(d&&d.items||[]),E=L.filter(x=>x.t!=='t');
  const sin=!E.length?`<div class="muted">Todavía no hay escenas. Créalas en <a href="#" class="lnk" data-act="ir" data-tab="mus" data-sub="esc">Musical → Escaleta</a> o, si ya pegaste el guion, con el botón «Crear las escenas en la escaleta» de <a href="#" class="lnk" data-act="ir" data-tab="mus" data-sub="guion">Musical → Guion</a>.</div>`:'';
  const EM=estMapa(p),tg=(k,cls)=>`type="button" data-act="trabajotog" data-f="${f}" data-k="${k}" aria-pressed="${on.has(k)}"`,cl=k=>(on.has(k)?'sel ':'')+clsK(EM,k);
  const X=E.filter(x=>x.t==='o'||x.t==='p'||(x.t==='r'&&x.ev&&x.vivo));
  const mapa=mapaHtml(p,e=>celE(e,cl('e:'+e.id),tg('e:'+e.id),'button'),b=>celB(b,cl('b:'+b.id),tg('b:'+b.id),'button'),null,x=>celR(x,cl('r:'+x.id),tg('r:'+x.id),'button'));
  const extra=X.length?`<div class="mg-extra"><h4>Escenografía de taller, pases y presentaciones de actuaciones</h4><div class="tw-l">${X.map(x=>`<button ${tg(x.k)} class="mg-c ${on.has(x.k)?'sel':''}">${pre(x)}${esc(x.txt)}</button>`).join('')}</div></div>`:'';
  const esc_=soloT?'':sin+mapa+extra;
  return esc_+bloqueTareas(p,f,L,on)+`${YO||sinNota?'':`<label style="display:block;margin-top:10px">Nota del día<textarea rows="2" data-chg="trabajonota" data-f="${f}" placeholder="Qué tal fue, qué queda pendiente…">${esc(d&&d.nota||'')}</textarea></label>`}`;
}
/* ---------- tarjeta en «Día a día» ---------- */
export function vTrabajo(p,f){
  if(!p||!f)return '';
  const apoyo=!!YO&&YO.tipo!=='musica',d=diaDe(p,f),ch=chipsDe(p,d),abierto=view.trabajo===f;
  const izq=abierto?panel(p,f,true,apoyo):ch.length?`<div class="tw-l">${ch.map(chip).join('')}</div>`:`<div class="muted">${apoyo?'Todavía no se ha apuntado lo trabajado este día.':'Escenas, bailes y tareas que has trabajado en esta clase.'}</div>`;
  const mi=miNota(p,f),nota=YO
    ?`<div class="trab-n"><small>Mi nota del día</small><textarea rows="3" data-chg="trabajonotacia" data-f="${f}" placeholder="Cómo ha ido la clase, qué has visto…">${esc(mi&&mi.texto||'')}</textarea>${notasHtml(p,f)}</div>`
    :`<div class="trab-n"><small>Nota del día</small><textarea rows="3" data-chg="trabajonota" data-f="${f}" placeholder="Qué tal fue, qué queda pendiente…">${esc(d&&d.nota||'')}</textarea>${notasHtml(p,f,true)}</div>`;
  return `<div class="card trab noprint"><div class="trab-h"><b>Trabajado hoy</b><button type="button" class="btn sm ${ch.length?'':'gold'}" data-act="trabajoabre" data-f="${f}">${abierto?'Listo':ch.length?'Cambiar':'Apuntar'}</button></div><div class="trab-g ${nota?'dos':''}"><div class="trab-l">${izq}</div>${nota}</div></div>`;
}
/* ---------- pantalla «Diario» ---------- */
export function vDiario(p){
  const L=trabajables(p),dias=DB.diario.filter(d=>d.proyecto_id===p.id).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const cuenta=new Map();dias.forEach(d=>(d.items||[]).forEach(k=>{const c=cuenta.get(k)||{n:0,ult:''};c.n++;if(d.fecha>c.ult)c.ult=d.fecha;cuenta.set(k,c)}));
  const Lc=L.filter(x=>!(x.t==='r'&&x.ev&&!x.vivo)),sin=Lc.filter(x=>!cuenta.has(x.k));
  const ro=!!YO&&YO.tipo!=='musica';
  const add=ro?'':`<form data-form="diaadd" class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px"><label style="flex:1;min-width:150px">Apuntar un día<input type="date" name="fecha" value="${hoy()}" required></label><button class="btn gold" type="submit">Abrir ese día</button></form>`;
  const EM=estMapa(p),H=sesionesHechas(p),cnt=k=>{const c=cuenta.get(k);return c?`<small>${c.n}×</small>`:''},tit=k=>{const c=cuenta.get(k);return c?c.n+' vez/veces · última: '+fd(c.ult):'sin trabajar todavía'};
  const cobE=e=>celE(e,(clsK(EM,'e:'+e.id)+' '+marcaEsc(p,e,EM)).trim(),`title="${tit('e:'+e.id)}"`,'span',cnt('e:'+e.id)),cobB=b=>celB(b,clsK(EM,'b:'+b.id),`title="${tit('b:'+b.id)}"`,'span',cnt('b:'+b.id));
  const cobR=x=>celR(x,clsK(EM,'r:'+x.id),`title="${tit('r:'+x.id)}"`,'span',cnt('r:'+x.id)),otros=L.filter(x=>x.t==='o'||x.t==='p'||(x.t==='r'&&x.ev&&x.vivo)),tareas=L.filter(x=>x.t==='t');
  const cOtro=x=>{const o=x.t==='o'?DB.objetos.find(q=>q.id===x.k.slice(2)):null,st=x.t==='o'&&o?estTaller(o,H).est:EM.get(x.k);return `<span class="mg-c ${clsEst(st)}" title="${tit(x.k)}">${pre(x)}<span class="mg-txt">${esc(x.txt)}</span>${cnt(x.k)}</span>`};
  const extraBox=otros.length||tareas.length?`<div class="mg-extra">${otros.length?`<h4>Escenografía de taller, pases y presentaciones de actuaciones</h4><div class="tw-l">${otros.map(cOtro).join('')}</div>`:''}${tareas.length?`<h4>Tareas de clase</h4><div class="tw-l">${tareas.map(x=>`<span class="mg-c" title="${tit(x.k)}"><span class="mg-txt">${esc(x.txt)}</span>${cnt(x.k)}</span>`).join('')}</div>`:''}</div>`:'';
  const leyenda='<div class="mg-leyenda"><span><i></i>Sin trabajar</span><span><i class="v1"></i>Vista</span><span><i class="med"></i>A medias</span><span><i class="ok"></i>Pulida</span><span><i class="ok2"></i>Repasada</span></div>';
  const cob=Lc.length?`<div class="sec-l"><span>Lo que has trabajado</span><small>${Lc.length-sin.length} de ${Lc.length}</small></div>${leyenda}${mapaHtml(p,cobE,cobB,null,cobR)}${extraBox}`:'';
  const fila=d=>{const ch=chipsDe(p,d),ab=view.trabajo===d.fecha;return `<div class="card trab"><div class="trab-h"><b>${esc(fechaTxt(d.fecha))}</b><span class="row" style="gap:6px">${ro?'':`<button type="button" class="btn" data-act="trabajoabre" data-f="${d.fecha}">${ab?'Listo':'Editar'}</button>`}${ab&&!ro?`<button type="button" class="btn bad" data-act="trabajodel" data-f="${d.fecha}">Borrar</button>`:''}</span></div>${ab&&!ro?`<div style="margin-top:10px">${panel(p,d.fecha)}</div>`:`${ch.length?`<div class="tw-l" style="margin-top:8px">${ch.map(chip).join('')}</div>`:'<div class="muted" style="margin-top:6px">Sin escenas marcadas.</div>'}${notasHtml(p,d.fecha)}`}</div>`};
  const sinClase=DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.sin_clase).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const sc=sinClase.length?`<div class="sec-l"><span>Días sin clase</span><small>${sinClase.length}</small></div><div class="card">${sinClase.map(s=>`<div class="erow"><div class="enom"><b>${esc(fechaTxt(s.fecha))}</b><small>${esc(s.motivo||'Sin clase')}</small></div></div>`).join('')}</div>`:'';
  const abiertoNuevo=!ro&&view.trabajo&&!dias.some(d=>d.fecha===view.trabajo)?`<div class="card trab"><div class="trab-h"><b>${esc(fechaTxt(view.trabajo))}</b><button type="button" class="btn" data-act="trabajoabre" data-f="${view.trabajo}">Listo</button></div><div style="margin-top:10px">${panel(p,view.trabajo)}</div></div>`:'';
  return `<div class="muted" style="margin-bottom:12px">${ro?'Diario de clase (solo lectura): qué escenas, bailes y trabajos de escenografía se han trabajado cada día.':'Tu diario de clase: qué escenas, bailes y trabajos de escenografía has trabajado cada día. Sirve para saber qué falta por ensayar y qué se trabajó en cada momento.'}</div>${add}${cob}<div class="sec-l"><span>Días apuntados</span><small>${dias.length}</small></div>${abiertoNuevo}${dias.map(fila).join('')||(abiertoNuevo?'':'<div class="vacia" style="padding:18px;text-align:center">Todavía no se ha apuntado ningún día.</div>')}${sc}`;
}
/* Se anota al instante en pantalla y se guarda en segundo plano (en orden por día), así lo escrito se ve enseguida */
const cola=new Map();
const enc=(id,fn)=>{const q=(cola.get(id)||Promise.resolve()).then(fn).catch(e=>fail(e));cola.set(id,q);return q};
function guardaDia(p,f,patch){
  const d=diaDe(p,f);
  if(d){Object.assign(d,patch);const id=d.id;return enc(id,async()=>{const {error}=await sb.from(TBL.diario).update(patch).eq('id',id);if(error)fail(error)})}
  const n={id:uid(),proyecto_id:p.id,fecha:f,items:[],nota:'',...patch};DB.diario.push(n);
  return enc(n.id,async()=>{const {error}=await sb.from(TBL.diario).insert([n]);if(error){fail(error);DB.diario=DB.diario.filter(x=>x.id!==n.id)}});
}
const itemsDe=(p,f)=>new Set((diaDe(p,f)||{}).items||[]);
export const A_DIA={
  trabajoabre:el=>{const f=el.dataset.f;view.trabajo=view.trabajo===f?null:f;view.tareaEd=null;render()},
  trabajotog:el=>{const p=P(),f=el.dataset.f,k=el.dataset.k,s=itemsDe(p,f);s.has(k)?s.delete(k):s.add(k);guardaDia(p,f,{items:[...s]});render()},
  tareaed:el=>{view.tareaEd=el.dataset.id||null;render()},
  tareadel:async el=>{const t=DB.tareas.find(x=>x.id===el.dataset.id);if(!t||!puedeT(t))return;if(!confirm('¿Borrar la tarea «'+t.nombre+'»? Dejará de salir en los días en que la marcaste.'))return;view.tareaEd=null;if(await del('tareas',t.id))render()},
  trabajodel:async el=>{const p=P(),d=diaDe(p,el.dataset.f);if(!d)return;if(!confirm('¿Borrar lo apuntado de ese día?'))return;view.trabajo=null;if(await del('diario',d.id))render()},
  tam:()=>{const n=tamAct()==='p'?'m':'p';localStorage.setItem('cem_tam',n);aplicaTam();toast(n==='p'?'Letra pequeña: se ve más en pantalla':'Letra normal')}
};
export const C_DIA={
  trabajonota:el=>{guardaDia(P(),el.dataset.f,{nota:el.value.trim()})},
  trabajonotacia:async el=>{
    const p=P(),f=el.dataset.f,texto=el.value.trim(),m=miNota(p,f);
    if(m){await upd('diarioNotas',m.id,{texto});return}
    if(!texto)return;
    if(!diaDe(p,f))guardaDia(p,f,{});   // el día queda apuntado en el diario para que salga en la lista
    await ins('diarioNotas',{proyecto_id:p.id,fecha:f,prof_id:YO.id,texto});
    render();
  }
};
export const F_DIA={
  diaadd:async d=>{if(!d.fecha)return;view.trabajo=d.fecha;render()},
  tareasave:async d=>{const p=P(),nombre=(d.nombre||'').trim(),grupo=(d.grupo||'').trim();if(!nombre)return;
    if(d.id){const t=DB.tareas.find(x=>x.id===d.id);if(!t||!puedeT(t))return;if(await upd('tareas',t.id,{nombre,grupo})){view.tareaEd=null;render()}return}
    const r=await ins('tareas',{proyecto_id:p.id,nombre,grupo,orden:Math.floor(Date.now()/1000),...(YO?{prof_id:YO.id}:{})});if(!r)return;
    const s=itemsDe(p,d.f);s.add('t:'+r[0].id);guardaDia(p,d.f,{items:[...s]});view.tareaEd=null;view.tareaGrupo=grupo;render()}
};
/* ---------- tamaño de la letra (pequeña, normal, grande) ---------- */
export const tamInicial=()=>window.innerWidth<=560?'p':'m';
const tamAct=()=>{const t=localStorage.getItem('cem_tam')||tamInicial();return t==='p'?'p':'m'};   // la letra grande ya no existe
export function aplicaTam(){const h=document.documentElement;h.classList.remove('tam-p','tam-m','tam-g');h.classList.add('tam-'+tamAct())}
aplicaTam();
export {subtabs};
