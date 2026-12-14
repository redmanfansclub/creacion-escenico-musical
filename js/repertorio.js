import { DB } from './calculo.js';
import { esc, nomDe, toast, view } from './datos.js';
import { render } from './marco.js';
import { elencoDe, actorDe, corto, cantaTxt, CSS_ESC } from './escaleta.js';
import { elementos, repDe, pasesDe } from './planifica.js';
import { estMapa, clsEst } from './estado.js';
import { mapaHtml } from './mapa.js';
import { pdfDoc, pdfHdr } from './pdf.js';
/* =====================================================================
   Qué se hace en una actuación: el musical completo o lo elegido, con el mapa del guion
   (escenas a un lado, bailes al otro) y entre paréntesis quién actúa.
   ===================================================================== */
const pjDe=x=>DB.personajes.find(q=>q.id===x.personaje_id);
/** «Ali (Sara), Tess (Paula)» para una escena */
export function quienEscena(e){
  return elencoDe(e,'actua').map(x=>{const pj=pjDe(x),a=actorDe(x,false);
    if(!pj)return a?esc(corto(a)):'';
    return esc(pj.nombre)+(a?' ('+esc(corto(a))+')':'')}).filter(Boolean).join(', ');
}
/** Quién canta o baila en un número */
export function quienNumero(b){
  if(b.tipo==='vocal'){const t=cantaTxt(b);return t?esc(t):''}
  const n=(b.bailarines||[]).map(id=>DB.alumnos.find(a=>a.id===id)).filter(Boolean);
  if(!n.length)return '';
  return `<details class="mg-q"><summary>${n.length} bailan</summary>${n.map(a=>esc(corto(a))).join(', ')}</details>`;
}
const q=h=>h?`<span class="mg-q">${h}</span>`:'';
/** Resumen para una actuación: texto + mapa de lo que se hace */
export function repHtml(p,ev,{completoMapa=false}={}){
  const rep=repDe(ev),EM=estMapa(p),els=elementos(p),nE=els.filter(x=>x.kind==='e').length,nB=els.filter(x=>x.kind==='b').length;
  const cE=(e)=>{const inc=!rep||rep.includes('e:'+e.id),h=inc?quienEscena(e):'';return `<span class="mg-c ${clsEst(EM.get('e:'+e.id))} ${inc?'':'off'}"><span class="mg-n">${esc(etq_(e))}</span><span class="mg-txt">${esc(e.nombre||'')}${q(h)}</span></span>`},
    cB=b=>{if(rep&&!rep.includes('b:'+b.id))return '';return `<span class="mg-c b ${clsEst(EM.get('b:'+b.id))}"><span class="mg-n">♪${b.n}</span><span class="mg-txt">${esc(b.titulo||'Canción')}${b.version?` <em style="opacity:.7;font-style:normal">(${esc(b.version)})</em>`:''}${q(quienNumero(b))}</span></span>`};
  if(!rep&&!completoMapa)return `<div class="se-hace"><b>Se interpreta:</b> el musical completo · ${nE} escenas · ${nB} bailes</div>`;
  const filtro=rep?((e,bs)=>rep.includes('e:'+e.id)||bs.some(b=>rep.includes('b:'+b.id))):null;
  const pases=rep?pasesDe(p).filter(x=>rep.includes('p:'+x.id)):[];
  const nel=rep?rep.filter(k=>k[0]!=='p').length:nE+nB;
  return `<div class="se-hace"><b>Se interpreta:</b> ${rep?nel+' cosa'+(nel===1?'':'s')+' elegida'+(nel===1?'':'s'):'el musical completo'}</div>`+mapaHtml(p,cE,cB,filtro)+(pases.length?`<div class="tw-l" style="margin-top:6px">${pases.map(x=>`<span class="mg-c">${esc(x.nombre)}</span>`).join('')}</div>`:'');
}
const etq_=e=>{const n=e.cuenta===false?'':String(e.num||'');const t=e.especial?(n?n+' · ':'')+e.especial:n;return t||'·'};
/* ---------- listado de todos los alumnos (para la actividad extraescolar) ---------- */
export function listadoAlumnos(){
  const ps=DB.proyectos.slice().sort((a,b)=>String(a.curso).localeCompare(String(b.curso),'es')||String(a.nombre).localeCompare(String(b.nombre),'es'));
  return ps.map(p=>({p,al:DB.alumnos.filter(a=>a.proyecto_id===p.id).sort((x,y)=>nomDe(x).localeCompare(nomDe(y),'es'))})).filter(g=>g.al.length);
}
export const A_REP={
  irsub:el=>{view.tab='mus';view.sub='esc';view.escSub=el.dataset.v;view.mas=false;window.scrollTo(0,0);render()},
  evabre:el=>{view.evOpen=view.evOpen===el.dataset.id?null:el.dataset.id;render()},
  listapdf:el=>{
    const G=listadoAlumnos();if(!G.length)return toast('Todavía no hay alumnos');
    const ev=DB.eventos.find(e=>e.id===el.dataset.ev);
    const body=G.map(g=>`<h3>${esc(g.p.nombre)} · ${g.al.length} alumnos</h3><table class="cue"><tbody>${g.al.map((a,i)=>`<tr><td style="width:6%">${i+1}</td><td>${esc(nomDe(a))}</td></tr>`).join('')}</tbody></table>`).join('');
    pdfDoc('Listado de alumnos',pdfHdr('Listado de alumnos'+(ev?' · '+ev.nombre:''),G.map(g=>esc(g.p.nombre)).join(' + '))+body+`<style>${CSS_ESC}</style>`);
  },
  listacopia:async()=>{
    const G=listadoAlumnos(),t=G.map(g=>g.p.nombre+'\n'+g.al.map((a,i)=>(i+1)+'. '+nomDe(a)).join('\n')).join('\n\n');
    try{await navigator.clipboard.writeText(t);toast('Listado copiado')}catch{toast('No se pudo copiar; usa el PDF')}
  }
};
