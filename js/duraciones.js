import { DB } from './calculo.js';
import { esc, upd } from './datos.js';
import { render } from './marco.js';
import { escenasDe, numerosDe } from './escaleta.js';
import { presMusical } from './presentaciones.js';
/* =====================================================================
   Duraciones: cada escena (solo su parte hablada), cada canción o baile y cada
   presentación llevan su duración en segundos. El total del musical es una estimación:
   escenas + canciones + presentaciones. Se escribe como 3:30 (min:seg), 3,5 o 3 (minutos) o 210 (segundos).
   ===================================================================== */
export const parseDur=t=>{
  const s=String(t==null?'':t).trim().replace(',','.');if(!s)return null;
  if(s.includes(':')){const [m,x]=s.split(':');const v=(+m||0)*60+(+x||0);return v>0?Math.round(v):null}
  const v=+s;if(!isFinite(v)||v<=0)return null;
  return /[.]/.test(s)||v<20?Math.round(v*60):Math.round(v);   // 3,5 o 3 = minutos · 210 = segundos
};
/** 210 → «3:30» */
export const fmtDur=s=>s?Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0'):'';
/** Para totales: 4335 → «1 h 12 min», 1500 → «25 min» */
export const fmtTot=s=>{if(!s)return '0 min';const m=Math.round(s/60);return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'};
const sum=l=>l.reduce((t,x)=>t+(+x.duracion||0),0);
/** Duración de una escena: su parte hablada, sus canciones y el total */
export function durEsc(p,e){
  const ns=numerosDe(p).filter(x=>x.escena_id===e.id),a=+e.duracion||0,c=sum(ns);
  return {esc:a,can:c,tot:a+c,falta:(a?0:1)+ns.filter(x=>!x.duracion).length};
}
/** Por actos y total; «falta» = cuántas cosas aún sin cronometrar */
export function durMusical(p){
  const ss=escenasDe(p).filter(e=>e.tipo!=='descanso'),ult=Math.max(1,...ss.map(e=>e.acto||1)),act={},R=presMusical(p);
  let falta=0;
  ss.forEach(e=>{const d=durEsc(p,e),a=Math.min(e.acto||1,ult);act[a]=(act[a]||0)+d.tot;falta+=d.falta});
  const rp=[0,0,0];R.forEach(x=>{act[1]=act[1]||0;const a=Math.min(x.clave==='a2'||x.clave==='fin'?ult:1,ult);act[a]=(act[a]||0)+(+x.duracion||0);if(!x.duracion)falta++});
  const total=Object.values(act).reduce((a,b)=>a+b,0);
  return {act,total,falta,n:ss.length+numerosDe(p).length+R.length};
}
/** Campo de duración para los formularios de escena, canción y presentación */
export const durCampo=(t,x,lab)=>`<label>${lab||'Duración (min:seg)'}<input value="${esc(fmtDur(x.duracion))}" inputmode="text" placeholder="3:30" data-chg="durf" data-t="${t}" data-id="${x.id}" style="max-width:110px"></label>`;
/** Chip pequeño «⏱ 3:30» */
export const durChip=s=>s?`<span class="chip dur" title="Duración estimada">⏱ ${fmtDur(s)}</span>`:'';
/** Tarjeta de la estimación total */
export function durCard(p){
  const d=durMusical(p);
  return `<div class="card dur-card"><div class="row" style="justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><div><div class="muted" style="font-size:12px">Duración estimada del musical</div><div class="big">${d.total?fmtTot(d.total):'—'}</div></div><div class="dur-act">${Object.keys(d.act).sort().map(a=>`<span>Acto ${a==1?'I':a==2?'II':a}<b>${fmtTot(d.act[a])}</b></span>`).join('')}</div></div>${d.falta?`<div class="muted" style="font-size:12.5px;margin-top:6px">Faltan por cronometrar ${d.falta} de ${d.n} (escenas, canciones y presentaciones): la estimación crecerá. Escribe sus duraciones en cada ficha.</div>`:'<div class="muted" style="font-size:12.5px;margin-top:6px">Todo cronometrado. Sin descanso.</div>'}</div>`;
}
export const C_DUR={durf:async el=>{const t=el.dataset.t;if(!['escenas','numeros','presentaciones'].includes(t))return;const v=parseDur(el.value);if(await upd(t,el.dataset.id,{duracion:v}))render()}};
