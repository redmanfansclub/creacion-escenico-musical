import { esc } from './datos.js';
import { escenasDe, numerosDe, etq } from './escaleta.js';
/* =====================================================================
   Mapa del guion: Acto I y Acto II, con las escenas en una columna y, en la misma
   fila, los bailes o números de esa escena en la otra. Lo usan el diario, las
   actuaciones y el repertorio para que todo se lea igual en toda la app.
   ===================================================================== */
const romano=a=>a===1?'I':a===2?'II':String(a);
/** [{acto, filas:[{e, bs:[números]}]}] sin los descansos */
export function actosDe(p,filtro){
  const ss=escenasDe(p).filter(e=>e.tipo!=='descanso'),L=numerosDe(p),out=[];
  ss.forEach(e=>{
    const bs=L.filter(x=>x.escena_id===e.id);
    if(filtro&&!filtro(e,bs))return;
    const a=e.acto||1;let g=out.find(x=>x.acto===a);if(!g)out.push(g={acto:a,filas:[]});g.filas.push({e,bs});
  });
  return out.sort((x,y)=>x.acto-y.acto);
}
/** celdaE(e) y celdaB(b) devuelven el HTML de cada celda */
export function mapaHtml(p,celdaE,celdaB,filtro){
  const A=actosDe(p,filtro);
  if(!A.length)return '';
  return `<div class="mg">${A.map(g=>`<section class="mg-a"><h4 class="mg-t">Acto ${romano(g.acto)}</h4><div class="mg-cab"><span>Escenas</span><span>Bailes y números</span></div>${g.filas.map(f=>`<div class="mg-r"><div class="mg-e">${celdaE(f.e,f)}</div><div class="mg-b">${f.bs.map(b=>celdaB(b,f)).join('')}</div></div>`).join('')}</section>`).join('')}</div>`;
}

/* celdas del mapa del guion (escena / baile) */
export const celE=(e,cls,attrs='',tag='span',extra='')=>`<${tag} class="mg-c ${cls}" ${attrs}><span class="mg-n">${esc(etq(e)||'·')}</span><span class="mg-txt">${esc(e.nombre||'(sin nombre)')}</span>${extra}</${tag}>`;
export const celB=(b,cls,attrs='',tag='span',extra='')=>`<${tag} class="mg-c b ${cls}" ${attrs}><span class="mg-n">♪${b.n}</span><span class="mg-txt">${esc(b.titulo||'Canción')}${b.version?` <em style="opacity:.7;font-style:normal">(${esc(b.version)})</em>`:''}</span>${extra}</${tag}>`;
