import { DB } from './calculo.js';
import { P, esc } from './datos.js';
import { CSS_ESC, actorDe, corto, elencoDe, enfasis, escenasDe, micChip, microDe, microsOn, nomEsc, numerosDe } from './escaleta.js';
import { cursoTxt, pdfDoc, pdfHdr } from './pdf.js';
/* =====================================================================
   Cuaderno de regiduría: la lista de cues numerados del espectáculo.
   Se genera solo de lo que hay escrito en cada escena (sin tocar la base de datos):
     · LX  luces      → una línea del campo «Luces» = un cue
     · FX  efectos    → una línea del campo «Efectos» = un cue (humo, truenos…)
     · SND sonido     → el audio de la escena y cada pista numerada de canciones y bailes
     · MIC micros     → diademas y micros de mano de cada escena
   Si la línea lleva una frase entre « », el cue salta justo después de esa frase;
   si no la lleva, salta al empezar la escena.
   ===================================================================== */
const NOMBRE={LX:'Luces',FX:'Efectos',SND:'Sonido',MIC:'Micros'};
const INICIO='Al empezar la escena';
/* «Foco cenital tras «¡Nunca más!»» → {cuando:'¡Nunca más!', accion:'Foco cenital'} */
export function leeLinea(t){
  t=String(t||'').trim();const m=t.match(/«([^»]+)»/);
  if(!m)return {cuando:'',accion:t};
  const accion=t.replace(m[0],' ').replace(/\b(tras|después de|despues de|al decir|con la frase|cuando dice|con)\s*(?=[,.:;]|$)/gi,'').replace(/\s*([,.:;])\s*/g,'$1 ').replace(/\s{2,}/g,' ').replace(/^[\s,.:;–-]+|[\s,.:;–-]+$/g,'').replace(/\s+(tras|después de|despues de|al decir|con la frase|cuando dice)$/i,'').trim();
  return {cuando:m[1].trim(),accion:accion||t};
}
const lineasDe=t=>String(t||'').split(/\n+/).map(s=>s.trim()).filter(Boolean);
/** Todos los cues del musical, en orden y con su número por departamento */
export function cuesDe(p,sus){
  const cuenta={LX:0,FX:0,SND:0,MIC:0},n=numerosDe(p),porEsc=[];
  escenasDe(p).forEach(e=>{
    const cs=[],add=(dep,cuando,html)=>cs.push({dep,cuando,html,num:++cuenta[dep]});
    const pistas=DB.numeros.filter(x=>x.escena_id===e.id).sort((a,b)=>(a.orden||0)-(b.orden||0));
    if(e.audio&&!(pistas.length&&/^(pista\b|canci[oó]n)/i.test(e.audio.trim())))add('SND',e.pie_entrada||'',`<b>${esc(e.audio)}</b>`);
    pistas.forEach(x=>{const k=(n.find(q=>q.id===x.id)||{}).n||'';add('SND',x.entra||'',`<b>PISTA ${k}</b> ♪ ${esc(x.titulo||'Canción')}${x.version?' ('+esc(x.version)+')':''}`)});
    if(microsOn(p)){
      const l=elencoDe(e,'actua').map(x=>({m:String(microDe(x)).trim(),n:corto(actorDe(x,sus))})).filter(x=>x.m);
      l.sort((a,b)=>(parseFloat(a.m.replace(/\D/g,''))||99)-(parseFloat(b.m.replace(/\D/g,''))||99));
      if(l.length)add('MIC','',l.map(x=>`${micChip(x.m)}${esc(x.n||'?')}`).join(' '));
    }
    lineasDe(e.luces).forEach(t=>{const {cuando,accion}=leeLinea(t);add('LX',cuando,esc(accion))});
    lineasDe(e.efectos).forEach(t=>{const {cuando,accion}=leeLinea(t);add('FX',cuando,esc(accion))});
    porEsc.push({e,cs});
  });
  return porEsc;
}
export function htmlRegi(p,sus){
  const L=cuesDe(p,sus),total=L.reduce((t,x)=>t+x.cs.length,0);let acto=null,h='';
  L.forEach(({e,cs})=>{
    if(e.acto!==acto){if(acto!==null)h+=`<tr class="desc"><td colspan="5">DESCANSO</td></tr>`;acto=e.acto;h+=`<tr class="acto"><td colspan="5">ACTO ${acto}</td></tr>`}
    h+=`<tr class="rg-e"><td colspan="5"><b>${esc(nomEsc(e))}</b>${e.lugar?` <span class="mut">[${esc(e.lugar)}]</span>`:''}${e.pie_entrada?`<span class="rg-p">entra tras: ${enfasis(e.pie_entrada)}</span>`:''}${e.pie_salida?`<span class="rg-p">sale tras: ${enfasis(e.pie_salida)}</span>`:''}</td></tr>`;
    h+=cs.map(c=>`<tr class="rg-c ${c.dep}"><td class="rg-n"><b>${c.dep} ${c.num}</b></td><td>${c.cuando?`tras ${enfasis(c.cuando)}`:`<span class="mut">${INICIO}</span>`}</td><td>${c.html}</td><td class="rg-r"></td><td class="rg-ok">☐</td></tr>`).join('')||'<tr class="rg-c"><td></td><td colspan="4" class="mut">Sin cues apuntados en esta escena.</td></tr>';
  });
  const resumen=Object.keys(NOMBRE).map(d=>({d,n:L.reduce((t,x)=>t+x.cs.filter(c=>c.dep===d).length,0)})).filter(x=>x.n).map(x=>`${x.d}: ${x.n}`).join(' · ');
  return pdfHdr('Cuaderno de regiduría',`${esc(p.nombre)} · ${cursoTxt(p)}${sus?' · elenco de sustitutos':''}`)+`<p class="mut" style="margin:8px 0 2px">${total} cues${resumen?' ('+resumen+')':''}. LX luces · FX efectos · SND sonido · MIC micros. Cada cue salta tras la frase indicada, o al empezar la escena si no lleva frase. Casilla ☐ para ir marcándolos al revisar.</p><table class="rg" style="margin-top:6px"><thead><tr><th style="width:9%">Cue</th><th style="width:25%">Cuándo</th><th>Qué pasa</th><th style="width:13%">Resp.</th><th style="width:5%">✓</th></tr></thead><tbody>${h||'<tr><td colspan="5" class="mut">Todavía no hay escenas.</td></tr>'}</tbody></table><style>${CSS_ESC}
.rg td{padding:4px 6px}.rg-e td{background:#f1e6d6;font-size:9.4pt;border-top:2px solid #dcb45f}.rg-p{margin-left:14px;font-size:8.2pt;color:#6e1d3a}
.rg-n{white-space:nowrap}.rg-c.LX .rg-n{color:#8f5d00}.rg-c.SND .rg-n{color:#1f6f8f}.rg-c.MIC .rg-n{color:#6e1d3a}.rg-c.FX .rg-n{color:#b13434}
.rg-ok{text-align:center;font-size:12pt}.rg-r{height:20px}.rg tr.acto td{background:#6e1d3a;color:#fff;font-weight:700;letter-spacing:.1em;text-align:center}.rg tr.desc td{background:#1a1015;color:#fff;text-align:center;font-weight:700;letter-spacing:.2em}
</style>`;
}
/* Tarjeta de «Documentos» con el tutorial dentro */
export const tarjetaRegi=(n,dbl)=>`<div class="card"><h3 style="font-size:18px">Cuaderno de regiduría</h3><p class="muted">La lista de cues numerados (LX luces, FX efectos, SND sonido, MIC micros) para quien lleva la función. Se genera solo de lo que has escrito en cada escena.</p>${dbl?`<label style="display:block;margin-bottom:10px">Reparto<select id="regdoble"><option value="tit">Elenco titular</option><option value="sus">Elenco de sustitutos</option></select></label>`:''}<button class="btn gold" data-act="pdfregi" ${n?'':'disabled'}>Descargar PDF</button>
<details class="regi-tut"><summary>¿Cómo funciona? (explicación para aprender)</summary>
<p><b>¿Qué es un cue?</b> Una orden para cabina: algo que tiene que pasar en un momento exacto (subir una luz, dar al play de una pista, soltar humo). El regidor lee el cuaderno durante la función y va avisando a luces y sonido: «<i>Luz 7… ¡ahora!</i>».</p>
<p><b>¿Cómo se numera?</b> Cada departamento tiene su cuenta: LX 1, LX 2… para luces; SND para sonido; MIC para micros; FX para efectos. Los números siguen el orden de la escaleta, así que si añades o mueves una escena se recolocan solos al generar el PDF. Por eso conviene imprimirlo cuando ya no vayas a mover nada.</p>
<p><b>¿Dónde se escribe cada cosa?</b> En el editor de cada escena de la Escaleta:</p>
<ul><li><b>Luces</b>: una línea por cambio de luz.</li><li><b>Efectos</b>: una línea por efecto (humo, truenos…).</li><li><b>Audio, pie de entrada y pie de salida</b>: ya los usas; también salen en el cuaderno. Las canciones numeradas salen como cues de sonido.</li></ul>
<p><b>¿Cuándo salta cada cue?</b> Si la línea no lleva frase, salta <b>al empezar la escena</b> (justo después del oscuro). Si quieres que salte en mitad de la escena, escribe la frase del alumno entre comillas « ». Ejemplos:</p>
<pre>Luz cálida general
Foco cenital sobre Matilda tras «¡Nunca más!»
Humo bajo al final de la canción</pre>
<p>Con eso, la primera línea será «LX 1 · al empezar la escena» y la segunda «LX 2 · tras ¡Nunca más!». El técnico solo tiene que ir siguiendo el musical y buscar la frase.</p>
<p><b>¿Y la casilla ☐ y «Resp.»?</b> Son para ti: al revisar con el técnico (o en el ensayo general) vas marcando cada cue comprobado y apuntas quién lo hace.</p></details></div>`;
export const A_REG={
  pdfregi:()=>{const p=P(),s=document.getElementById('regdoble');pdfDoc('Cuaderno de regiduría - '+p.nombre,htmlRegi(p,!!s&&s.value==='sus'))}
};
