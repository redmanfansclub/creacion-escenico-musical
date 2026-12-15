import { DB } from './calculo.js';
import { P, YO, esc, hoy, ins, upd, del, toast, view } from './datos.js';
import { render } from './marco.js';
import { agenda, estadoDe, fd } from './hoy.js';
import { escenasDe, numerosDe, simple, nomEsc } from './escaleta.js';
import { presDe, nombrePres, PRES_SES, aseguraPres } from './presentaciones.js';
/* =====================================================================
   Semáforo de cada escena, baile y pase, y planificador del tiempo.
   · Sin ver / A medias salen solos del diario de clase (cuántas sesiones se han trabajado).
   · Pulida, A repasar y No se hace los marca el profesor.
   · El planificador compara las sesiones que faltan con las clases que quedan hasta la actuación,
     al ritmo real de trabajo (cosas trabajadas por clase según el diario).
   ===================================================================== */
export const EST={sin:'Sin ver',medias:'A medias',pulida:'Pulida',repasar:'A repasar',no:'No se hace'};
export const pasesDe=p=>DB.pases.filter(x=>x.proyecto_id===p.id).sort((a,b)=>(a.orden||0)-(b.orden||0));
export function elementos(p){
  cfgSes(p);const out=[];
  escenasDe(p).filter(e=>e.tipo!=='descanso').forEach(e=>out.push({k:'e:'+e.id,kind:'e',t:'escenas',x:e,nombre:nomEsc(e)}));
  numerosDe(p).forEach(n=>out.push({k:'b:'+n.id,kind:'b',t:'numeros',x:n,nombre:n.n+' · '+(n.titulo||'Canción')}));
  pasesDe(p).forEach(q=>out.push({k:'p:'+q.id,kind:'p',t:'pases',x:q,nombre:q.nombre||'Pase'}));
  presDe(p).forEach(x=>out.push({k:'r:'+x.id,kind:'r',t:'presentaciones',x,nombre:nombrePres(x)}));
  return out;
}
export function sesionesHechas(p){
  const m=new Map(),h=hoy();
  DB.diario.filter(d=>d.proyecto_id===p.id&&d.fecha<=h).forEach(d=>(d.items||[]).forEach(k=>m.set(k,(m.get(k)||0)+1)));
  return m;
}
/* Los días (ordenados) en que se ha trabajado cada cosa, según el diario */
export function fechasTrabajo(p){
  const m=new Map(),h=hoy();
  DB.diario.filter(d=>d.proyecto_id===p.id&&d.fecha<=h).sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach(d=>(d.items||[]).forEach(k=>{if(!m.has(k))m.set(k,[]);m.get(k).push(d.fecha)}));
  return m;
}
export const SES_DEF=5,MED_DEF=3;                         // por defecto: se pregunta «¿pulido?» a las 5 sesiones y se tiñe de «a medias» desde la 3.ª (se cambian en Configuración → Reglas)
let CFG={pulir:SES_DEF,medias:MED_DEF};
export const cfgSes=p=>{const r=(p&&p.reglas)||{};CFG={pulir:Math.max(1,Math.round(+r.ses_pulir)||SES_DEF),medias:Math.max(1,Math.round(+r.ses_medias)||MED_DEF)};return CFG};
const PREV={get e(){return CFG.pulir},get b(){return CFG.pulir},p:1,r:PRES_SES};
/** Desde qué sesión se tiñe fuerte de «a medias» (nunca después de la previa a pulir) */
export const medDe=prev=>Math.max(1,Math.min(CFG.medias,prev-1));
const sumaDias=(f,n)=>{const d=new Date(f+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
export function estadoEl(el,hechas,fechas){
  const x=el.x,done=hechas.get(el.k)||0,prev=Math.max(1,Math.round(+x.sesiones)||PREV[el.kind]),man=x.ensayo||'';
  const fs=(fechas&&fechas.get(el.k))||[],pf=man==='pulida'?x.ensayo_fecha||null:null;
  /* Una vez pulido, trabajarlo otra vez es repasar; «hasta pulir» son los días hasta ese momento */
  const extra=pf?{pulidaF:pf,hastaPulir:fs.filter(f=>f<=pf).length,repasos:fs.filter(f=>f>pf).length,ult:fs.length&&fs[fs.length-1]>pf?fs[fs.length-1]:pf}:{repasos:0};
  if(man==='no')return {est:'no',done,pend:0,prev,...extra};
  if(man==='pulida')return {est:'pulida',done,pend:0,prev,...extra};
  if(man==='repasar')return {est:'repasar',done,pend:1,prev,...extra};
  return done?{est:'medias',done,pend:Math.max(1,prev-done),prev,...extra}:{est:'sin',done,pend:prev,prev,...extra};
}
/* Lo trabajado ese día que ya ha llegado a las sesiones previstas y aún no está pulido: hay que preguntar «¿está pulido?» */
export function pulidoPend(p,fecha){
  const d=DB.diario.find(q=>q.proyecto_id===p.id&&q.fecha===fecha);if(!d)return [];
  const items=new Set(d.items||[]),h=sesionesHechas(p),fs=fechasTrabajo(p);
  return elementos(p).filter(e=>e.kind!=='p'&&items.has(e.k)).filter(e=>{const x=e.x;if(x.ensayo==='pulida'||x.ensayo==='no')return false;return (h.get(e.k)||0)>=Math.max(1,Math.round(+x.sesiones)||PREV[e.kind])}).map(e=>e.k);
}
/* La actuación hasta la que se planifica: la elegida, o la próxima «musical completo», o «Teatro Vico», o la más cercana */
export function objetivo(p){
  const evs=DB.eventos.filter(e=>e.proyecto_id===p.id&&e.fecha),id=p.reglas&&p.reglas.plan_evento;
  if(id==='*')return null;   // «todo el musical», sin actuación concreta
  let e=id?evs.find(x=>x.id===id):null;
  if(!e){const fut=evs.filter(x=>x.fecha>=hoy()).sort((a,b)=>a.fecha.localeCompare(b.fecha));e=fut.find(x=>x.tipo==='musical')||fut.find(x=>x.tipo==='vico')||fut[0]||null}
  return e;
}
/* Lo que se hace en una actuación: null = el musical completo; si no, la lista de claves e:/b:/p: */
export const repDe=ev=>ev&&Array.isArray(ev.repertorio)?ev.repertorio:null;
export function plan(p,evSel){
  const h=sesionesHechas(p),fs=fechasTrabajo(p),todos=elementos(p).map(el=>({...el,...estadoEl(el,h,fs)}));
  const ev=evSel||objetivo(p),rep=repDe(ev),propia=e=>e.kind==='r'&&e.x.evento_id,
    els=rep?todos.filter(e=>rep.includes(e.k)||(propia(e)&&ev&&e.x.evento_id===ev.id)):todos.filter(e=>!propia(e)),vivos=els.filter(e=>e.est!=='no');
  const cuenta=k=>{const l=vivos.filter(e=>k.includes(e.kind));return {tot:l.length,pulida:l.filter(e=>e.est==='pulida').length,medias:l.filter(e=>e.est==='medias').length,sin:l.filter(e=>e.est==='sin').length,repasar:l.filter(e=>e.est==='repasar').length}};
  const pend=vivos.reduce((t,e)=>t+e.pend,0);
  // ritmo real: cosas trabajadas por clase (días con diario hasta hoy); con pocos datos, 2
  const dias=DB.diario.filter(d=>d.proyecto_id===p.id&&d.fecha<=hoy()&&(d.items||[]).length),n=dias.reduce((t,d)=>t+d.items.length,0);
  const ritmoReal=dias.length>=3?Math.max(1,n/dias.length):null,ritmo=ritmoReal||2;
  const fin=ev?ev.fecha:null,hy=hoy();
  const clases=fin?agenda(p).filter(d=>d.tipo==='clase'&&d.fecha>=hy&&d.fecha<=fin&&!['festivo','sinclase'].includes(estadoDe(p,d))).length:null;
  const necesarias=pend?Math.ceil(pend/ritmo):0;
  let lvl=null;
  if(fin&&clases!==null&&pend){lvl=necesarias>clases?'r':necesarias>clases*0.85?'y':'ok';if(lvl==='r'&&simple(p))lvl='y'}
  else if(fin&&!pend)lvl='ok';
  /* Pulido y sin repasar durante 3 semanas completas: se avisa al entrar en la 4ª */
  const viejas=todos.filter(e=>e.est==='pulida'&&e.kind!=='p'&&e.ult&&e.ult<=sumaDias(hy,-21));
  const pul=todos.filter(e=>e.est==='pulida'&&e.pulidaF&&e.hastaPulir>0);
  const mediaPulir=pul.length?pul.reduce((t,e)=>t+e.hastaPulir,0)/pul.length:null,repasos=todos.reduce((t,e)=>t+(e.repasos||0),0);
  const falta=vivos.filter(e=>e.kind!=='p'&&e.est!=='pulida');
  return {els,vivos,pend,ritmo,ritmoReal,dias:dias.length,ev,fin,clases,necesarias,lvl,viejas,mediaPulir,nMedia:pul.length,repasos,falta,rep,
    escenas:cuenta(['e']),bailes:cuenta(['b']),pases:cuenta(['p']),pres:cuenta(['r']),hechas:h,todos,
    gEsc:(l=>({tot:l.length,pul:l.filter(e=>e.est==='pulida').length}))(todos.filter(e=>e.kind==='e'&&e.est!=='no')),gBai:(l=>({tot:l.length,pul:l.filter(e=>e.est==='pulida').length}))(todos.filter(e=>e.kind==='b'&&e.est!=='no'))};
}
export const planTxt=P_=>P_.fin?`Al ritmo de ${P_.ritmo.toFixed(1).replace('.',',')} cosas por clase${P_.ritmoReal?'':' (ritmo estándar, aún hay pocos días apuntados)'} necesitas ${P_.necesarias} clase${P_.necesarias===1?'':'s'} y te quedan ${P_.clases} hasta el ${fd(P_.fin)}.`:'Pon la fecha de la actuación en Musical → Actuaciones para que la app calcule si llegas a tiempo.';
/* ---------- piezas de pantalla ---------- */
export const chipEns=est=>`<span class="ens e-${est}">${EST[est]||''}</span>`;
export const estDe=(p,t,x)=>{const kind=T_K[t],k=kind+':'+x.id;return estadoEl({k,kind,x},sesionesHechas(p),fechasTrabajo(p))};
export const chipDe=(p,t,x)=>{if(t==='escenas'&&x.tipo==='descanso')return '';const r=estDe(p,t,x);return r.est==='sin'?'':chipEns(r.est)};
/* Control para el panel de una escena o un baile (solo el profesor titular) */
export function ctlEns(p,t,x){
  if(YO)return `<div class="ensb">${chipEns(estDe(p,t,x).est)}</div>`;
  const r=estDe(p,t,x),opt=(v,l)=>`<option value="${v}" ${(x.ensayo||'')===v?'selected':''}>${l}</option>`;
  return `<div class="ensb noprint"><span class="mut">Estado</span>${chipEns(r.est)}<span class="mut">${r.done?r.done+' sesión'+(r.done===1?'':'es')+' trabajada'+(r.done===1?'':'s'):'sin trabajar aún'}${r.pulidaF?' · pulida el '+fd(r.pulidaF)+(r.repasos?' · '+r.repasos+' repaso'+(r.repasos===1?'':'s'):' · sin repasos'):''}</span>
  <select class="itc" data-chg="ensf" data-t="${t}" data-id="${x.id}" data-f="ensayo" aria-label="Estado">${opt('','Según el diario')}${opt('pulida','Pulida')}${opt('repasar','A repasar')}${opt('no','No se hace')}</select>
  <label class="mut">Sesiones previstas <input class="mic" type="number" min="1" max="20" value="${r.prev}" data-chg="ensf" data-t="${t}" data-id="${x.id}" data-f="sesiones" aria-label="Sesiones previstas"></label></div>`;
}
const T_K={escenas:'e',numeros:'b',pases:'p',presentaciones:'r'};
const ENS_T=t=>T_K[t]?t:undefined;
export const C_PLAN={
  evrepcompleto:el=>setRep(el.dataset.id,el.checked?null:[]),
  ensf:async el=>{const t=ENS_T(el.dataset.t),f=el.dataset.f;if(!t)return;let patch;
    if(f==='ensayo'){const v=el.value;patch={ensayo:v,ensayo_fecha:(v==='pulida'||v==='repasar')?hoy():null}}
    else patch={sesiones:Math.max(1,Math.min(20,Math.round(+el.value)||1))};
    if(await upd(t,el.dataset.id,patch))render()},
  planev:async el=>{const p=P();if(await upd('proyectos',p.id,{reglas:{...(p.reglas||{}),plan_evento:el.value||null}}))render()},
  pasef:async el=>{const f=el.dataset.f;let v=el.value;if(f==='minutos')v=v===''?null:Math.max(0,Math.round(+v)||0);else if(f==='sesiones')v=Math.max(1,Math.min(20,Math.round(+v)||1));else v=v.trim();if(await upd('pases',el.dataset.id,{[f]:v}))render()}
};
/* Qué se hace en una actuación: null = musical completo; si no, la lista de lo que se prepara */
const setRep=async(id,v)=>{if(!await upd('eventos',id,{repertorio:v}))return;if(v)await aseguraPres(P());render()};
export const A_PLAN={
  evrep:el=>{const e=DB.eventos.find(q=>q.id===el.dataset.id);if(!e)return;const cur=repDe(e)||[],k=el.dataset.k;setRep(e.id,cur.includes(k)?cur.filter(x=>x!==k):[...cur,k])},
  evrepgrupo:el=>{const p=P(),e=DB.eventos.find(q=>q.id===el.dataset.id);if(!e)return;const ks=elementos(p).filter(x=>x.kind===el.dataset.kind).map(x=>x.k),cur=repDe(e)||[],todos=ks.every(k=>cur.includes(k));setRep(e.id,todos?cur.filter(k=>!ks.includes(k)):[...new Set([...cur,...ks])])},
  pulido:async el=>{const p=P(),v=view.pulir;if(!v)return;const k=el.dataset.k,e=elementos(p).find(x=>x.k===k);
    if(e&&el.dataset.v==='si'){if(!await upd(e.t,e.x.id,{ensayo:'pulida',ensayo_fecha:v.fecha}))return}
    if(el.dataset.v!=='si'){view.pulirNo=view.pulirNo||{};view.pulirNo[v.fecha]=[...(view.pulirNo[v.fecha]||[]),k]}
    v.keys=v.keys.filter(x=>x!==k);if(!v.keys.length)view.pulir=null;render()},
  pulidocierra:()=>{view.pulir=null;render()},
  pasescrea:async()=>{const p=P(),l=pasesDe(p),o=Math.max(-1,...l.map(x=>x.orden||0))+1,mk=(n,a,i)=>({proyecto_id:p.id,nombre:n,acto:a,orden:o+i,ensayo:'',sesiones:1,minutos:null,notas:''});
    const filas=[mk('Pase del acto I',1,0),mk('Pase del acto II',2,1),mk('Ensayo general',null,2)].filter(f=>!l.some(x=>x.nombre===f.nombre));
    if(filas.length&&await ins('pases',filas)){toast('Pases creados. Apúntalos en el diario cuando los hagáis.');render()}},
  pasedel:async el=>{const x=DB.pases.find(q=>q.id===el.dataset.id);if(!x||!confirm('¿Quitar «'+x.nombre+'»?'))return;if(await del('pases',x.id))render()}
};

/* ---------- Taller de escenografía: objetos que llevan trabajo artesanal (batería de cartón, cartel…) ---------- */
export const TALLER_EST={sin:'Sin empezar',medias:'En proceso',pulida:'Terminado'};
export const tallerDe=p=>DB.objetos.filter(o=>o.proyecto_id===p.id&&o.taller).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),'es'));
export function estTaller(o,hechas){const done=hechas.get('o:'+o.id)||0;if(o.taller_estado&&TALLER_EST[o.taller_estado])return {est:o.taller_estado,done};return o.tengo?{est:'pulida',done}:done?{est:'medias',done}:{est:'sin',done}}
export const chipTaller=(o,hechas)=>{const e=estTaller(o,hechas||sesionesHechas({id:o.proyecto_id}));return `<span class="ens e-${e.est}">${TALLER_EST[e.est]}</span>`};
export function tallerCuenta(p){const h=sesionesHechas(p),l=tallerDe(p).map(o=>estTaller(o,h).est);return {tot:l.length,pulida:l.filter(x=>x==='pulida').length,medias:l.filter(x=>x==='medias').length,sin:l.filter(x=>x==='sin').length,repasar:0}}
