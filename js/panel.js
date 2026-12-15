import { DB, calcEval, calcFinal } from './calculo.js';
import { alumnosSel, esc, fmt, hoy, nomDe, view } from './datos.js';
import { grupoVisSel } from './marco.js';
import { agenda, evR, fd } from './hoy.js';
import { trabajables } from './diario.js';
import { plan, planTxt, tallerCuenta } from './planifica.js';
import { rolesDeAl } from './evaluar.js';
/* =====================================================================
   Estadísticas del musical en tres bloques:
     1 · Estado del musical   (¿cómo vamos?)
     2 · Cómo se trabaja      (¿cómo usamos las clases?)
     3 · Quién trabaja        (notas, día a día, faltas y roles; #st-notas)
   Cada musical tiene las suyas. Solo SVG y CSS, sin librerías.
   ===================================================================== */
const pl=(n,s,p2)=>n+' '+(n===1?s:(p2||s+'s'));
const blq=(id,num,t,sub,h)=>`<section class="pn" ${id?`id="${id}"`:''}><header class="pn-h"><span class="pn-n">${num}</span><div><h2>${t}</h2><p class="muted">${sub}</p></div></header>${h}</section>`;
const card=(t,h,cls='')=>`<div class="card st-sec pn-c ${cls}"><h3>${t}</h3>${h}</div>`;

/* anillo de progreso: verde si todo está pulido, ámbar si falta, neutro si no hay nada */
function anillo(c,t,k){
  if(!c||!c.tot)return `<div class="an an0"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="32" class="an-f"/></svg><b>—</b><span>${t}</span></div>`;
  const R=32,L=2*Math.PI*R,pul=c.pulida/c.tot,med=(c.medias+c.repasar)/c.tot,full=c.pulida===c.tot;
  return `<div class="an ${full?'ok':''}" title="${c.pulida} pulidas, ${c.medias+c.repasar} a medias, ${c.sin} sin tocar"><svg viewBox="0 0 80 80" role="img" aria-label="${t}: ${c.pulida} de ${c.tot}"><circle cx="40" cy="40" r="${R}" class="an-f"/><circle cx="40" cy="40" r="${R}" class="an-m" stroke-dasharray="${(pul+med)*L} ${L}" transform="rotate(-90 40 40)"/><circle cx="40" cy="40" r="${R}" class="an-p" stroke-dasharray="${pul*L} ${L}" transform="rotate(-90 40 40)"/></svg><b>${c.pulida}<small>/${c.tot}</small></b><span>${t}</span></div>`;
}
/* ---------- 1 · Estado ---------- */
function estado(p,extra){
  const R=plan(p,{});
  const anillos=[anillo(R.escenas,'Escenas'),anillo(R.bailes,'Bailes'),anillo(tallerCuenta(p),'Escenografía'),anillo(R.pres,'Presentaciones'),anillo(R.pases,'Pases')].join('');
  const tot=['escenas','bailes','pres'].reduce((t,k)=>t+(R[k]?R[k].tot:0),0),pul=['escenas','bailes','pres'].reduce((t,k)=>t+(R[k]?R[k].pulida:0),0);
  const pc=tot?Math.round(pul*100/tot):0;
  return blq('st-estado','1','Estado del musical','Lo que está pulido, lo que está a medias y si da tiempo.',
    `<div class="pn-top"><div class="pn-big"><b>${pc} %</b><span>del musical pulido</span></div><div class="pn-ans">${anillos}</div></div>
    <div class="card pn-c"><div class="pn-fr">${esc(planTxt(R))}</div></div>${extra||''}`);
}
/* ---------- 2 · Cómo se trabaja ---------- */
function calor(p){
  const hy=hoy(),dias=agenda(p).filter(d=>d.tipo==='clase'&&d.fecha<=hy&&!(d.ses&&d.ses.sin_clase));
  if(!dias.length)return card('Mapa de las clases','<div class="muted">Aún no hay clases dadas.</div>');
  const al=new Set(alumnosSel(p).map(a=>a.id));
  const por=new Map();DB.diario.filter(d=>d.proyecto_id===p.id).forEach(d=>{const o=por.get(d.fecha)||{e:0,b:0,o:0};(d.items||[]).forEach(k=>{if(k[0]==='e')o.e++;else if(k[0]==='b')o.b++;else o.o++});por.set(d.fecha,o)});
  const falt=d=>d.ses?DB.marcas.filter(x=>x.sesion_id===d.ses.id&&al.has(x.alumno_id)&&(x.color==='falta'||x.color==='falta_j')).length:0;
  const tot=o=>o?o.e+o.b+o.o:0,mx=Math.max(1,...dias.map(d=>tot(por.get(d.fecha)))),mf=Math.max(1,...dias.map(falt));
  const wd=d=>(new Date(d.fecha+'T12:00:00').getDay()+6)%7,cols=[0,1,2,3,4].filter(i=>dias.some(d=>wd(d)===i));
  const lunes=f=>{const x=new Date(f+'T12:00:00'),w=(x.getDay()+6)%7;x.setDate(x.getDate()-w);return x.toISOString().slice(0,10)};
  const sem=new Map();dias.forEach(d=>{const l=lunes(d.fecha);if(!sem.has(l))sem.set(l,[]);sem.get(l).push(d)});
  const NOM=['Lunes','Martes','Miércoles','Jueves','Viernes'];
  const filas=[...sem.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([l,ds])=>{
    const cel=cols.map(i=>{const d=ds.find(x=>wd(x)===i);if(!d)return '<div class="hc2 x"></div>';const o=por.get(d.fecha)||{e:0,b:0,o:0},t=tot(o),f=falt(d);
      return `<div class="hc2 ${t?'':'v0'}" title="${fd(d.fecha)}: ${o.e} escenas, ${o.b} bailes, ${o.o} otras cosas, ${f} faltas"><b>${fd(d.fecha).slice(0,5)}</b>${t?`<span class="hb2" style="width:${Math.max(18,t*100/mx)}%"><i class="e" style="flex:${o.e}"></i><i class="b" style="flex:${o.b}"></i><i class="o" style="flex:${o.o}"></i></span><small>${o.e?o.e+' esc.':''}${o.e&&o.b?' · ':''}${o.b?o.b+' bailes':''}${o.o?(o.e||o.b?' · ':'')+o.o+' otras':''}</small>`:'<small>sin apuntar</small>'}${f?`<span class="hf" style="--f:${Math.max(25,f*100/mf)}%">${f} falta${f>1?'s':''}</span>`:''}</div>`}).join('');
    return `<div class="hrow2" style="--nc:${cols.length}">${cel}</div>`}).join('');
  const sinA=dias.filter(d=>!tot(por.get(d.fecha))).length,T=dias.reduce((t,d)=>t+tot(por.get(d.fecha)),0),F=dias.reduce((t,d)=>t+falt(d),0);
  return card('Mapa de las clases',`<div class="muted" style="font-size:12.5px;margin-bottom:8px">Una fila por semana. En cada clase: cuánto se trabajó (<i class="lg e"></i>escenas, <i class="lg b"></i>bailes, <i class="lg o"></i>otras cosas) y cuántas faltas hubo.</div><div class="heat2" style="--n:${cols.length}"><div class="hrow2 hh" style="--nc:${cols.length}">${cols.map(i=>`<i>${NOM[i]}</i>`).join('')}</div>${filas}</div><div class="pn-sum"><span><b>${dias.length}</b> clases dadas</span><span><b>${(T/dias.length).toFixed(1).replace('.',',')}</b> cosas por clase</span><span><b>${sinA}</b> sin apuntar</span><span><b>${(F/dias.length).toFixed(1).replace('.',',')}</b> faltas por clase</span></div>`);
}
function masMenos(p){
  const L=trabajables(p).filter(x=>x.t==='e'||x.t==='b'),cnt=new Map();
  DB.diario.filter(d=>d.proyecto_id===p.id&&d.fecha<=hoy()).forEach(d=>(d.items||[]).forEach(k=>cnt.set(k,(cnt.get(k)||0)+1)));
  if(!L.length)return '';
  const v=L.map(x=>({x,n:cnt.get(x.k)||0})),mx=Math.max(1,...v.map(o=>o.n));
  const top=[...v].sort((a,b)=>b.n-a.n).slice(0,6).filter(o=>o.n),pocas=[...v].sort((a,b)=>a.n-b.n).slice(0,6);
  const fila=(o,c)=>`<div class="mm"><span class="mm-t">${o.x.t==='b'?'♪ ':''}${esc(o.x.txt)}</span><span class="mm-b"><i style="width:${o.n*100/mx}%;background:${c}"></i></span><b>${o.n}</b></div>`;
  return card('Lo que más y lo que menos se trabaja',`<div class="pn-2"><div><div class="sec-l"><span>Más trabajado (días)</span></div>${top.map(o=>fila(o,'var(--gold)')).join('')||'<div class="muted">Nada apuntado aún.</div>'}</div><div><div class="sec-l"><span>Menos trabajado</span></div>${pocas.map(o=>fila(o,'var(--mut)')).join('')}</div></div>`);
}
/* ---------- 3 · Quién trabaja ---------- */
function notas(p){
  const als=alumnosSel(p),er=evR(p);
  if(!als.length)return card('Notas','<div class="muted">No hay alumnos en este grupo.</div>');
  const F=als.map(a=>({a,f:calcFinal(p,a)})),fin=F.map(o=>o.f.final).filter(x=>x!==null&&x!==undefined).sort((a,b)=>a-b);
  const med=fin.length?fin.reduce((a,b)=>a+b,0)/fin.length:null,mdn=fin.length?(fin.length%2?fin[(fin.length-1)/2]:(fin[fin.length/2-1]+fin[fin.length/2])/2):null,apr=fin.filter(x=>x>=5).length;
  const cub=[['<5',x=>x<5,'var(--bad)'],['5',x=>x>=5&&x<6,'var(--mid)'],['6',x=>x>=6&&x<7,'var(--mid)'],['7',x=>x>=7&&x<8,'var(--mid)'],['8',x=>x>=8&&x<9,'var(--ok)'],['9',x=>x>=9&&x<10,'var(--ok)'],['10',x=>x>=10,'var(--ok)']].map(([l,f,c])=>({l,c,n:fin.filter(f).length})),mxc=Math.max(1,...cub.map(c=>c.n));
  const hist=`<div class="hist">${cub.map(c=>`<div class="hb"><b>${c.n||''}</b><i style="height:${c.n?Math.max(6,c.n*100/mxc):2}%;background:${c.c}"></i><span>${c.l}</span></div>`).join('')}</div>`;
  const porEv=[1,2,3].map(e=>{const l=als.map(a=>calcEval(p,a,e)).filter(x=>x.ses>0&&x.nota!==null&&x.nota!==undefined);return {e,n:l.length,m:l.length?l.reduce((t,x)=>t+x.nota,0)/l.length:null}}).filter(x=>x.n);
  const kp=`<div class="pn-sum big"><span><b>${fmt(med)}</b> media</span><span><b>${fmt(mdn)}</b> mediana</span><span><b>${fin.length?Math.round(apr*100/fin.length):'—'} %</b> aprueban</span></div>`;
  const evs=porEv.length?`<div class="pn-ev">${porEv.map(x=>`<div><small>${x.e}ª evaluación</small><b>${fmt(x.m)}</b></div>`).join('')}</div>`:'';
  /* día a día: ritmo de trabajo de cada alumno */
  const D=als.map(a=>{const l=[1,2,3].map(e=>calcEval(p,a,e)).filter(x=>x.ses>0&&x.diaScore!==null&&x.diaScore!==undefined);return {a,d:l.length?l.reduce((t,x)=>t+x.diaScore,0)/l.length:null}}).filter(o=>o.d!==null).sort((x,y)=>y.d-x.d);
  const fila=(o,c)=>`<div class="mm"><span class="mm-t">${esc(nomDe(o.a))}</span><span class="mm-b"><i style="width:${Math.max(3,o.d*10)}%;background:${c}"></i></span><b>${fmt(o.d)}</b></div>`;
  const dia=D.length>=2?card('Día a día: quién más y quién menos',`<div class="pn-2"><div><div class="sec-l"><span>Más constantes</span></div>${D.slice(0,5).map(o=>fila(o,'var(--ok)')).join('')}</div><div><div class="sec-l"><span>Les cuesta más</span></div>${D.slice(-5).reverse().map(o=>fila(o,'var(--mid)')).join('')}</div></div>`):'';
  /* faltas */
  const FL=F.map(o=>({a:o.a,sj:o.f.ev.reduce((t,x)=>t+x.fsj,0),j:o.f.ev.reduce((t,x)=>t+x.fj,0)})),tsj=FL.reduce((t,x)=>t+x.sj,0),tj=FL.reduce((t,x)=>t+x.j,0),mxf=Math.max(1,...FL.map(x=>x.sj+x.j));
  const fal=card('Faltas',`<div class="pn-sum"><span><b>${tsj}</b> sin justificar</span><span><b>${tj}</b> justificadas</span><span><b>${FL.filter(x=>!x.sj&&!x.j).length}</b> alumnos sin ninguna</span></div>${FL.filter(x=>x.sj||x.j).sort((a,b)=>b.sj+b.j-a.sj-a.j).slice(0,6).map(x=>`<div class="mm"><span class="mm-t">${esc(nomDe(x.a))}</span><span class="mm-b"><i style="width:${x.sj*100/mxf}%;background:var(--bad)"></i><i style="width:${x.j*100/mxf}%;background:var(--mut)"></i></span><b>${x.sj}${x.j?' + '+x.j:''}</b></div>`).join('')}`);
  /* roles por alumno */
  const rn=als.map(a=>rolesDeAl(a,er).length),dist=[0,1,2,3].map(k=>({k,n:rn.filter(x=>k===3?x>=3:x===k).length}));
  const rol=card(`Roles por alumno · ${er}ª evaluación`,dist.map(d=>`<div class="mm"><span class="mm-t">${d.k===0?'Sin rol':d.k===3?'3 o más roles':pl(d.k,'rol')}</span><span class="mm-b"><i style="width:${als.length?d.n*100/als.length:0}%;background:${d.k===0?'var(--bad)':'var(--gold)'}"></i></span><b>${d.n}</b></div>`).join(''));
  return card('Notas',`${kp}${hist}${evs}`,'pn-notas')+dia+fal+rol;
}
function quien(p,extra){
  return blq('st-notas','3','Quién trabaja','Notas, constancia, faltas y roles del alumnado.',grupoVisSel(p)+notas(p)+(extra||''));
}
/* ---------- las tres partes ---------- */
export const panelMusical=(p,x)=>estado(p,x.estado)+blq('st-como','2','Cómo se trabaja','Cómo se usan las clases y a qué se dedica el tiempo.',calor(p)+masMenos(p)+x.como)+quien(p,x.quien);
