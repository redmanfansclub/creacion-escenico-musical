import { DB, calcActuacion, calcEval, marcaDe, penalJust, reglas, rolNom, rolesActivos } from './calculo.js';
import { P, alumnosDe, esc, toast, view } from './datos.js';
import { render } from './marco.js';
/* =====================================================================
   Notas para Classroom (solo para el jefe): columnas listas para copiar y pegar en iDoceo
   y enviar desde allí a Classroom. No guarda nada: todo sale de lo que ya hay en CEM.
     · Día a día · cada mes de la evaluación (lo que ve el alumno)
     · Día a día (total) · la nota exacta de la evaluación (la que cuenta en la media de iDoceo)
     · Roles · valoración final de los roles
     · Actuación · nota de la actuación
   ===================================================================== */
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const pdOf=p=>Math.max(0,Math.min(100,Number(reglas(p).peso_diaria)))/100;

/* Sesiones que cuentan para un alumno en una evaluación (cerradas, con clase y evaluables) */
const sesDe=(p,a,ev)=>DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.evaluacion===ev&&!s.sin_clase&&!s.no_eval&&DB.cierresDia.some(c=>c.sesion_id===s.id&&c.grupo_id===a.grupo_id&&c.cerrada)).sort((x,y)=>x.fecha.localeCompare(y.fecha));
export const mesesDe=(p,ev)=>{const m=[];DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.evaluacion===ev&&!s.sin_clase&&!s.no_eval&&DB.cierresDia.some(c=>c.sesion_id===s.id&&c.cerrada)).forEach(s=>{const k=s.fecha.slice(0,7);if(!m.includes(k))m.push(k)});return m.sort()};
const mesTxt=k=>cap(MES[Number(k.slice(5,7))-1]);

/* Detalle de un alumno en un mes: nota del día a día de ese mes, faltas y roles hechos */
export function detalleMes(p,a,ev,mes){
  const r=reglas(p),pd=pdOf(p),ses=sesDe(p,a,ev),roles=calcEval(p,a,ev).roles;
  let sum=0,n=0,fsjW=0,fj=0,fsj=0,fjPrev=0,pasados=0;const hechos=[];
  ses.forEach(s=>{
    const w=Number(s.peso??1),m=marcaDe(s.id,a.id),c=m?m.color:'verde',k=s.fecha.slice(0,7);
    if(k<mes){if(c==='falta_j')fjPrev++;return}
    if(k>mes)return;
    if(c==='falta_j'){fj++;return}
    if(c==='falta'){fsj++;fsjW+=w;if(r.falta_sj_cuenta_cero)n+=w;return}
    const cv=Number(r.rubrica[c]);n+=w;let ds=0;
    rolesActivos(m,roles).forEach(x=>{const cr=m&&m.colores_rol&&m.colores_rol[x.rolId],cvx=cr?Number(r.rubrica[cr]):cv;ds+=cvx*x.tDia/10;if(!hechos.includes(x.nombre))hechos.push(x.nombre)});
    sum+=Math.min(10,ds)*w;
  });
  if(!n&&!fj)return {nota:null,fj,fsj,hechos};
  const pen=fsjW*r.falta_sj_resta+penalJust(fjPrev+fj,r)-penalJust(fjPrev,r);
  const D=n?sum/n:null;
  return {nota:D===null?null:Math.min(10,Math.max(0,D-(pd>0?pen/pd:pen))),fj,fsj,hechos};
}
const faltasTxt=(fj,fsj)=>{const l=[];if(fj)l.push(fj+(fj===1?' falta justificada':' faltas justificadas'));if(fsj)l.push(fsj+(fsj===1?' falta sin justificar':' faltas sin justificar'));return l.join(', ')};

/* Columnas disponibles de una evaluación */
export function columnas(p,ev){
  const ms=mesesDe(p,ev);
  return [...ms.map(m=>({id:'m'+m,n:'Día a día · '+MES[Number(m.slice(5,7))-1],mes:m})),{id:'tot',n:'Día a día · total (no enviar)'},{id:'rol',n:'Roles'},{id:'act',n:'Actuación'}];
}
/* Fila de un alumno en una columna: {nota, com} */
export function celda(p,a,ev,col){
  if(col.mes){const d=detalleMes(p,a,ev,col.mes);const t=[];const f=faltasTxt(d.fj,d.fsj);t.push(f||'Sin faltas');if(d.hechos.length)t.push('Roles: '+d.hechos.join(', '));return {nota:d.nota,com:cap(MES[Number(col.mes.slice(5,7))-1])+': '+t.join(' · ')}}
  const x=calcEval(p,a,ev);
  if(col.id==='tot')return {nota:x.diaScore,com:''};
  if(col.id==='rol')return {nota:x.rolScore,com:x.roles.length?'Roles: '+x.roles.map(q=>q.nombre).join(', '):''};
  const ac=calcActuacion(p,a,ev);return {nota:ac.nota,com:ac.items.length?'Actuación: '+ac.items.map(i=>i.e.nombre).join(', '):''};
}
const num=(v,punto)=>{if(v===null||v===undefined||isNaN(v))return '';const t=(Math.round(v*100)/100).toFixed(2);return punto?t:t.replace('.',',')};

async function copia(texto,msg){
  try{await navigator.clipboard.writeText(texto)}catch(e){const t=document.createElement('textarea');t.value=texto;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(_){}t.remove()}
  toast(msg);
}
const cfg=p=>{const evs=[1,2,3].filter(e=>mesesDe(p,e).length);const ev=view.clEv&&evs.includes(view.clEv)?view.clEv:(evs[evs.length-1]||1);const cols=columnas(p,ev);const col=cols.find(c=>c.id===view.clCol)||cols[0];return {evs,ev,cols,col}};
const alsSel=p=>{const gs=DB.grupos.filter(g=>g.proyecto_id===p.id);const g=gs.find(x=>x.id===view.clG);return {gs,g,als:alumnosDe(p,g&&g.id)}};

export function vClassroom(p){
  if(!p)return '';
  const {evs,ev,cols,col}=cfg(p),{gs,g,als}=alsSel(p),r=reglas(p),wA=Math.max(0,Math.min(100,Number(r.peso_actuacion)))/100,pd=pdOf(p);
  const pct=x=>Math.round(x*1000)/10;
  if(!evs.length)return '<div class="card"><h3>Notas para Classroom</h3><p class="muted">Todavía no hay días de clase cerrados en ninguna evaluación.</p></div>';
  const filas=als.map(a=>({a,...celda(p,a,ev,col)}));
  const sinNota=filas.filter(f=>f.nota===null).length;
  const ctl=filas.length?`${filas.length} alumnos · primero: <b>${esc(filas[0].a.nombre)}</b> · último: <b>${esc(filas[filas.length-1].a.nombre)}</b>`:'No hay alumnos';
  return `<div class="card cls noprint">
  <h3>Notas para Classroom</h3>
  <p class="muted" style="margin-top:2px">Elige la columna, copia y pégala entera en iDoceo (pulsación larga en la cabecera de la columna → «Pegar de portapapeles»). Solo la ves tú.</p>
  <div class="cls-sel">
    <label>Evaluación<select class="itc" data-chg="clev">${evs.map(e=>`<option value="${e}" ${e===ev?'selected':''}>${e}ª evaluación</option>`).join('')}</select></label>
    <label>Columna<select class="itc" data-chg="clcol">${cols.map(c=>`<option value="${c.id}" ${c.id===col.id?'selected':''}>${esc(c.n)}</option>`).join('')}</select></label>
    ${gs.length>1?`<label>Grupo<select class="itc" data-chg="clgr"><option value="">Todos</option>${gs.map(x=>`<option value="${x.id}" ${g&&g.id===x.id?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select></label>`:''}
    <label class="cls-dec">Decimales<select class="itc" data-chg="cldec"><option value="" ${view.clPunto?'':'selected'}>Con coma (8,25)</option><option value="1" ${view.clPunto?'selected':''}>Con punto (8.25)</option></select></label>
  </div>
  <div class="cls-ctl">${ctl}${sinNota?` · <span class="warn-t">${sinNota} sin nota (línea en blanco)</span>`:''}</div>
  <div class="row" style="gap:8px;margin:10px 0"><button class="btn gold" data-act="clcopia" data-v="n">Copiar notas</button><button class="btn" data-act="clcopia" data-v="c">Copiar comentarios</button></div>
  <div class="cls-tabla">${filas.map((f,i)=>`<div class="cls-f"><span class="cls-i">${f.a.numero??i+1}</span><span class="cls-n">${esc(f.a.nombre)}</span><b class="cls-v ${f.nota===null?'vac':''}">${f.nota===null?'—':num(f.nota,view.clPunto)}</b><span class="cls-c muted">${esc(f.com)}</span></div>`).join('')}</div>
  <p class="muted" style="font-size:12.5px;margin-top:10px">Pesos para la media en iDoceo (los reales de tu configuración): <b>Día a día ${pct((1-wA)*pd)} %</b> (columna «total») · <b>Roles ${pct((1-wA)*(1-pd))} %</b> · <b>Actuación ${pct(wA)} %</b>. Las columnas de cada mes son informativas: ponles peso 0 en la media.</p>
</div>`;
}

export const A_CLS={
  clcopia:async el=>{const p=P(),{ev,col}=cfg(p),{als}=alsSel(p),f=als.map(a=>celda(p,a,ev,col));
    if(el.dataset.v==='n')await copia(f.map(x=>num(x.nota,view.clPunto)).join('\n'),'Notas copiadas: '+f.length+' líneas. Pégalas en iDoceo.');
    else await copia(f.map(x=>x.com.replace(/\s+/g,' ')).join('\n'),'Comentarios copiados: '+f.length+' líneas.')}
};
export const C_CLS={
  clev:el=>{view.clEv=Number(el.value);view.clCol=null;render()},
  clcol:el=>{view.clCol=el.value;render()},
  clgr:el=>{view.clG=el.value||null;render()},
  cldec:el=>{view.clPunto=!!el.value;render()}
};
