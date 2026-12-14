import { DB } from './calculo.js';
import { P, esc, ins, upd, del, toast, view, uid, hoy } from './datos.js';
import { render } from './marco.js';
import { escenasDe, personajesDe, umbralProta } from './escaleta.js';
import { cursoTxt, pdfDoc, pdfHdr } from './pdf.js';
import { bajar, nombreArchivo } from './utiles.js';
/* =====================================================================
   Guion del musical: se pega como texto, se analiza (escenas, personajes, intervenciones)
   y se guarda en Supabase como JSON para conservarlo de un curso a otro.
   Desde el JSON se reconstruye un PDF limpio y se calcula el peso de cada personaje.
   ===================================================================== */
const MAY='A-ZÁÉÍÓÚÑÜÀÈÌÒÙÂÊÎÔÛÇÏË';
const TOK=`[${MAY}0-9.'’\\-]+`;
const SPK=new RegExp(`^(${TOK}(?:(?:,\\s*| y |\\s)${TOK})*)((?:\\s*\\([^)]*\\))*)\\s*$`);
const SKIP=/^(FIN|ACTO|AMBIENTACI[ÓO]N|REPARTO|APERTURA|ESCENA|PLAN DE MICROS|N[ÚU]MEROS MUSICALES|EN ESCENA)\b/;
const PAGINA=/^(\[page\s|Descendientes\s*·|.*·\s*pág\.\s*\d+\s*$|-- \d+ of \d+ --$)/i;
const quitaPar=t=>{let s=String(t),p;do{p=s;s=s.replace(/\([^()]*\)/g,' ')}while(s!==p);return s};
const palabras=t=>(quitaPar(t).match(/[A-Za-zÁÉÍÓÚÑÜáéíóúñü0-9]+/g)||[]).length;
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const titulo=s=>String(s).toLowerCase().replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase());

/* ---------- análisis del texto pegado ---------- */
const ROMA={I:1,II:2,III:3,IV:4};
const romano=v=>ROMA[String(v).toUpperCase()]||+v||1;
const ESPECIAL={'PRÓLOGO':'Prólogo','PROLOGO':'Prólogo','ENTREACTO':'Entreacto','EPÍLOGO':'Epílogo','EPILOGO':'Epílogo','APERTURA':'Apertura'};
const GRUPO=/\b(ensamble|cuerpo de baile|estudiantes|piratas|habitantes|elenco|coro|equipo|animadoras|banda|clientes|invitados|familias|bailarin\w*)\b/i;
const frase=x=>{const t=quitaPar(x).replace(/\s+/g,' ').trim();if(!t)return '';const p=t.split(/(?<=[.!?…])\s+/).filter(Boolean);let f=p[p.length-1]||t;if(f.length<18&&p.length>1)f=p[p.length-2]+' '+f;f=f.replace(/[»«"]+/g,'').trim();if(f.length>150)f='…'+f.slice(-148);return f};
const primera=x=>{const t=quitaPar(x).replace(/\s+/g,' ').trim();if(!t)return '';let f=(t.split(/(?<=[.!?…])\s+/)[0]||t);if(f.length>150)f=f.slice(0,148)+'…';return f};
const quien=b=>titulo(b.p.join(' y '))+(b.a?' ('+b.a+')':'');
export function parseGuion(texto){
  const T=String(texto||''),L=T.replace(/\r/g,'').split('\n');
  const explicito=/·\s*Acto\s+(?:IV|III|II|I|\d)\s*·\s*pág/i.test(T)||/^\s*FIN DEL ACTO/im.test(T);
  const esc_=[],conocidos=new Set();let acto=1,actoPag=1,minActo=1,lastN=0,sc=null,bl=null,depth=0,intro=false,espTit=false,letra=false;
  const abre=(k,n,tit,esp)=>{
    if(explicito)acto=Math.max(acto,actoPag,minActo);
    sc={k:acto+'.'+k,acto,num:n,titulo:tit||'',amb:'',bloques:[]};if(esp)sc.esp=esp;esc_.push(sc);bl=null;intro=true;espTit=!tit;letra=false};
  for(const raw of L){
    let s=raw.trim();if(!s)continue;
    const mp=s.match(/·\s*Acto\s+(IV|III|II|I|\d)\s*·\s*pág\.?\s*\d+\s*$/i);
    if(mp){actoPag=Math.max(actoPag,romano(mp[1]));continue}
    if(PAGINA.test(s))continue;
    if(depth===0){
      let m;
      if((m=s.match(/^FIN DEL ACTO\s+(IV|III|II|I|\d)\b/i))){minActo=Math.max(minActo,romano(m[1])+1);sc=null;bl=null;letra=false;continue}
      if((m=s.match(/^ACTO\s+(IV|III|II|I|\d)\s*$/i))&&!sc){minActo=Math.max(minActo,romano(m[1]));continue}
      if((m=s.match(/^ESCENA\s+(\d+)\b\s*(.*)$/i))&&/^ESCENA/.test(s)){
        const n=+m[1];if(!explicito&&sc&&n<=lastN)acto++;lastN=n;abre(String(n),String(n),m[2].trim());continue}
      if(/^REPARTO$/.test(s)||/^FIN (DEL|del)\b/.test(s)){sc=null;bl=null;letra=false;continue}
      if(ESPECIAL[s]){const lab=ESPECIAL[s];if(!explicito&&lab==='Apertura'&&esc_.length)acto++;if(lab==='Apertura')lastN=0;abre(lab==='Apertura'&&!explicito?'0':lab,lab,'',lab);continue}
      if(!sc)continue;
      if(espTit&&intro){sc.titulo=s;espTit=false;continue}
      if(/^(FIN\b|ACTO\s+[IVX\d]+\s*$)/.test(s))continue;
      if(s==='♪'){bl={t:'l',x:''};sc.bloques.push(bl);letra=true;intro=false;continue}
      if(letra){
        const dir=s.startsWith('(')&&/[A-ZÁÉÍÓÚÑÀÈÌÒÙÂÊÎÔÛÇÏË]{3,}/.test(s);
        const sp0=s.match(SPK);const conoce=sp0&&sp0[1].split(/,\s*| y /).some(x=>conocidos.has(norm(x)));
        if(dir||conoce)letra=false;
        else{if(bl&&bl.t==='l')bl.x+=(bl.x?' ':'')+s;continue}
      }
      const sp=s.match(SPK);
      if(sp&&!SKIP.test(sp[1])&&sp[1].replace(/[^A-ZÁÉÍÓÚÑÜÀÈÌÒÙÂÊÎÔÛÇÏË]/g,'').length>=2){
        const nombres=sp[1].split(/,\s*| y /).map(x=>x.trim()).filter(Boolean);
        const grupos=(sp[2].match(/\([^)]*\)/g)||[]).map(g=>g.slice(1,-1).trim());
        let actor='';const ac=[];
        grupos.forEach(g=>{if(/^[A-ZÁÉÍÓÚÑÀÈÌÒÙÂÊÎÔÛÇÏË][^\s]*(\s[A-ZÁÉÍÓÚÑÀÈÌÒÙÂÊÎÔÛÇÏË]?[\w.\/ ]*)?$/.test(g)&&g.length<=26&&!/^por asignar$/i.test(g)&&!/\b(a la vez|voz|mímica)\b/i.test(g))actor=g;else if(!/^por asignar$/i.test(g))ac.push(g)});
        bl={t:'h',p:nombres.map(titulo),a:actor,ac:ac.join('; '),x:''};sc.bloques.push(bl);intro=false;nombres.forEach(x=>conocidos.add(norm(x)));
        depth+=(sp[2].match(/\(/g)||[]).length-(sp[2].match(/\)/g)||[]).length;continue}
      if(s.startsWith('(')){
        const cierra=s.match(/^\([^)]*\)\s*(\S.*)$/);
        if(bl&&bl.t==='h'&&cierra){bl.x+=(bl.x?' ':'')+s}
        else{bl={t:'a',x:s};sc.bloques.push(bl);intro=false}
        depth+=(s.match(/\(/g)||[]).length-(s.match(/\)/g)||[]).length;if(depth<0)depth=0;continue}
      if(/^(♪|Intérpretes|Acción escénica|Inicio:|Final:|Paso a lo hablado)/.test(s)){
        if(bl&&bl.t==='m'&&!/^♪/.test(s))bl.x+=' '+s;else{bl={t:'m',x:s};sc.bloques.push(bl)}intro=false;continue}
      if(intro||!bl){sc.amb+=(sc.amb?' ':'')+s;continue}
      bl.x+=(bl.x?' ':'')+s;
    }else{
      if(!sc)continue;
      if(bl)bl.x+=(bl.x?' ':'')+s;else sc.amb+=(sc.amb?' ':'')+s;
    }
    depth+=(s.match(/\(/g)||[]).length-(s.match(/\)/g)||[]).length;if(depth<0)depth=0;
  }
  const out=esc_.filter(e=>e.bloques.length||e.titulo);
  {const cnt={};
   out.forEach(e=>e.bloques.forEach(b=>{if(b.t==='h'&&b.p.length===1){const k=b.p[0];(cnt[k]=cnt[k]||{});const a=b.a;if(a)cnt[k][a]=(cnt[k][a]||0)+1}}));
   const mejor={};Object.keys(cnt).forEach(k=>{const e=Object.entries(cnt[k]).sort((a,b)=>b[1]-a[1]);if(e.length)mejor[k]=e[0][0]});
   out.forEach(e=>e.bloques.forEach(b=>{if(b.t==='h'&&b.p.length===1&&b.a&&mejor[b.p[0]]&&b.a!==mejor[b.p[0]]){b.ac=(b.ac?b.ac+'; ':'')+b.a;b.a=mejor[b.p[0]]}}))}
  out.forEach(e=>{
    const hs=e.bloques.filter(b=>b.t==='h'),nums=numerosDeEscena(e);
    e.cuenta=!e.esp||hs.length>=10||nums.length>0;
    if(hs.length){e.pin=quien(hs[0])+': «'+primera(hs[0].x)+'»';
      const u=hs[hs.length-1],cola=e.bloques[e.bloques.length-1],tx=cola?cola.x:'',cue=/OSCURO TOTAL/i.test(tx)?'Oscuro total':/OSCURO/i.test(tx)?'Oscuro':/TEL[ÓO]N/i.test(tx)?'Telón':'';
      e.pout=quien(u)+': «'+frase(u.x)+'»'+(cue?' → '+cue:'')}
    e.nums=nums;
    const w={};hs.forEach(b=>b.p.forEach(n=>{w[n]=(w[n]||0)+palabras(b.x)}));e.hablan=w;
  });
  return {v:3,generado:new Date().toISOString(),escenas:out};
}
/* Frase tras la que entra la pista: quién la dice y cómo acaba */
function preDe(b,h){
  if(!b)return '';
  if(b.t==='h')return quien(b)+': «'+frase(b.x)+'»';
  if(h){const t=String(b.x||'').replace(/\s+/g,' ').replace(/^\(|\)$/g,'').trim();return quien(h)+': «'+frase(h.x)+'» y luego la acción: '+(t.length>70?t.slice(0,68)+'…':t)}
  const t=String(b.x||'').replace(/\s+/g,' ').trim();return 'Acción: '+(t.length>140?t.slice(0,138)+'…':t);
}
/* Números musicales de una escena: cada «♪ NÚMERO MUSICAL: …» con su acción escénica */
function numerosDeEscena(e){
  const L=[];let cur=null,ult=null,ultH=null;
  e.bloques.forEach(b=>{
    if(b.t==='m'&&/^♪\s*N[ÚU]MERO MUSICAL/i.test(b.x)){cur={x:b.x.replace(/^♪\s*N[ÚU]MERO MUSICAL:?\s*/i,''),pre:ult,preH:ultH};L.push(cur)}
    else if(b.t==='m'&&cur){cur.x+=' '+b.x}
    else{cur=null;if(b.t==='h'||b.t==='a')ult=b;if(b.t==='h')ultH=b}});
  return L.map(n=>{
    const x=n.x.replace(/\s+/g,' ').trim();
    const iI=x.search(/\s(Intérpretes?|Interpretada|Acción escénica|Inicio:|Versión)\b/);
    let cab=(iI<0?x.slice(0,90):x.slice(0,iI)).trim(),tit=cab,ver='';
    const q=cab.match(/^[«"]([^»"]+)[»"]\s*(.*)$/);
    if(q){tit=q[1].trim();ver=q[2].trim()}
    else{const pm=cab.match(/^(.*?)\s*(\(.*)$/);if(pm){tit=pm[1].trim();ver=pm[2].trim()}}
    ver=ver.replace(/^[·\-–\s]+/,'').replace(/^\(([^)]*)\)\s*/,'$1 ').trim().replace(/\s*·?\s*CIERRE DEL$/i,' · cierre del acto');
    const mi=x.match(/Intérpretes?:\s*(.*?)(?=\s+(?:Acción escénica|Versión|Inicio:|Original|Pista)\b|$)/i);
    const interp=(mi?mi[1]:'').replace(/\s+/g,' ').trim().replace(/[.\s]+$/,'');
    const cab2=(x.slice(0,iI<0?0:iI)+' '+(mi?mi[1]:'')).toLowerCase();
    const como=/en directo/.test(cab2)?'directo':/playback/.test(cab2)?'playback':/instrumental|pista/.test(cab2)?'pista':/a cappella/.test(cab2)?'acapella':'';
    const tipo=GRUPO.test(interp)?'baile':'vocal';
    return {titulo:tit.replace(/[.\s]+$/,''),version:ver.slice(0,60),como,tipo,interp,entra:preDe(n.pre,n.preH),accion:(x.match(/Acción escénica[^:]*:\s*(.*)$/i)||['',''])[1].slice(0,600)};
  });
}
const VER=3,MEMO_G=new Map();
/* Si el análisis guardado es de una versión anterior del lector, se rehace al vuelo desde el texto */
export const guionDe=p=>{const g=DB.guiones.find(q=>q.proyecto_id===p.id);if(!g||!g.texto||(g.datos&&g.datos.v===VER))return g;const k=g.id+'|'+g.texto.length;if(!MEMO_G.has(k))MEMO_G.set(k,parseGuion(g.texto));g.datos=MEMO_G.get(k);return g};
/* ---------- peso de cada personaje ---------- */
export function pesoGuion(datos){
  const m={};let tot=0;
  (datos.escenas||[]).forEach(e=>e.bloques.forEach(b=>{if(b.t!=='h')return;const w=palabras(b.x);
    b.p.forEach(n=>{const r=m[n]||(m[n]={nombre:n,int:0,pal:0,esc:new Set(),actores:new Set()});r.int++;r.pal+=w;r.esc.add(e.k);if(b.a)r.actores.add(b.a);tot+=w})}));
  const L=Object.values(m).map(r=>({nombre:r.nombre,int:r.int,pal:r.pal,esc:r.esc.size,actores:[...r.actores],pct:tot?100*r.pal/tot:0}));
  return {tot,lista:L.sort((a,b)=>b.pal-a.pal)};
}
const NO_PJ=/^(TODOS|CORO|ENSAMBLE|CLIENTES|PIRATAS|PERIODISTAS|INVITADOS|GUARDIAS|ESTUDIANTES)$/i;
const baileDe=e=>{for(const b of e.bloques){const m=b.t==='m'&&b.x.match(/N[ÚU]MERO MUSICAL:\s*[«"]([^»"]+)[»"]/i);if(m)return m[1].trim()}return ''};
export const escFaltan=(p,datos)=>{const ya=new Set(escenasDe(p).map(e=>(e.acto||1)+'|'+String(e.num||'')));return datos.escenas.filter(e=>!ya.has(e.acto+'|'+(e.num==='Apertura'?'0':e.num)))};
let _memo=null;
// Peso (en % de todas las palabras del guion) de un personaje; si el nombre agrupa varios («Jane / Lonnie»), suma las partes
export function pesoPj(p,nombre){
  const g=guionDe(p);if(!g||!g.datos||!g.datos.escenas)return null;
  if(!_memo||_memo.id!==g.id||_memo.ref!==g.datos){_memo={id:g.id,ref:g.datos,m:new Map(pesoGuion(g.datos).lista.map(r=>[norm(r.nombre),r.pct]))}}
  const partes=String(nombre||'').split(/\s*\/\s*|\s+y\s+/).map(norm).filter(Boolean);let t=0,hay=false;
  partes.forEach(n=>{if(_memo.m.has(n)){t+=_memo.m.get(n);hay=true}});
  return hay?t:null;
}
export const colPeso=t=>`color-mix(in srgb,#3a9d6a ${Math.round(Math.max(0,Math.min(1,t))*100)}%,#ecdc94)`;
export function pesoMax(p){let m=0;personajesDe(p).forEach(x=>{const w=pesoPj(p,x.nombre);if(w>m)m=w});return m||1}
export const faltan=(p,datos)=>{const ya=new Set(personajesDe(p).map(x=>norm(x.nombre)));return pesoGuion(datos).lista.filter(r=>!NO_PJ.test(norm(r.nombre))&&!ya.has(norm(r.nombre)))};
/* ---------- PDF limpio del guion ---------- */
const CSS_GUI=`.gu h2{font-family:'Playfair Display',serif;font-size:19px;margin:20px 0 2px;color:#7a1f3d;break-after:avoid}.gu .meta{font-size:10.5px;color:#666;margin:0 0 8px}
.gu .ln{margin:7px 0;font-size:12.5px;line-height:1.45;break-inside:avoid}.gu .pj{font-weight:700;letter-spacing:.04em;font-size:11px;color:#241a22}.gu .ac{font-style:italic;color:#555}.gu .act{margin:8px 0;font-style:italic;color:#555;font-size:11.5px;line-height:1.4}
.gu .mus{margin:10px 0;padding:6px 10px;border-left:3px solid #c8a24a;background:#faf5e6;font-size:11px}.gu .ln small{color:#777;font-weight:400}`;
const conCursiva=t=>esc(t).replace(/\(([^()]*)\)/g,'<i class="ac">($1)</i>');
export function htmlGuion(p,datos){
  const sub=esc(p.nombre)+' · '+cursoTxt(p)+' · guion guardado';
  let acto=0;
  return `<style>${CSS_GUI}</style>`+pdfHdr('Guion · '+p.nombre,sub)+`<div class="gu">`+datos.escenas.map(e=>{
    let h='';if(e.acto!==acto){acto=e.acto;h+=`<h1 style="font-family:'Playfair Display',serif;font-size:26px;margin:22px 0 0">Acto ${acto===1?'I':acto===2?'II':acto}</h1>`}
    h+=`<h2>${e.esp?esc(e.esp):'Escena '+esc(e.num)}${e.titulo?' · '+esc(e.titulo):''}</h2>${e.amb?`<p class="meta">${esc(e.amb)}</p>`:''}`;
    return h+e.bloques.map(b=>b.t==='h'?`<div class="ln"><span class="pj">${esc(b.p.join(', ').toUpperCase())}</span>${b.a?` <small>(${esc(b.a)})</small>`:''}${b.ac?` <i class="ac">(${esc(b.ac)})</i>`:''}<br>${conCursiva(b.x)}</div>`:b.t==='m'?`<div class="mus">${esc(b.x)}</div>`:`<div class="act">${esc(b.x)}</div>`).join('')}).join('')+`</div>`;
}
/* ---------- pantalla «Guion» ---------- */

/* ---------- lectura de PDF (pdf.js desde la red; se guarda en el dispositivo la primera vez) ---------- */
const PDFJS='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/legacy/build/';   // versión «legacy»: funciona también en Safari
// Safari no sabe recorrer un ReadableStream con «for await»; se lo enseñamos antes de cargar el lector (en la página y en su worker)
const POLI='if(typeof ReadableStream!=="undefined"&&!ReadableStream.prototype[Symbol.asyncIterator]){ReadableStream.prototype[Symbol.asyncIterator]=async function*(){const r=this.getReader();try{for(;;){const{done,value}=await r.read();if(done)return;yield value}}finally{r.releaseLock()}};ReadableStream.prototype.values=ReadableStream.prototype[Symbol.asyncIterator]}\n';
let _pdfjs=null;
async function pdfjs(){
  if(_pdfjs)return _pdfjs;
  (0,eval)(POLI);
  const lib=await import(PDFJS+'pdf.min.mjs');
  try{const w=await (await fetch(PDFJS+'pdf.worker.min.mjs')).text();lib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([POLI+w],{type:'text/javascript'}))}
  catch(e){lib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs'}
  return _pdfjs=lib;
}
export async function textoPdf(buf){
  const lib=await pdfjs(),doc=await lib.getDocument({data:buf}).promise;let t='';
  for(let i=1;i<=doc.numPages;i++){
    const c=await (await doc.getPage(i)).getTextContent();
    for(const it of c.items){t+=it.str;if(it.hasEOL)t+='\n'}
    t+='\n';
  }
  return t;
}
const ROM={I:1,II:2,III:3,IV:4};
const actoDe=n=>{const m=/acto[\s_\-]*(iv|iii|ii|i|\d)/i.exec(n);if(!m)return 99;const v=m[1].toUpperCase();return ROM[v]||+v||99};
export const rutaArchivo=t=>/^\s*(\/Users\/|\/home\/|[A-Z]:\\|file:\/\/)\S+\.(pdf|docx?|txt)\s*$/im.test(String(t).split('\n')[0]||'')&&String(t).trim().split('\n').every(l=>/\.(pdf|docx?|txt)\s*$/i.test(l.trim()));
export function vGuion(p){
  const g=guionDe(p),d=g&&g.datos&&g.datos.escenas?g.datos:null;
  const caja=(titulo,btn)=>`<div class="gui-file"><label class="btn gold" style="cursor:pointer">Elegir PDF o texto<input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" multiple data-chg="guionfile" hidden></label><span class="muted" id="guifst">Elige los dos actos a la vez: la app los lee y los ordena.</span></div><form data-form="guionsave"><label>${titulo}<textarea name="texto" rows="9" placeholder="Pega aquí el guion tal como está en el documento: cada intervención empieza con el nombre del personaje en mayúsculas y, entre paréntesis, el actor."></textarea></label><div style="margin-top:10px"><button class="btn gold" type="submit">${btn}</button></div></form>`;
  if(!d)return `<div class="muted" style="margin-bottom:12px">Pega el guion como texto (los dos actos seguidos). La app lo analiza, saca las escenas, los personajes y cuánto habla cada uno, y lo guarda para tenerlo de cursos anteriores. No hace falta convertirlo a nada.</div>`+caja('Guion','Analizar y guardar');
  const w=pesoGuion(d),nInt=d.escenas.reduce((t,e)=>t+e.bloques.filter(b=>b.t==='h').length,0),fa=faltan(p,d),pjs=personajesDe(p);
  const ya=new Set(pjs.map(x=>norm(x.nombre)));
  const mxp=Math.max(1,...w.lista.filter(r=>!NO_PJ.test(norm(r.nombre))).map(r=>r.pct));
  const fila=r=>`<div class="lrow gui-r"><span class="gn">${esc(r.nombre)}${ya.has(norm(r.nombre))?'':' <small class="muted">sin personaje</small>'}</span><span class="gb"><i style="width:${Math.max(2,Math.min(100,r.pct*100/mxp)).toFixed(1)}%;--pwc:${colPeso(r.pct/mxp)}"></i></span><span class="gv"><b>${r.pct.toFixed(1)} %</b> <small>${r.pal} palabras · ${r.int} int. · ${r.esc} esc.</small></span></div>`;
  return `<div class="muted" style="margin-bottom:12px">Guion guardado: <b>${d.escenas.length}</b> escenas · <b>${nInt}</b> intervenciones · <b>${w.tot}</b> palabras. El peso de cada personaje se calcula con sus palabras; es una guía para decidir quién es principal o secundario.</div>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:14px"><button class="btn gold" data-act="guionpdf">PDF del guion</button><button class="btn" data-act="guionjson">Descargar JSON</button><button class="btn" data-act="guionsync">${escenasDe(p).length?'Actualizar la escaleta desde el guion':'Crear las escenas y canciones en la escaleta'}</button>${fa.length?`<button class="btn" data-act="guionpjs">Crear los ${fa.length} personajes que faltan</button>`:''}</div>
  <div class="sec-l"><span>Peso de cada personaje</span><small>${w.lista.length}</small></div><div class="lista">${w.lista.map(fila).join('')}</div>
  <details class="card noprint" style="margin-top:14px"><summary>Sustituir el guion por una versión nueva</summary><div style="margin-top:12px">${caja('Guion nuevo','Analizar y sustituir')}</div></details>
  <div style="margin-top:12px"><button class="btn bad" data-act="guionborrar">Borrar el guion guardado</button></div>`;
}
/* ---------- acciones ---------- */
export const A_GUI={
  guionpdf:()=>{const p=P(),g=guionDe(p);if(!g||!g.datos)return;pdfDoc('Guion - '+p.nombre,htmlGuion(p,g.datos))},
  guionjson:()=>{const p=P(),g=guionDe(p);if(!g||!g.datos)return;bajar(new Blob([JSON.stringify({proyecto:{nombre:p.nombre,curso:p.curso},...g.datos},null,1)],{type:'application/json'}),'guion-'+nombreArchivo(p.nombre)+'.json')},
  guionborrar:async()=>{const p=P(),g=guionDe(p);if(!g)return;if(!confirm('¿Borrar el guion guardado de «'+p.nombre+'»? El peso de los personajes dejará de calcularse hasta que lo vuelvas a pegar.'))return;if(await del('guiones',g.id))render()},
  guionpjs:async()=>{const p=P(),g=guionDe(p);if(!g||!g.datos)return;const f=faltan(p,g.datos);if(!f.length)return;let o=Math.max(0,...personajesDe(p).map(x=>x.orden||0));
    const rows=f.map(r=>({proyecto_id:p.id,nombre:titulo(r.nombre),tipo:r.pal===0?'extra':r.pct>=umbralProta(p)?'prota':'secundario',alumno_id:null,sustituto_id:null,micro:'',notas:r.actores.length?'Guion: '+r.actores.join(' / '):'',orden:++o}));
    if(await ins('personajes',rows)){toast(rows.length+' personajes creados. Revisa quién es principal o secundario en Reparto.');render()}}
};
export const C_GUI={
  guionfile:async el=>{
    const fs=[...el.files].sort((a,b)=>actoDe(a.name)-actoDe(b.name)),st=document.getElementById('guifst'),caja=el.closest('.gui-file')?.nextElementSibling?.querySelector('textarea');
    if(!fs.length||!caja)return;if(st)st.textContent='Leyendo '+fs.length+' archivo(s)…';
    try{
      let partes=[];
      for(const f of fs){
        const esPdf=/\.pdf$/i.test(f.name)||f.type==='application/pdf';
        if(st)st.textContent='Leyendo «'+f.name+'»…';
        partes.push(esPdf?await textoPdf(await f.arrayBuffer()):await f.text());
      }
      caja.value=partes.join('\n\n');el.value='';
      const n=parseGuion(caja.value).escenas.length;
      if(st)st.textContent=fs.length+' archivo(s) leídos'+(fs.length>1?' y ordenados':'')+' · '+n+' escenas encontradas. Pulsa «Analizar y guardar».';
    }catch(e){if(st)st.textContent='No he podido leer el PDF ('+(e&&e.message||'error')+'). Ábrelo, selecciona todo (⌘A), copia (⌘C) y pégalo en el cuadro.'}
  }
};
export const F_GUI={
  guionsave:async d=>{const p=P(),t=String(d.texto||'').trim();if(!t){toast('Pega primero el texto del guion');return}
    if(rutaArchivo(t)){toast('Eso es la ruta del archivo, no su texto. Usa el botón «Elegir PDF o texto».');return}
    const datos=parseGuion(t);if(!datos.escenas.length){toast('No he encontrado escenas. El texto debe tener líneas «ESCENA 1», «ESCENA 2»…');return}
    const g=guionDe(p),fila={texto:t,datos};
    const ok=g?await upd('guiones',g.id,fila):await ins('guiones',{proyecto_id:p.id,...fila});
    if(ok){toast('Guion guardado: '+datos.escenas.length+' escenas');render()}}
};
