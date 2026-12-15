import { DB } from './calculo.js';
import { P, YO, esc, view, alumnosDe, alumnosVis, hoy } from './datos.js';
import { render, head, subtabs, TI, esBach, grupoVisSel } from './marco.js';
import { fd } from './hoy.js';
import { gruposT } from './diario.js';
import { escenasDe, numerosDe, personajesDe, nomEsc, etq, corto, comoDe, comoTxt, microsOn, microsCfg, nomLargo, extrasDe, nExtras, pctTxt, tipoPj, TIPO_PJ, simple } from './escaleta.js';
import { pesoPj } from './guion.js';
import { objetosDe } from './escenografia.js';
import { microsReales } from './canciones.js';
import { cambiosRapidos } from './ensayo.js';
import { plan, planTxt, EST, chipEns, ctlEns, pasesDe, objetivo, tallerCuenta } from './planifica.js';
import { vStatsClase } from './fichas.js';
import { vDinero } from './produccion.js';
import { panelMusical } from './panel.js';
import { durCard } from './duraciones.js';
/* =====================================================================
   Pantalla «Estadísticas»: Musical · Evaluación · Dinero (el dinero solo lo ve el titular).
   ===================================================================== */
export const subsEst=p=>[['musical','Musical'],['eval','Evaluación']].concat(!YO&&esBach(p)?[['dinero','Dinero']]:[]);
export const statsLink=(v,ancla,txt)=>`<div class="stlink noprint"><button type="button" class="btn sm" data-act="irstats" data-v="${v}"${ancla?` data-a="${ancla}"`:''}>${TI.stats}<span>${txt||'Ver estadísticas'}</span></button></div>`;
const pl=(n,s,p2)=>n+' '+(n===1?s:(p2||s+'s'));
const kpi=(n,l,k)=>`<div class="card kpi" style="--sk:${k||'var(--k)'}"><div class="big">${n}</div><div class="kl">${l}</div></div>`;
const SK={'Lo trabajado y lo que falta':'var(--s-dia)','Pases y ensayo general':'var(--tec)','Quién habla más':'var(--s-mus)','Cómo suena la música':'var(--vocal)','Escenografía y atrezo':'var(--taller)','Micros':'var(--s-al)','Extras':'var(--escena)'};
const sec=(t,h,k)=>`<div class="card st-sec" style="--sk:${k||SK[t]||'var(--k)'}"><h3>${t}</h3>${h}</div>`;
const bar=(l,n,max,c,extra='')=>`<div style="margin:7px 0"><div class="row" style="justify-content:space-between;font-size:13px"><span>${l}</span><b>${n}${extra}</b></div><div class="bar"><i style="width:${max?Math.min(100,n*100/max):0}%;background:${c||'var(--gold)'}"></i></div></div>`;
/* barra apilada del semáforo */
const COLS={pulida:'var(--ok)',repasar:'var(--escena)',medias:'#e0b020',sin:'color-mix(in srgb,var(--mut) 55%,transparent)'};
function semaforo(t,c,T,k){
  if(!c.tot)return '';
  const seg=k=>c[k]?`<i title="${EST[k]}: ${c[k]}" style="width:${c[k]*100/c.tot}%;background:${COLS[k]}"></i>`:'';
  return `<div style="margin:12px 0;--sk:${k||'var(--k)'}"><div class="row" style="justify-content:space-between;font-size:13.5px"><span class="stl">${t}</span><b>${c.pulida} ${T?'terminados':'pulidas'} de ${c.tot}</b></div><div class="stk">${['pulida','repasar','medias','sin'].map(seg).join('')}</div><div class="muted" style="font-size:12px;margin-top:3px">${[c.repasar?c.repasar+' a repasar':'',c.medias?c.medias+(T?' en proceso':' a medias'):'',c.sin?c.sin+(T?' sin empezar':' sin ver'):''].filter(Boolean).join(' · ')||(T?'Todo terminado':'Todo pulido')}</div></div>`;
}
export function planCard(p){
  const R=plan(p);
  const evs=DB.eventos.filter(e=>e.proyecto_id===p.id&&e.fecha).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const sel=!YO?`<label class="noprint" style="display:block;margin-bottom:10px">Planificar hasta<select data-chg="planev"><option value="">La próxima actuación del musical</option><option value="*" ${(p.reglas&&p.reglas.plan_evento)==='*'?'selected':''}>Todo el musical (sin actuación concreta)</option>${evs.map(e=>`<option value="${e.id}" ${(p.reglas&&p.reglas.plan_evento)===e.id?'selected':''}>${esc(e.nombre)} · ${fd(e.fecha)}${e.sede?' · '+esc(e.sede):''}</option>`).join('')}</select></label>`:'';
  const fa=R.falta.filter(e=>e.est!=='pulida'),resumen=!R.ev?`<div style="margin-bottom:10px"><b>Todo el musical</b><div class="muted" style="font-size:13px">${R.escenas.pulida} de ${R.escenas.tot} escenas y ${R.bailes.pulida} de ${R.bailes.tot} bailes pulidos. Sin actuación concreta, el plan cuenta el musical completo.</div></div>`:R.ev?`<div style="margin-bottom:10px"><b>${esc(R.ev.nombre)}</b> · ${R.ev.fecha?fd(R.ev.fecha):'sin fecha'}${R.ev.sede?' · '+esc(R.ev.sede):''}<div class="muted" style="font-size:13px">${R.rep?'Se hacen '+R.vivos.filter(e=>e.kind!=='p').length+' cosas elegidas (escenas y bailes)':'Musical completo'}: ${R.escenas.pulida} de ${R.escenas.tot} escenas y ${R.bailes.pulida} de ${R.bailes.tot} bailes pulidos${R.fin&&R.clases!==null?`; quedan ${R.clases} clase${R.clases===1?'':'s'} hasta esa fecha`:''}.</div>${R.lvl==='r'&&fa.length?`<div class="chip r" style="margin-top:6px;white-space:normal">No llegáis al ritmo actual. Falta por pulir: ${fa.slice(0,6).map(e=>esc(e.nombre)).join(', ')}${fa.length>6?' y '+(fa.length-6)+' más':''}</div>`:''}</div>`:'';
  const aviso=!YO&&R.lvl&&R.lvl!=='ok'?`<div class="chip ${R.lvl==='r'?'r':'y'}" style="margin-bottom:8px;white-space:normal">${R.lvl==='r'?'Vais justos de tiempo':'Cuidado con el tiempo'}</div>`:'';
  const sigue=!YO?R.vivos.filter(e=>e.pend>0).slice(0,Math.max(1,Math.min(4,Math.ceil(R.ritmo)))):[];
  const faltan=['repasar','medias','sin'].map(k=>[k,R.vivos.filter(e=>e.est===k&&e.kind!=='p')]).filter(([,l])=>l.length);
  const pases=pasesDe(p);
  return sec('Lo trabajado y lo que falta',`${sel}${resumen}${aviso}${!YO?`<div style="margin-bottom:10px">${esc(planTxt(R))}</div>`:''}${semaforo('Escenas',R.escenas,false,'var(--escena)')}${semaforo('Bailes y números',R.bailes,false,'var(--baile)')}${semaforo('Pases y ensayo general',R.pases,false,'var(--tec)')}${semaforo('Escenografía de taller',tallerCuenta(p),true,'var(--taller)')}
  ${!YO&&sigue.length?`<div class="sec-l"><span>Lo siguiente por trabajar</span></div><div class="chips">${sigue.map(e=>`<span class="tw ${e.kind==='b'?'b':'e'}">${e.kind==='b'?'♪ ':''}${esc(e.nombre)}</span>`).join('')}</div>`:''}
  ${!YO&&R.viejas.length?`<div class="chip y" style="margin-top:10px;white-space:normal">${pl(R.viejas.length,'pulida')} sin repasar desde hace 3 semanas: ¿conviene repasar? (${R.viejas.slice(0,4).map(e=>esc(e.nombre)).join(', ')}${R.viejas.length>4?'…':''})</div>`:''}
  ${faltan.length?`<details style="margin-top:10px"><summary>Qué falta, escena por escena</summary>${faltan.map(([k,l])=>`<div class="sec-l"><span>${EST[k]}</span><small>${l.length}</small></div><div class="chips">${l.map(e=>`<span class="tw ${e.kind==='b'?'b':'e'}" style="--k:${COLS[k]}">${e.kind==='b'?'♪ ':''}${esc(e.nombre)}</span>`).join('')}</div>`).join('')}</details>`:''}`);
}
/* Cuánto cuesta pulir y repasar (va en Estadísticas) */
function pulidoCard(p){
  const R=plan(p),hechas=DB.eventos.filter(e=>e.proyecto_id===p.id&&e.fecha&&e.fecha<hoy()).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  return sec('Cuánto cuesta pulir',`${R.mediaPulir!==null||R.repasos?`<div style="font-size:14px">${R.mediaPulir!==null?'Sesiones medias hasta pulir: <b>'+R.mediaPulir.toFixed(1).replace('.',',')+'</b> ('+R.nMedia+' pulidas)':''}${R.mediaPulir!==null&&R.repasos?' · ':''}${R.repasos?'Repasos hechos: <b>'+R.repasos+'</b>':''}</div>`:'<div class="muted">Todavía no hay datos: aparecerán cuando marques cosas como pulidas.</div>'}
  ${hechas.length?`<div class="muted" style="font-size:13px;margin-top:8px">Actuaciones ya hechas: ${hechas.map(e=>esc(e.nombre)+' ('+fd(e.fecha).slice(0,5)+')').join(' · ')}</div>`:''}
  ${R.todos.filter(e=>e.kind!=='p').length?`<details style="margin-top:10px"><summary>Cada escena y baile: días trabajados, repasos y sesiones previstas</summary>${R.todos.filter(e=>e.kind!=='p').map(e=>`<div class="card" style="margin:8px 0"><div class="erow"><div class="enom"><b>${e.kind==='b'?'♪ ':''}${esc(e.nombre)}</b><small>${e.done} día${e.done===1?'':'s'} trabajado${e.done===1?'':'s'}${e.pulidaF?' · pulida el '+fd(e.pulidaF)+' tras '+e.hastaPulir+' sesion'+(e.hastaPulir===1?'':'es')+' · '+(e.repasos?e.repasos+' repaso'+(e.repasos===1?'':'s'):'sin repasos'):' · previstas '+e.prev}</small></div>${chipEns(e.est)}</div>${YO?'':ctlEns(p,e.t,e.x)}</div>`).join('')}</details>`:''}`,'var(--s-est)');
}
function pasesCard(p,pases){
  if(YO&&!pases.length)return '';
  if(!pases.length)return sec('Pases y ensayo general',`<div class="muted" style="margin-bottom:10px">Cuando queda poco, conviene hacer el primer acto entero, el segundo entero y un ensayo general para ver los cambios de escena y cuánto dura. Apúntalos aquí y marca en el diario cuándo los hacéis.</div><button class="btn gold" data-act="pasescrea">Añadir pase del acto I, del acto II y ensayo general</button>`);
  const min=pases.filter(x=>x.acto&&x.minutos).reduce((t,x)=>t+x.minutos,0);
  return sec('Pases y ensayo general',`${pases.map(x=>YO?`<div class="erow"><div class="enom"><b>${esc(x.nombre)}</b><small>${x.minutos?x.minutos+' min':'sin cronometrar'}${x.notas?' · '+esc(x.notas):''}</small></div>${chipEns(plan(p).els.find(e=>e.k==='p:'+x.id).est)}</div>`:`<div class="card" style="margin:0 0 8px"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><input class="itx" value="${esc(x.nombre)}" data-chg="pasef" data-id="${x.id}" data-f="nombre" aria-label="Nombre"><label class="mut">Minutos <input class="mic" type="number" min="0" value="${x.minutos??''}" data-chg="pasef" data-id="${x.id}" data-f="minutos" aria-label="Minutos"></label><button type="button" class="ib" data-act="pasedel" data-id="${x.id}" aria-label="Quitar" title="Quitar">×</button></div>${ctlEns(p,'pases',x)}<input class="itx" style="margin-top:6px" value="${esc(x.notas||'')}" data-chg="pasef" data-id="${x.id}" data-f="notas" placeholder="Cambios de escena que fallan, cosas que mejorar…" aria-label="Notas"></div>`).join('')}
  ${min?`<div class="muted">Duración aproximada del musical según los pases: <b>${min} min</b> (sin descanso).</div>`:''}`);
}
function tareasCard(p){
  const T=DB.tareas.filter(t=>t.proyecto_id===p.id);if(!T.length)return '';
  const cnt=new Map(),dias=DB.diario.filter(d=>d.proyecto_id===p.id&&d.fecha<=hoy());
  dias.forEach(d=>(d.items||[]).forEach(k=>{if(k[0]==='t')cnt.set(k.slice(2),(cnt.get(k.slice(2))||0)+1)}));
  const gs=gruposT(p),mx=Math.max(1,...T.map(t=>cnt.get(t.id)||0));
  const html=gs.map((g,i)=>{const l=T.filter(t=>(t.grupo||'')===g).map(t=>({t,n:cnt.get(t.id)||0})).sort((a,b)=>b.n-a.n),tot=l.reduce((a,x)=>a+x.n,0);return `<div class="sec-l"><span>${g?esc(g):'Tareas de clase'}</span><small>${pl(tot,'vez','veces')}</small></div>`+l.map(x=>bar(esc(x.t.nombre),x.n,mx,`color-mix(in srgb,var(--tk${i%6}) 70%,var(--card))`,x.n===1?' día':' días')).join('')}).join('');
  return sec('Tareas de clase',`<div class="muted" style="margin-bottom:6px;font-size:12.5px">Cuántos días se ha trabajado cada tarea según el diario.</div>${html}`,'var(--tk0)');
}
function musical(p){
  const ss=escenasDe(p).filter(e=>e.tipo!=='descanso'),L=numerosDe(p),pjs=personajesDe(p),al=alumnosDe(p);
  const cn=k=>L.filter(x=>comoDe(x)===k).length,cr=cambiosRapidos(p).length;
  const ex=ss.reduce((t,e)=>t+nExtras(e),0),exAl=new Set(DB.elenco.filter(x=>x.proyecto_id===p.id&&x.tipo==='extra'&&x.alumno_id).map(x=>x.alumno_id)).size;
  const top=pjs.map(x=>({x,w:pesoPj(p,x.nombre)})).filter(o=>o.w!==null).slice(0,10),mx=Math.max(1,...top.map(o=>o.w));
  const obj=objetosDe(p).filter(o=>DB.items.some(i=>i.objeto_id===o.id)),tengo=obj.filter(o=>o.tengo).length;
  const kp=`<div class="grid3" style="margin-bottom:12px">${kpi(ss.length,ss.length>ss.filter(e=>e.cuenta!==false).length?'escenas ('+ss.filter(e=>e.cuenta!==false).length+' numeradas)':'escenas','var(--escena)')}${kpi(L.length,'canciones y números','var(--vocal)')}${kpi(pjs.length,'personajes','var(--s-mus)')}${kpi(al.length,'alumnos','var(--s-al)')}${kpi(ex||'—','extras','var(--tec)')}${kpi(cr||'—','cambios rápidos','var(--s-dia)')}</div>`;
  const reparto=top.length?sec('Quién habla más',top.map(o=>{const t=tipoPj(p,o.x),c=t==='prota'?'var(--s-mus)':t==='secundario'?'var(--s-dia)':'var(--tec)';return `<div style="margin:12px 0"><div class="row" style="justify-content:space-between;font-size:14px;align-items:center;margin-bottom:7px"><span><b>${esc(o.x.nombre)}</b>${(()=>{const a=o.x.alumno_id&&DB.alumnos.find(q=>q.id===o.x.alumno_id);return a?` <span class="muted">(${esc(nomLargo(a))})</span>`:''})()} <span class="chip pj-${t}" style="font-size:11px">${TIPO_PJ[t]||''}</span></span><b style="color:${c}">${pctTxt(o.w)}</b></div><div class="bar"><i style="width:${Math.max(2,Math.min(100,o.w*100/mx))}%;background:color-mix(in srgb,${c} 60%,var(--card))"></i></div></div>`}).join('')+`<div class="muted" style="font-size:12px;margin-top:6px">La barra completa es el personaje que más habla; los demás, en proporción. El porcentaje es de las palabras del guion.</div>`):'';
  const musica=L.length?sec('Cómo suena la música',[['playback','Playback'],['karaoke','Karaoke'],['coro_karaoke','Coro con karaoke'],['coro_orquesta','Coro con orquesta'],['orquesta','Orquesta'],['acapella','A cappella']].filter(([k])=>cn(k)).map(([k,l],i)=>bar(l,cn(k),L.length,['var(--baile)','var(--vocal)','var(--s-al)','var(--escena)','var(--tec)','var(--s-est)'][i%6])).join('')+`<div class="muted" style="font-size:12px;margin-top:6px">${L.filter(x=>x.tipo==='baile').length} de baile y ${L.filter(x=>x.tipo==='vocal').length} vocales.</div>`):'';
  const prod=obj.length?sec('Escenografía y atrezo',bar('Objetos conseguidos',tengo,obj.length,'var(--taller)',' de '+obj.length)+`<div class="muted" style="font-size:12px">${pl(obj.filter(o=>o.tipo==='atrezo').length,'objeto')} de atrezo y ${pl(obj.filter(o=>o.tipo!=='atrezo').length,'elemento')} de escenografía.</div>`):'';
  let mic='';if(microsOn(p)&&!simple(p)){try{const R=microsReales(p),cfg=microsCfg(p);mic=sec('Micros',`<div>Como mucho ${R.max} diademas a la vez, de ${cfg.dia} disponibles · ${pl(R.relevos.length,'relevo')} de micro</div>`)}catch{}}
  const extras=ex?sec('Extras',`${pl(ex,'extra')} en total en ${pl(ss.filter(e=>nExtras(e)).length,'escena')} · ${pl(exAl,'alumno')} con nombre.`):'';
  return panelMusical(p,{estado:durCard(p)+kp+musica+prod+mic+extras,como:pulidoCard(p)+tareasCard(p)+pasesCard(p,pasesDe(p)),quien:reparto});
}
export const vEstadCuerpo=p=>musical(p);
export function vEstad(p){
  const subs=subsEst(p),sub=subs.some(([k])=>k===view.sub)?view.sub:'musical';
  const cuerpo=sub==='eval'?grupoVisSel(p)+vStatsClase(p):sub==='dinero'?vDinero(p):musical(p);
  return head(p,'',subtabs(subs,sub,'sub'))+cuerpo;
}
export const A_EST={irstats:el=>{view.tab='stats';view.sub=el.dataset.v||'musical';render();const a=el.dataset.a&&document.getElementById(el.dataset.a);if(a)a.scrollIntoView({block:'start'});else window.scrollTo(0,0)}};
