import { DB } from './calculo.js';
import { esc, fail, hoy, ins, del, nomDe, ordAl, toast, uid, upd, view, P } from './datos.js';
export const simple=p=>!!p&&p.curso==='4ESO';
import { render } from './marco.js';
import { fd } from './hoy.js';
import { cursoTxt, pdfDoc, pdfHdr } from './pdf.js';
import { tarjetaRegi } from './regiduria.js';
import { urlSegura } from './produccion.js';
import { pesoPj, guionDe, colPeso, pesoMax } from './guion.js';
import { chipDe, ctlEns } from './planifica.js';
import { presMusical, nombrePres, textoPres, PRES_MUS } from './presentaciones.js';
import { estMapa, escenaCompleta, clsFila } from './estado.js';
import { durCampo, durChip, durCard, durEsc, fmtTot } from './duraciones.js';
import { vEnsayo, bannerCambios } from './ensayo.js';
import { vCanciones, vMicros } from './canciones.js';
import { vEscenografia, objDe, circulo, listaNombres, panelSug } from './escenografia.js';
/* ---------- Escaleta: escenas, cabina, reparto en escena, escenografía y cambios A/B (solo el jefe) ---------- */
export const TIPOS=[['escena','Escena'],['cancion','Canción'],['baile','Baile'],['orquesta','Orquesta'],['presentadores','Presentadores'],['descanso','Descanso']];
const TIPO_T=Object.fromEntries(TIPOS);
export const AUDIOS=['Orquesta en vivo','Pista','Canción (pista)','Oscuro','Sin audio'];
const nrm=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const nom1=a=>{const n=nomDe(a),i=n.indexOf(',');const x=i<0?n:n.slice(i+1).trim();return x.split(/\s+/)[0]||n};
const ape1=a=>{const n=nomDe(a),i=n.indexOf(',');return i<0?'':n.slice(0,i).trim().split(/\s+/)[0]||''};
/* Nombres repetidos dentro de un musical (sus alumnos y los extras que traiga de otro grupo): se añade la inicial del apellido,
   y una segunda letra si aun así coinciden (Alba H. / Alba L.; Inés Ga. / Inés Gi.) */
let _dis=null;
function disamb(){
  const k=DB.alumnos.length+'|'+DB.elenco.length+'|'+DB.alumnos.reduce((t,a)=>t+String(a.nombre||'').length,0);
  if(_dis&&_dis.k===k)return _dis.m;
  const m=new Map(),porId=new Map(DB.alumnos.map(a=>[a.id,a]));
  const ctx=new Map();
  DB.alumnos.forEach(a=>{(ctx.get(a.proyecto_id)||ctx.set(a.proyecto_id,new Set()).get(a.proyecto_id)).add(a.id)});
  DB.elenco.forEach(x=>{if(x.alumno_id&&porId.has(x.alumno_id)){(ctx.get(x.proyecto_id)||ctx.set(x.proyecto_id,new Set()).get(x.proyecto_id)).add(x.alumno_id)}});
  ctx.forEach(ids=>{const g=new Map();ids.forEach(id=>{const a=porId.get(id);if(!a)return;const n=nrm(nom1(a));(g.get(n)||g.set(n,[]).get(n)).push(a)});
    g.forEach(l=>{if(l.length<2)return;const ap=l.map(a=>nrm(ape1(a)));let kk=1;const max=Math.max(...ap.map(x=>x.length),1);
      for(;kk<max;kk++){if(new Set(ap.map(x=>x.slice(0,kk))).size===l.length)break}
      l.forEach(a=>m.set(a.id,Math.max(m.get(a.id)||0,kk)))})});
  _dis={k,m};return m;
}
export const corto=a=>{if(!a)return '';const x=nom1(a),k=a.id?disamb().get(a.id):0,ap=ape1(a);
  return k&&ap?x+' '+ap.slice(0,k).charAt(0).toUpperCase()+ap.slice(1,k).toLowerCase()+'.':x};
export const nomLargo=a=>{if(!a)return '';const n=nomDe(a),i=n.indexOf(',');return i<0?n:n.slice(i+1).trim()+' '+n.slice(0,i).trim()};
const ord=(a,b)=>(a.orden||0)-(b.orden||0);
export const escenasDe=p=>DB.escenas.filter(e=>e.proyecto_id===p.id).sort(ord);
export const itemsDe=(e,t)=>DB.items.filter(i=>i.escena_id===e.id&&(!t||i.tipo===t)).sort(ord);
export const elencoDe=(e,t)=>DB.elenco.filter(x=>x.escena_id===e.id&&x.tipo===t).sort(ord);
/* Los personajes van siempre de más a menos peso en el guion; los que no salen en él, al final */
export const personajesDe=p=>{const l=DB.personajes.filter(x=>x.proyecto_id===p.id),w=new Map(l.map(x=>[x.id,pesoPj(p,x.nombre)]));
  return l.sort((a,b)=>{const wa=w.get(a.id),wb=w.get(b.id);if(wa===null&&wb===null)return ord(a,b);if(wa===null)return 1;if(wb===null)return -1;return wb-wa||String(a.nombre).localeCompare(String(b.nombre),'es')})};
export const pctTxt=w=>w===null||w===undefined?'':(w>0&&w<0.1?'<0,1':w.toFixed(1).replace('.',','))+' %';
/* Principal o secundario según el peso en el guion y el límite que elige el profesor para cada musical */
export const umbralProta=p=>{const u=p&&p.reglas&&p.reglas.umbral_prota;return u===undefined||u===null||isNaN(+u)?3:+u};
export const tipoPj=(p,x)=>{if(x.tipo==='extra')return 'extra';const w=pesoPj(p,x.nombre);return w===null?(x.tipo==='prota'?'prota':'secundario'):(w>=umbralProta(p)?'prota':'secundario')};
export const TIPO_PJ={prota:'Principal',secundario:'Secundario',extra:'Extra'};
export const extrasDe=e=>DB.elenco.filter(x=>x.escena_id===e.id&&x.tipo==='extra').sort(ord);
export const exTxt=(e,full)=>{const por=new Map();extrasDe(e).forEach(x=>{const k=String(x.nota||'').trim();(por.get(k)||por.set(k,[]).get(k)).push(x)});
  return [...por].map(([k,l])=>{const n=l.filter(x=>!x.alumno_id).reduce((t,x)=>t+(+x.cantidad||1),0),nm=l.filter(x=>x.alumno_id).map(x=>{const a=alu(x.alumno_id);return a?(full?nomLargo(a):corto(a)):''}).filter(Boolean);
    const q=[...nm,...(n?[n+' sin nombre']:[])].join(', ');return (k?esc(k)+': ':'')+esc(q)}).join(' · ')};
export const nExtras=e=>extrasDe(e).reduce((t,x)=>t+(x.alumno_id?1:(+x.cantidad||1)),0);
export const tecnicosDe=p=>DB.tecnicos.filter(x=>x.proyecto_id===p.id).sort(ord);
const alu=id=>DB.alumnos.find(a=>a.id===id);
const pjDe=x=>DB.personajes.find(q=>q.id===x.personaje_id);
/* Micros: diademas D1, D2… (valor «1», «2») y de mano M1, M2… (valor «M1») */
export const esMano=v=>/^m\d+$/i.test(String(v||'').trim());
export const micEtq=v=>{v=String(v||'').trim();return /^\d+$/.test(v)?'D'+v:esMano(v)?'M'+v.slice(1):v};
export const micChip=v=>{if(!String(v||'').trim())return '';const n=parseInt(String(v).replace(/\D/g,''),10)||0,m=esMano(v);return `<span class="mc ${m?'m m'+(n?((n-1)%2)+1:0):'d d'+(n?((n-1)%5)+1:0)}">${esc(micEtq(v))}</span>`};
/* La frase que oye el técnico, con las últimas palabras en MAYÚSCULAS para reconocer el final */
export const enfasis=t=>{t=String(t||'');const a=t.indexOf('«'),b=t.lastIndexOf('»');if(a<0||b<a)return esc(t);
  const w=t.slice(a+1,b).split(/\s+/),k=Math.min(5,w.length),cab=w.slice(0,w.length-k).join(' '),col=w.slice(w.length-k).join(' ').toUpperCase();
  return esc(t.slice(0,a))+'«'+esc(cab)+(cab?' ':'')+'<b>'+esc(col)+'</b>»'+esc(t.slice(b+1))};
export const pistaHtml=(x,n)=>`<div class="pista"><b>PISTA ${n}:</b> ♪ ${esc(x.titulo)}${x.version?' ('+esc(x.version)+')':''}${comoDe(x)!=='playback'?' · <b>'+esc(comoTxt(x).toUpperCase())+'</b>'+(cantaTxt(x)?': '+esc(cantaTxt(x)):''):''}</div>${necesitaMic(x)?`<div class="pie"><span class="mut">micros:</span> ${esc(necesitaMic(x))}</div>`:''}<div class="pie"><span class="mut">entra tras:</span> ${x.entra?enfasis(x.entra):'<span class="mut">el comienzo de la escena</span>'}</div>`;
/* Cómo suena cada número. Playback es lo normal; lo demás se elige */
export const COMO=[['playback','Playback (la pista suena y mueven los labios)'],['karaoke','Karaoke (canta en directo sobre la pista)'],['coro_karaoke','Coro con karaoke'],['coro_orquesta','Coro con orquesta'],['orquesta','Orquesta (instrumental)'],['acapella','A cappella']];
const COMO_S={playback:'Playback',karaoke:'Karaoke',coro_karaoke:'Coro con karaoke',coro_orquesta:'Coro con orquesta',orquesta:'Orquesta',acapella:'A cappella',directo:'En directo (sin concretar)'};
export const comoDe=x=>{const c=(x&&x.como)||'';return c===''||c==='pista'?'playback':c};
export const comoTxt=x=>COMO_S[comoDe(x)]||comoDe(x);
export const cantaTxt=(x,full)=>[...(x.cantan||[]).map(id=>alu(id)).filter(Boolean).map(a=>full?nomLargo(a):corto(a)),...String(x.invitados||'').split(/\s*[,;]\s*/).filter(Boolean).map(t=>t+' (invitada/o)')].join(', ');
export const necesitaMic=x=>{const c=comoDe(x);return c==='karaoke'?'micro de mano para el solista':c==='coro_karaoke'||c==='coro_orquesta'?'micros de ambiente para el coro':''};
export const microDe=x=>x.micro||(pjDe(x)||{}).micro||'';
export const actorDe=(x,sus)=>{const pj=pjDe(x);if(!pj)return alu(x.alumno_id);return alu(sus&&pj.sustituto_id?pj.sustituto_id:pj.alumno_id)||alu(pj.alumno_id)};
/* Equipos A y B: se alternan a la vez. El equipo que coloca una escena es el que la retira después. */
export function cambiosDe(p){return escenasDe(p).filter(e=>e.tipo==='escena'||itemsDe(e).length).map((e,i)=>({e,eq:e.equipo||(i%2?'B':'A')}))}
const tipoOpts=cur=>TIPOS.map(([k,l])=>`<option value="${k}" ${k===cur?'selected':''}>${l}</option>`).join('');
/** El Prólogo es la escena 0 (no cuenta como escena numerada, pero se lee con su número) */
export const esPrologo=e=>e.cuenta===false&&/^pr[oó]logo$/i.test(String(e.especial||'').trim());
export const etq=e=>{if(esPrologo(e))return '0';const n=e.cuenta===false?'':String(e.num||'');return e.especial?(n?n+' · ':'')+e.especial:n};
export const nomEsc=e=>{const t=etq(e);return (t?t+(e.especial?' · ':'. '):'')+(e.nombre||'(sin nombre)')};
/* Micros: se configuran por musical (reglas.micros). En 4º ESO están apagados por defecto. */
export const microsCfg=p=>{const m=(p&&p.reglas&&p.reglas.micros)||{};return {on:m.on===undefined?!simple(p):!!m.on,dia:+m.dia>0?+m.dia:5,mano:m.mano===undefined?2:+m.mano}};
export const microsOn=p=>microsCfg(p).on;
/* Canciones: una fila por aparición, numeradas 1..N en el orden de la escaleta */
export const numerosDe=p=>{const pos=new Map(escenasDe(p).map((e,i)=>[e.id,i]));return DB.numeros.filter(x=>x.proyecto_id===p.id&&pos.has(x.escena_id)).sort((a,b)=>pos.get(a.escena_id)-pos.get(b.escena_id)||(a.orden||0)-(b.orden||0)).map((x,i)=>Object.assign(x,{n:i+1}))};
const microsRep=e=>{const m={};elencoDe(e,'actua').forEach(x=>{const v=String(microDe(x)).trim();if(v)m[v]=(m[v]||0)+1});return Object.keys(m).filter(k=>m[k]>1)};
/* ---------- pestaña Escaleta ---------- */
export function vEscaleta(p){
  const ss=escenasDe(p),EQ=new Map(cambiosDe(p).map(c=>[c.e.id,c.eq])),EM=estMapa(p);
  const nuevo=`<details class="card noprint" ${ss.length?'':'open'}><summary>Añadir una escena</summary><form data-form="escnueva" style="margin-top:12px"><div class="fg"><label>Nombre<input name="nombre" required placeholder="Casa Wormwood"></label><label>Número<input name="num" placeholder="2a" maxlength="6"></label><label>Acto<select name="acto"><option value="1">Acto 1</option><option value="2" ${ss.length&&ss[ss.length-1].acto===2?'selected':''}>Acto 2</option></select></label><label>Tipo<select name="tipo">${tipoOpts('escena')}</select></label></div><div><button class="btn gold" type="submit">Añadir</button></div></form></details>
  <details class="card noprint"><summary>Pegar varias escenas de golpe</summary><form data-form="escvarias" style="margin-top:12px"><div class="muted" style="margin-bottom:8px">Una por línea. Si empieza por un número («2a Casa Wormwood»), se usa como número de escena.</div><label>Escenas<textarea name="lista" rows="6" placeholder="1 Mágico&#10;2a Casa Wormwood&#10;2b Normas"></textarea></label><div class="fg" style="margin-top:8px"><label>Acto<select name="acto"><option value="1">Acto 1</option><option value="2">Acto 2</option></select></label></div><div style="margin-top:10px"><button class="btn gold" type="submit">Crear escenas</button></div></form></details>`;
  const sub=['can','mic','obj','ens'].includes(view.escSub)?view.escSub:'esc',nc=numerosDe(p).length;
  const sw=`<div class="seg noprint" style="margin:0 0 12px;max-width:680px">${[['esc','Escenas',ss.length],['can','Canciones',nc],['obj','Escenografía',null],['mic','Micros',null],['ens','Ensayo',null]].map(([k,l,n])=>`<button class="${sub===k?'on':''}" data-act="escsub" data-v="${k}">${l}${n!==null?` <small>${n}</small>`:''}</button>`).join('')}</div>`;
  if(sub==='can')return sw+vCanciones(p);
  if(sub==='mic')return sw+vMicros(p);
  if(sub==='obj')return sw+vEscenografia(p);
  if(sub==='ens')return sw+vEnsayo(p);
  const acc=ss.length?`<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">${guionDe(p)?'<button class="btn" data-act="guionsync">Actualizar desde el guion</button>':''}<button class="btn" data-act="renumera">Renumerar</button><button class="btn" data-act="funabre">Modo función</button></div>`:'';
  if(!ss.length)return sw+`<div class="card"><b>Todavía no hay escenas.</b><p class="muted">${guionDe(p)?'Tienes el guion guardado: pulsa «Actualizar desde el guion» y se crean solas. También puedes añadirlas a mano.':'Añade las escenas de tu musical.'} Después abres cada una para rellenar sonido, luces, micros, reparto, baile, escenografía y vestuario.</p></div>${guionDe(p)?'<div class="row noprint" style="margin-bottom:12px"><button class="btn gold" data-act="guionsync">Crear las escenas desde el guion</button></div>':''}`+nuevo;
  const grupos=[];ss.forEach(e=>{const g=grupos[grupos.length-1];if(g&&g.acto===e.acto)g.l.push(e);else grupos.push({acto:e.acto,l:[e]})});
  const pos=new Map(ss.map((e,i)=>[e.id,i]));
  const cont=ss.filter(e=>e.cuenta!==false).length;
  return sw+acc+durCard(p)+`<div class="cab-lista"><div><b>${cont}</b> <span class="muted">${cont===1?'escena':'escenas'}${ss.length>cont?' · '+(ss.length-cont)+' breve'+(ss.length-cont>1?'s':'')+' sin numerar':''}</span></div></div>`+bannerCambios(p)+
    `<div class="actos">${grupos.map((g,gi)=>{
      const R=presMusical(p),ult=grupos[grupos.length-1].acto,de=pos=>R.filter(x=>Math.min(PRES_MUS[x.clave][1],ult)===g.acto&&PRES_MUS[x.clave][2]===pos).map(x=>filaPres(p,x,EM)).join('');
      return `<section class="acto-c">${gi?`<div class="descanso">Descanso</div>`:''}<div class="sec-l"><span>Acto ${g.acto===1?'I':g.acto===2?'II':g.acto}</span><small>${g.l.length}${(()=>{const t=g.l.reduce((a,e)=>a+durEsc(p,e).tot,0)+R.filter(x=>Math.min(PRES_MUS[x.clave][1],ult)===g.acto).reduce((a,x)=>a+(+x.duracion||0),0);return t?' · ⏱ '+fmtTot(t):''})()}</small></div><div class="lista esc-l">${de(0)}${g.l.map(e=>filaEsc(p,e,pos.get(e.id),ss.length,EQ,EM)).join('')}${de(1)}</div></section>`}).join('')}</div>`+nuevo;
}
/** Presentación del musical (presentadores): se ensaya como una escena más */
function filaPres(p,x,EM){
  const open=view.presOpen===x.id,ok=EM.get('r:'+x.id)==='pulida';
  return `<div class="esc pres ${open?'open':''} ${clsFila(EM,'r:'+x.id)}"><button type="button" class="esc-h" data-act="presabre" data-id="${x.id}" aria-expanded="${open}"><span class="nb">🎤</span><span class="en"><b>${esc(nombrePres(x))}</b><small>${esc(textoPres(x))}</small></span>${durChip(x.duracion)}${chipDe(p,'presentaciones',x)}</button>${open?`<div class="esc-b">${durCampo('presentaciones',x)}${ctlEns(p,'presentaciones',x)}</div>`:''}</div>`;
}
function filaEsc(p,e,i,tot,EQ,EM){
  const open=view.escOpen===e.id,n=elencoDe(e,'actua').length,nums=DB.numeros.filter(x=>x.escena_id===e.id),nm=nums.length,ok=EM.get('e:'+e.id)==='pulida',todo=e.tipo!=='descanso'&&escenaCompleta(p,e,EM),sub=[e.especial||'',e.especial?'':(TIPO_T[e.tipo]||''),e.lugar].filter(Boolean).join(' · ');
  const eq=simple(p)?null:EQ.get(e.id);
  return `<div class="esc ${open?'open':''} ${clsFila(EM,'e:'+e.id)}" id="esc-${e.id}"><button type="button" class="esc-h" data-act="escabre" data-id="${e.id}" data-esc-h="${e.id}" aria-expanded="${open}"><span class="nb">${esc(esPrologo(e)?'0':e.cuenta===false?'·':(e.num||'·'))}</span><span class="en"><b>${esc(e.nombre||'(sin nombre)')}</b><small>${esc(sub)||'&nbsp;'}</small></span>${todo?'<span class="tick" title="Pulida, con su baile pulido y su escenografía conseguida">✓</span>':''}${chipDe(p,'escenas',e)}${n?`<span class="chip">${n} en escena</span>`:''}${e.tipo==='descanso'?'':durChip(durEsc(p,e).tot)}${nm?`<span class="chip lnk" role="link" tabindex="0" data-act="numir" data-id="${nums[0].id}" title="Ir a la canción">♪ ${nm}</span>`:''}${eq?`<span class="chip eq-${eq}" title="Equipo que coloca esta escena">Eq. ${eq}</span>`:''}<i class="chev" aria-hidden="true">›</i></button>${e.cancion_url?`<a class="esc-song" href="${esc(urlSegura(e.cancion_url))}" target="_blank" rel="noopener noreferrer" title="Abrir la canción" aria-label="Abrir la canción de ${esc(e.nombre||'la escena')}">♪ Canción</a>`:''}${open?cuerpo(p,e,i,tot,EQ):''}</div>`;
}
const inp=(e,f,lab,ph='',lst='')=>`<label>${lab}<input value="${esc(e[f]||'')}" data-chg="escf" data-id="${e.id}" data-f="${f}"${ph?` placeholder="${esc(ph)}"`:''}${lst?` list="${lst}"`:''}></label>`;
const txa=(e,f,lab,ph='',rows=2)=>`<label>${lab}<textarea rows="${rows}" data-chg="escf" data-id="${e.id}" data-f="${f}"${ph?` placeholder="${esc(ph)}"`:''}>${esc(e[f]||'')}</textarea></label>`;
function cuerpo(p,e,i,tot,EQ){
  const sim=simple(p),al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl),pjs=personajesDe(p),tcs=tecnicosDe(p),rep=microsOn(p)?microsRep(e):[],eq=sim?null:EQ.get(e.id);
  const optsAdd=(k,usados)=>`<select data-chg="escadd" data-id="${e.id}" data-k="${k}" aria-label="Añadir"><option value="">＋ Añadir…</option>${k==='actua'&&pjs.length?`<optgroup label="Personajes">${pjs.filter(x=>!usados.has('p:'+x.id)).map(x=>`<option value="p:${x.id}">${esc(x.nombre)}${alu(x.alumno_id)?' · '+esc(corto(alu(x.alumno_id))):''}</option>`).join('')}</optgroup>`:''}<optgroup label="Alumnado">${al.filter(a=>!usados.has('a:'+a.id)).map(a=>`<option value="a:${a.id}">${esc(nomLargo(a))}</option>`).join('')}</optgroup></select>`;
  const act=elencoDe(e,'actua'),bai=elencoDe(e,'baila');
  const usadosA=new Set(act.map(x=>x.personaje_id?'p:'+x.personaje_id:'a:'+x.alumno_id)),usadosB=new Set(bai.map(x=>'a:'+x.alumno_id));
  const filaA=x=>{const pj=pjDe(x),a=actorDe(x,false),su=pj&&alu(pj.sustituto_id),m=microDe(x),mal=m&&rep.includes(String(m).trim());
    return `<div class="erow"><div class="enom"><b>${esc(pj?pj.nombre:corto(a)||'(sin alumno)')}</b><small>${pj?esc(corto(a)||'sin actor asignado')+(su?' · sust. '+esc(corto(su)):''):'Alumnado'}</small></div>${!microsOn(p)?'':`<input class="mic ${mal?'mal':''}" data-chg="elmic" data-id="${x.id}" data-esc="${e.id}" value="${esc(x.micro||'')}" placeholder="${esc((pj&&pj.micro)||'micro')}" aria-label="Micro de ${esc(pj?pj.nombre:corto(a))}" inputmode="numeric">`}<button type="button" class="ib" data-act="eldel" data-id="${x.id}" aria-label="Quitar" title="Quitar">×</button></div>`};
  const filaB=x=>`<span class="chip bai">${esc(nomLargo(alu(x.alumno_id))||'(quitado)')}<button type="button" data-act="eldel" data-id="${x.id}" aria-label="Quitar">×</button></span>`;
  const items=t=>itemsDe(e,t).map(it=>{const o=objDe(it),nu=o?DB.items.filter(q=>q.objeto_id===o.id).length:0;return `<div class="erow">${circulo(o)}<div class="enom"><b>${esc(o?o.nombre:it.texto)}</b>${nu>1?`<small>sale en ${nu} escenas</small>`:''}</div><input class="mic" type="number" min="1" value="${it.cantidad||1}" data-chg="itemcant" data-id="${it.id}" aria-label="Cantidad" style="width:58px">${sim?'':`<select class="itc" data-chg="itemf" data-f="tecnico_id" data-id="${it.id}" aria-label="Técnico"><option value="">Sin asignar</option>${tcs.filter(tc=>!eq||tc.equipo===eq||tc.id===it.tecnico_id).map(tc=>`<option value="${tc.id}" ${tc.id===it.tecnico_id?'selected':''}>${tc.equipo} · ${esc(corto({nombre:tc.nombre})||tc.nombre)}</option>`).join('')}</select>`}<button type="button" class="ib" data-act="itemdel" data-id="${it.id}" aria-label="Quitar" title="Quitar">×</button></div>`}).join('');
  const addIt=(t,ph)=>`<form data-form="escitem" class="erow"><input type="hidden" name="escena" value="${e.id}"><input type="hidden" name="tipo" value="${t}"><input id="ni-${e.id}-${t}" name="texto" class="itx" list="objlist" autocomplete="off" placeholder="${ph}" required aria-label="${ph}"><button class="btn sm" type="submit">Añadir</button></form>${panelSug(e,t)}`;
  return `<div class="esc-b"><div class="fg">${inp(e,'num','Número','2a')}${inp(e,'nombre','Nombre')}<label>Acto<select data-chg="escf" data-id="${e.id}" data-f="acto"><option value="1" ${e.acto===1?'selected':''}>Acto 1</option><option value="2" ${e.acto===2?'selected':''}>Acto 2</option></select></label><label>Tipo<select data-chg="escf" data-id="${e.id}" data-f="tipo">${tipoOpts(e.tipo)}</select></label>${e.tipo==='descanso'?'':durCampo('escenas',e,'Duración de la escena, sin las canciones (min:seg)')}</div>
  <div class="fg">${inp(e,'especial','Etiqueta (Prólogo, Apertura, Epílogo…)','')}<label class="row" style="gap:8px;align-items:center"><input type="checkbox" data-chg="escf" data-id="${e.id}" data-f="cuenta" ${e.cuenta!==false?'checked':''}> Cuenta como escena numerada</label></div>
  ${sim?`<div class="fg">${inp(e,'lugar','Decorado o lugar','Salón Wormwood')}</div>`:`  <h4>Cabina</h4><div class="fg">${inp(e,'lugar','Decorado o lugar','Salón Wormwood')}${inp(e,'audio','Audio','Pista 2, orquesta en vivo, oscuro…','audios')}<datalist id="audios">${AUDIOS.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>${txa(e,'luces','Luces (una línea por cue)','Ámbar cálido 50 %')}${txa(e,'efectos','Efectos (una línea por cue)','Humo bajo tras «¡Nunca más!»')}${inp(e,'mic_mano','Micro de mano (A-B)','A: Sara')}${inp(e,'ambiente','Ambiente (coro)','Coro')}</div>
  <div class="fg">${txa(e,'pie_entrada','Pie de entrada (la frase que lo inicia)','…las historias siempre encuentran una forma de continuar.')}${txa(e,'pie_salida','Pie de salida (la frase con la que acaba)')}</div>`}
  <h4>Música</h4><div class="erow"><input class="itx" value="${esc(e.cancion_url||'')}" data-chg="escf" data-id="${e.id}" data-f="cancion_url" placeholder="Enlace a la canción (carpeta de Drive)" aria-label="Canción">${e.cancion_url?`<a class="btn sm gold" href="${esc(urlSegura(e.cancion_url))}" target="_blank" rel="noopener noreferrer">♪ Canción</a>`:''}</div>
  ${e.tipo==='descanso'?'':ctlEns(p,'escenas',e)}
  <h4>Reparto en escena${rep.length?` <span class="chip r">micro repetido: ${rep.map(esc).join(', ')}</span>`:''}</h4>${act.map(filaA).join('')||'<div class="muted">Nadie todavía.</div>'}<div class="erow">${optsAdd('actua',usadosA)}</div>
  ${extrasEsc(p,e)}<h4>Canciones de esta escena</h4>${(()=>{const L=numerosDe(p).filter(x=>x.escena_id===e.id);return L.length?L.map(x=>`<div class="erow"><div class="enom"><b>${x.n} · ${esc(x.titulo)}${x.version?' <small>('+esc(x.version)+')</small>':''}</b><small>${x.tipo==='vocal'?'Número vocal':'Baile'} · ${esc(comoTxt(x))}${(x.bailarines||[]).length?' · '+(x.bailarines||[]).length+' participan':''}</small></div><button type="button" class="btn sm" data-act="numir" data-id="${x.id}">Abrir</button></div>`).join(''):'<div class="muted">Ninguna todavía. Se crean desde el guion o en la vista Canciones.</div>'})()}
  ${(bai.length||e.baile_nombre)&&!DB.numeros.some(x=>x.escena_id===e.id)?`<h4>Baile (antiguo)</h4><div class="fg">${inp(e,'baile_nombre','Nombre del baile','Baile del colegio')}${inp(e,'baile_cancion','Título de la canción')}</div><div class="chips">${bai.map(filaB).join('')||'<span class="muted">Nadie en el baile todavía.</span>'}</div><div class="erow">${optsAdd('baila',usadosB)}</div>`:''}
  ${listaNombres(p)}<h4>Escenografía${eq?` <small class="muted">· la coloca el equipo ${eq}</small>`:''}</h4>${items('escenografia')}${addIt('escenografia','Añadir un elemento de escenografía')}
  <h4>Atrezo</h4>${items('atrezo')}${addIt('atrezo','Añadir atrezo')}
  <h4>Vestuario</h4>${items('vestuario')}${addIt('vestuario','Añadir una prenda o complemento')}
  <h4>Ideas de vestuario y notas</h4>${txa(e,'vestuario','Ideas de vestuario','Quién lleva qué, cambios rápidos…',3)}${txa(e,'notas','Notas de la escena','',2)}
  <div class="erow"><input class="itx" value="${esc(e.enlace||'')}" data-chg="escf" data-id="${e.id}" data-f="enlace" placeholder="Enlace al dibujo del decorado (Canva o Drive)" aria-label="Enlace del decorado">${e.enlace?`<a class="btn sm gold" href="${esc(urlSegura(e.enlace))}" target="_blank" rel="noopener noreferrer">Abrir ↗</a>`:''}</div>
  <div class="row" style="justify-content:space-between;margin-top:6px"><div class="row" style="gap:6px"><button class="btn sm" data-act="escmueve" data-id="${e.id}" data-d="-1" ${i===0?'disabled':''} aria-label="Subir">▲ Subir</button><button class="btn sm" data-act="escmueve" data-id="${e.id}" data-d="1" ${i===tot-1?'disabled':''} aria-label="Bajar">▼ Bajar</button></div><div class="row" style="gap:6px">${sim?'':`<label class="eqf">Equipo<select data-chg="escf" data-id="${e.id}" data-f="equipo" title="Quién coloca esta escena"><option value="">Automático</option><option value="A" ${e.equipo==='A'?'selected':''}>A</option><option value="B" ${e.equipo==='B'?'selected':''}>B</option></select></label>`}<button class="btn sm red" data-act="escdel" data-id="${e.id}">Eliminar</button></div></div></div>`;
}
const s_alta=(pjs,p)=>`<details class="card noprint" ${pjs.length?'':'open'}><summary>Añadir un personaje</summary><form data-form="pjnuevo" style="margin-top:12px"><div class="fg"><label>Personaje<input name="nombre" required placeholder="Matilda"></label><label>Tipo<select name="tipo"><option value="prota">Protagonista</option><option value="secundario">Secundario</option><option value="extra">Extra</option></select></label>${!microsOn(p)?'':'<label>Micro fijo (opcional)<input name="micro" inputmode="numeric" placeholder="1"></label>'}</div><div><button class="btn gold" type="submit">Añadir</button></div></form></details>
  <details class="card noprint"><summary>Pegar varios personajes de golpe</summary><form data-form="pjvarios" style="margin-top:12px"><label>Un personaje por línea<textarea name="lista" rows="5" placeholder="Matilda&#10;Miss Honey&#10;Srta. Trunchbull"></textarea></label><div style="margin-top:10px"><button class="btn gold" type="submit">Crear personajes</button></div></form></details>`;
/* Alumnos que se pueden elegir como extra: los de este musical y los de cualquier otro que ya tengas en la app */
export const optsAlumnos=(p,cur)=>{const ps=[p,...DB.proyectos.filter(q=>q.id!==p.id)];return ps.map(q=>{const l=DB.alumnos.filter(a=>a.proyecto_id===q.id).sort(ordAl);return l.length?`<optgroup label="${esc(q.nombre)}">${l.map(a=>`<option value="${a.id}" ${a.id===cur?'selected':''}>${esc(nomLargo(a))}</option>`).join('')}</optgroup>`:''}).join('')};
const filaEx=(p,x)=>`<div class="erow"><select class="itc" data-chg="exf" data-f="alumno_id" data-id="${x.id}" aria-label="Alumno"><option value="">Sin nombre todavía</option>${optsAlumnos(p,x.alumno_id)}</select>${x.alumno_id?'':`<input class="mic" type="number" min="1" value="${+x.cantidad||1}" data-chg="exf" data-f="cantidad" data-id="${x.id}" aria-label="Cuántos">`}<input class="itx" value="${esc(x.nota||'')}" data-chg="exf" data-f="nota" data-id="${x.id}" placeholder="soldados, gente del mercado… (para el vestuario)" aria-label="Qué hacen o cómo van"><button type="button" class="ib" data-act="eldel" data-id="${x.id}" aria-label="Quitar" title="Quitar">×</button></div>`;
export const extrasEsc=(p,e)=>`<h4>Extras${nExtras(e)?` <small class="muted">· ${nExtras(e)}</small>`:''}</h4>${extrasDe(e).map(x=>filaEx(p,x)).join('')||'<div class="muted">Ninguno.</div>'}<div class="erow"><button type="button" class="btn sm" data-act="exadd" data-id="${e.id}">+ Añadir extras</button></div>`;
/* Reparto: extras de todo el musical, escena a escena */
export function vExtras(p){
  const ss=escenasDe(p).filter(e=>extrasDe(e).length);
  const lista=ss.map(e=>`<div class="sec-l"><span>${esc(nomEsc(e))}</span><small>${nExtras(e)}</small></div>${extrasDe(e).map(x=>filaEx(p,x)).join('')}`).join('');
  return `<h3 style="margin:22px 0 4px">Extras</h3><div class="muted" style="font-size:12.5px;margin-bottom:8px">Actores que no hablan pero están en escena y van vestidos para ella. Pueden ser alumnos de este grupo (aunque ya tengan un papel) o de otro musical que ya esté en la app, o solo un número («5 extras») hasta que decidas quiénes.</div>${lista||'<div class="card muted">Todavía no hay extras en ninguna escena.</div>'}
  <form class="card noprint" data-form="exnuevo" style="margin-top:10px"><div class="fg"><label>Escena<select name="escena">${escenasDe(p).map(e=>`<option value="${e.id}">${esc(nomEsc(e))}</option>`).join('')}</select></label><label>Alumno<select name="alumno"><option value="">Sin nombre todavía</option>${optsAlumnos(p,'')}</select></label><label>Cuántos (si no pones nombre)<input name="cantidad" type="number" min="1" value="1"></label><label>Qué hacen<input name="nota" placeholder="soldados, gente del mercado…"></label></div><div><button class="btn gold" type="submit">Añadir extras</button></div></form>`;
}
/* ---------- pestaña Personajes ---------- */
export function vPersonajes(p){
  const pjs=personajesDe(p),al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl);
  const aOpts=cur=>`<option value="">—</option>`+al.map(a=>`<option value="${a.id}" ${a.id===cur?'selected':''}>${esc(nomLargo(a))}</option>`).join('');
  const f=x=>`<div class="lrow pjr"><input class="pjn" value="${esc(x.nombre)}" data-chg="pjf" data-f="nombre" data-id="${x.id}" aria-label="Personaje"><select data-chg="pjf" data-f="tipo" data-id="${x.id}" aria-label="Tipo">${pesoPj(p,x.nombre)!==null?`<option value="secundario" ${x.tipo!=='extra'?'selected':''}>${tipoPj(p,Object.assign({},x,{tipo:'x'}))==='prota'?'Principal (por peso)':'Secundario (por peso)'}</option><option value="extra" ${x.tipo==='extra'?'selected':''}>Extra</option>`:`<option value="prota" ${x.tipo==='prota'?'selected':''}>Principal</option><option value="secundario" ${x.tipo==='secundario'?'selected':''}>Secundario</option><option value="extra" ${x.tipo==='extra'?'selected':''}>Extra</option>`}</select>${(()=>{const w=pesoPj(p,x.nombre);return w===null?(guionDe(p)?'<span class="chip r" title="Este personaje no aparece en el guion cargado">no está en el guion</span>':''):`<span class="pjw" style="--pwc:${colPeso(w/pesoMax(p))}" title="Parte del texto del guion que dice este personaje">${pctTxt(w)}</span>`})()}<label class="pjs">Actor/actriz<select data-chg="pjf" data-f="alumno_id" data-id="${x.id}">${aOpts(x.alumno_id)}</select></label><label class="pjs">Sustituto/a<select data-chg="pjf" data-f="sustituto_id" data-id="${x.id}">${aOpts(x.sustituto_id)}</select></label>${!microsOn(p)?'':`<label class="pjm">Micro fijo<input class="mic" value="${esc(x.micro||'')}" data-chg="pjf" data-f="micro" data-id="${x.id}" inputmode="numeric" placeholder="—"></label>`}<button type="button" class="ib" data-act="pjdel" data-id="${x.id}" aria-label="Quitar" title="Quitar">×</button></div>`;
  return `${guionDe(p)?`<div class="row noprint" style="gap:8px;align-items:center;margin-bottom:10px"><label class="row" style="gap:8px;align-items:center">Principal a partir de <input class="mic" type="number" min="0" max="50" step="0.5" value="${umbralProta(p)}" data-chg="umbral" aria-label="Límite en %"> % del guion</label><span class="muted" style="font-size:12.5px">Los personajes con ese peso o más son principales; los demás, secundarios.</span></div>`:''}<div class="muted" style="margin-bottom:12px">Aquí defines los personajes, quién los hace y su sustituto (doble elenco).${!microsOn(p)?'':' Los protagonistas llevan siempre el mismo micro; los secundarios y extras pueden cambiar de micro en cada escena.'}</div>
  <div class="lista">${pjs.map(f).join('')||'<div class="vacia" style="padding:18px;text-align:center">Todavía no hay personajes.</div>'}</div>
  ${guionDe(p)?'<div class="muted" style="margin:12px 0">Los personajes salen del guion y van ordenados por su peso. Si cambias el guion, en la pestaña Guion pulsa «Crear los personajes que faltan».</div>':s_alta(pjs,p)}${vExtras(p)}`;
}
/* ---------- pestaña Técnicos ---------- */
export function vTecnicos(p){
  const ts=tecnicosDe(p),otros=DB.proyectos.filter(q=>q.id!==p.id&&DB.alumnos.some(a=>a.proyecto_id===q.id));
  const f=x=>`<div class="lrow"><input value="${esc(x.nombre)}" data-chg="tecf" data-f="nombre" data-id="${x.id}" aria-label="Nombre"><select data-chg="tecf" data-f="equipo" data-id="${x.id}" aria-label="Equipo" style="width:76px;flex:none"><option value="A" ${x.equipo==='A'?'selected':''}>A</option><option value="B" ${x.equipo==='B'?'selected':''}>B</option></select><button type="button" class="ib" data-act="tecdel" data-id="${x.id}" aria-label="Quitar" title="Quitar">×</button></div>`;
  const col=q=>{const l=ts.filter(x=>x.equipo===q);return `<div class="sec-l"><span>Equipo ${q}</span><small>${l.length}</small></div><div class="lista">${l.map(f).join('')||'<div class="vacia" style="padding:14px;text-align:center">Vacío</div>'}</div>`};
  return `<div class="muted" style="margin-bottom:12px">Dos equipos que se alternan a la vez: mientras uno <b>retira</b> la escena que acaba, el otro <b>coloca</b> la siguiente. El equipo que coloca una escena es el mismo que la retira después. Aquí apuntas quién está en cada equipo.</div>
  <div class="grid2">${col('A')}${col('B')}</div>
  <details class="card noprint" ${ts.length?'':'open'}><summary>Añadir un técnico</summary><form data-form="tecnuevo" style="margin-top:12px"><div class="fg"><label>Nombre<input name="nombre" required></label><label>Equipo<select name="equipo"><option>A</option><option>B</option></select></label></div><div><button class="btn gold" type="submit">Añadir</button></div></form></details>
  ${otros.length?`<details class="card noprint"><summary>Traer a los técnicos desde otro musical</summary><div class="muted" style="margin:10px 0">Copia a todo el alumnado de ese musical como técnicos, repartidos alternando A y B. Después cambias a quien quieras de equipo.</div><div class="row" style="gap:8px;flex-wrap:wrap"><select id="tecorig" style="max-width:340px">${otros.map(q=>`<option value="${q.id}">${esc(q.nombre)} (${DB.alumnos.filter(a=>a.proyecto_id===q.id).length})</option>`).join('')}</select><button class="btn gold" data-act="tecimp">Traer</button></div></details>`:''}`;
}
/* ---------- pestaña Documentos ---------- */
export function vDocs(p){
  const n=escenasDe(p).length,ca=cambiosDe(p).length,sim=simple(p);
  const dbl=personajesDe(p).some(x=>x.sustituto_id);
  return `<div class="muted" style="margin-bottom:12px">Se generan solos con lo que has escrito en la escaleta. ${n?'':'Primero añade escenas.'}</div>
  <div class="grid2"><div class="card"><h3 style="font-size:18px">Escaleta</h3><p class="muted">${sim?'Todas las escenas con su reparto, baile, escenografía, atrezo y vestuario.':'Todas las escenas con su audio, luces, reparto, baile, escenografía, atrezo y vestuario.'}</p><button class="btn gold" data-act="pdfesc" ${n?'':'disabled'}>Descargar PDF</button></div>
  <div class="card"><h3 style="font-size:18px">Dossier técnico</h3><p class="muted">Para el técnico de sonido y luces: resumen de necesidades (sirve para pedir presupuesto), escaleta con los pies de entrada y salida, plan de micros y canciones numeradas con su enlace.</p><button class="btn gold" data-act="pdfdossier" ${n?'':'disabled'}>Descargar PDF</button></div>
  ${sim?'':`<div class="card"><h3 style="font-size:18px">Cue sheet de cabina</h3><p class="muted">Una tabla por acto: audio, micros, luces y efectos, como la de cabina.</p>${dbl?`<label style="display:block;margin-bottom:10px">Reparto<select id="docdoble"><option value="tit">Elenco titular</option><option value="sus">Elenco de sustitutos</option></select></label>`:''}<button class="btn gold" data-act="pdfcue" ${n?'':'disabled'}>Descargar PDF</button></div>
  ${tarjetaRegi(n,dbl)}
  <div class="card"><h3 style="font-size:18px">Fichas de cambio de escena</h3><p class="muted">Una hoja por cambio (${ca?ca+1:0}): qué retira y qué coloca cada técnico, con su equipo.</p><button class="btn gold" data-act="pdfcamb" ${ca?'':'disabled'}>Descargar PDF</button></div>`}</div>`;
}
/* ---------- Técnicos en el Vico (4º ESO): equipo A o B de cada alumno ---------- */
export function vTecVico(p){
  const al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl),n=q=>al.filter(a=>a.equipo_vico===q).length,sin=al.filter(a=>!a.equipo_vico).length;
  const bach=DB.proyectos.find(q=>q.curso==='1BACH'&&q.estado==='activo');
  const f=a=>`<div class="lrow"><span style="flex:1;min-width:0;font-weight:600">${esc(nomLargo(a))}</span><select data-chg="alequipo" data-id="${a.id}" aria-label="Equipo de ${esc(corto(a))}" style="width:104px;flex:none"><option value="">Sin equipo</option><option value="A" ${a.equipo_vico==='A'?'selected':''}>Equipo A</option><option value="B" ${a.equipo_vico==='B'?'selected':''}>Equipo B</option></select></div>`;
  return `<div class="muted" style="margin-bottom:12px">Al final de curso, el alumnado de 4º ESO es el equipo técnico del musical de 1º Bachillerato en el Teatro Vico. Aquí apuntas quién va en el <b>equipo A</b> y quién en el <b>B</b>.</div>
  <div class="grid3" style="margin-bottom:12px"><div class="card" style="text-align:center;margin:0"><div class="big">${n('A')}</div><div class="muted">equipo A</div></div><div class="card" style="text-align:center;margin:0"><div class="big">${n('B')}</div><div class="muted">equipo B</div></div><div class="card" style="text-align:center;margin:0"><div class="big">${sin}</div><div class="muted">sin equipo</div></div></div>
  <div class="row noprint" style="margin-bottom:12px;gap:8px">${sin?`<button class="btn" data-act="tecauto">Repartir a los que faltan entre A y B</button>`:''}${bach&&al.some(a=>a.equipo_vico)?`<button class="btn gold" data-act="tecpasa" data-id="${bach.id}">Pasarlos a «${esc(bach.nombre)}»</button>`:''}</div>
  <div class="lista">${al.map(f).join('')||'<div class="vacia" style="padding:18px;text-align:center">Todavía no hay alumnado.</div>'}</div>`;
}
/* ---------- PDF ---------- */
const lineas=s=>esc(s).replace(/\n/g,'<br>');
export function htmlEscaleta(p){
  const ss=escenasDe(p);let acto=null;
  const filaD=(k,v)=>v?`<tr><td class="lb">${k}</td><td>${v}</td></tr>`:'';
  const cuerpo=ss.map(e=>{
    const act=elencoDe(e,'actua').map(x=>{const pj=pjDe(x),a=actorDe(x,false),m=microDe(x);return micChip(m)+esc(pj?pj.nombre:corto(a))+(pj&&a?` <span class="mut">(${esc(corto(a))})</span>`:'')+''}).join(', ');
    const bai=elencoDe(e,'baila').map(x=>esc(corto(alu(x.alumno_id)))).join(', ');
    const cq=i=>esc(i.texto)+((+i.cantidad||1)>1?' ×'+i.cantidad:''),dec=itemsDe(e,'escenografia').map(cq).join(' · '),atr=itemsDe(e,'atrezo').map(cq).join(' · ');
    let h='';if(acto!==null&&e.acto!==acto)h+=`<div class="descd">DESCANSO</div>`;if(e.acto!==acto){acto=e.acto;h+=`<h3>Acto ${acto===1?'I':acto===2?'II':acto}</h3>`}
    return h+`<div class="ev"><div class="evh"><span><span class="chip y">${esc(etq(e)||'·')}</span> ${esc(e.nombre)}</span><span class="mut">${esc(e.especial?'':TIPO_T[e.tipo]||'')}${e.lugar?' · '+esc(e.lugar):''}</span></div><table class="esct"><tbody>${filaD('Pie de entrada',lineas(e.pie_entrada))}${filaD('Pie de salida',lineas(e.pie_salida))}${filaD('Audio',esc(e.audio))}${filaD('Luces',lineas(e.luces))}${filaD('Efectos',esc(e.efectos).replace(/\n/g,'<br>'))}${filaD('Micro de mano',esc(e.mic_mano))}${filaD('Ambiente',esc(e.ambiente))}${filaD('Reparto',act)}${filaD('Extras',exTxt(e))}${filaD('Pistas',DB.numeros.filter(x=>x.escena_id===e.id).sort((a,b)=>(a.orden||0)-(b.orden||0)).map(x=>pistaHtml(x,(numerosDe(p).find(q=>q.id===x.id)||{}).n||'')+((x.bailarines||[]).length?'<div class="mut">'+(x.bailarines||[]).map(id=>esc(corto(alu(id)))).join(', ')+'</div>':'')).join(''))}${filaD('Baile',[e.baile_nombre,e.baile_cancion].filter(Boolean).map(esc).join(' · ')+(bai?(e.baile_nombre||e.baile_cancion?': ':'')+bai:''))}${filaD('Escenografía',dec)}${filaD('Atrezo',atr)}${filaD('Vestuario',[itemsDe(e,'vestuario').map(cq).join(' · '),lineas(e.vestuario)].filter(Boolean).join('<br>'))}${filaD('Notas',lineas(e.notas))}</tbody></table></div>`}).join('');
  return pdfHdr('Escaleta',`${esc(p.nombre)} · ${cursoTxt(p)}`)+(cuerpo||'<p class="mut">Todavía no hay escenas.</p>');
}
export function htmlCue(p,sus){
  const ss=escenasDe(p);let acto=null,h='';
  const micsDe=(e,mano)=>{const l=elencoDe(e,'actua').map(x=>({m:String(microDe(x)).trim(),n:corto(actorDe(x,sus))})).filter(x=>x.m&&esMano(x.m)===mano);l.sort((a,b)=>(parseFloat(a.m.replace(/\D/g,''))||99)-(parseFloat(b.m.replace(/\D/g,''))||99));return l.map(x=>`${micChip(x.m)}${esc(x.n||'?')}`).join('<br>')};const mics=e=>micsDe(e,false),manos=e=>micsDe(e,true);
  const filas=ss.map(e=>{let s='';if(e.acto!==acto){if(acto!==null)s+=`<tr class="desc"><td colspan="6">DESCANSO</td></tr>`;acto=e.acto;s+=`<tr class="acto"><td colspan="6">ACTO ${acto}</td></tr>`}
    const cs=DB.numeros.filter(x=>x.escena_id===e.id).sort((a,b)=>(a.orden||0)-(b.orden||0)).map(x=>pistaHtml(x,(numerosDe(p).find(q=>q.id===x.id)||{}).n||'')).join('');
    const au=[e.pie_entrada?`<div class="pie"><span class="mut">Entra:</span> ${lineas(e.pie_entrada)}</div>`:'',cs,e.audio?`<b>${esc(e.audio)}</b>`:'',e.pie_salida?`<div class="pie"><span class="mut">Sale:</span> ${lineas(e.pie_salida)}</div>`:''].join('');
    return s+`<tr class="${e.tipo==='cancion'||e.tipo==='baile'?'can':''}"><td><b>${esc(nomEsc(e))}</b>${e.lugar?`<div class="mut">[${esc(e.lugar)}]</div>`:''}</td><td>${au}</td><td>${mics(e)||'<span class="mut">MUTE</span>'}</td><td>${[manos(e),esc(e.mic_mano)].filter(Boolean).join('<br>')||'<span class="mut">MUTE</span>'}</td><td>${esc(e.ambiente)}</td><td>${lineas(e.luces)}${e.efectos?`<div class="mut">${lineas(e.efectos)}</div>`:''}</td></tr>`}).join('');
  return pdfHdr('Cue sheet de cabina',`${esc(p.nombre)} · ${cursoTxt(p)}${sus?' · elenco de sustitutos':''}`)+`<table class="cue" style="margin-top:12px"><thead><tr><th style="width:17%">Escena</th><th style="width:27%">Audio</th><th style="width:14%">Diademas</th><th style="width:9%">Mic mano</th><th style="width:8%">Amb.</th><th>Luces</th></tr></thead><tbody>${filas||'<tr><td colspan="6" class="mut">Todavía no hay escenas.</td></tr>'}</tbody></table>`;
}
export function htmlCambios(p){
  const cs=cambiosDe(p),ts=tecnicosDe(p);
  const lista=(e,q)=>e?itemsDe(e).filter(x=>q(x)).map(x=>`<div>· ${esc(x.texto)}${(+x.cantidad||1)>1?' ×'+x.cantidad:''}${x.tipo==='atrezo'?' <i class="mut">(atrezo)</i>':''}</div>`).join(''):'';
  const bloque=(q,prev,next)=>{
    const retira=prev&&prev.eq===q,coloca=next&&next.eq===q;
    const mios=ts.filter(t=>t.equipo===q);
    const filas=mios.map(t=>({n:esc(nomLargo({nombre:t.nombre})||t.nombre),r:retira?lista(prev.e,x=>x.tecnico_id===t.id):'',c:coloca?lista(next.e,x=>x.tecnico_id===t.id):''})).filter(x=>x.r||x.c);
    const sin={r:retira?lista(prev.e,x=>!x.tecnico_id||!mios.some(t=>t.id===x.tecnico_id)):'',c:coloca?lista(next.e,x=>!x.tecnico_id||!mios.some(t=>t.id===x.tecnico_id)):''};
    if(sin.r||sin.c)filas.push({n:'<span class="mut">Sin asignar</span>',...sin});
    while(filas.length<4)filas.push({n:'',r:'',c:''});
    return `<tr class="eqh"><td colspan="3">Equipo ${q}${retira?' · <b>retira</b>':''}${coloca?' · <b>coloca</b>':''}${!retira&&!coloca?' · <span class="mut">sin tarea en este cambio</span>':''}</td></tr>`+filas.map(x=>`<tr class="alt"><td>${x.n}</td><td>${x.r}</td><td>${x.c}</td></tr>`).join('');
  };
  const hojas=[];
  for(let j=0;j<=cs.length;j++){
    const prev=cs[j-1]||null,next=cs[j]||null;
    const aviso=prev&&next&&prev.eq===next.eq?`<div class="aviso">⚠ El mismo equipo retira y coloca. Revisa el equipo de las escenas.</div>`:'';
    const lado=prev&&next?`<div class="mut" style="margin:6px 0 8px">El equipo que retira entra por el <b>lado izquierdo</b> y sale por el derecho. El que coloca entra por el <b>lado derecho</b> y sale por el izquierdo.</div>`:'';
    hojas.push(`<div class="hoja">${pdfHdr('Escenografía · cambio de escena',esc(p.nombre))}<table class="cab4" style="margin-top:12px"><thead><tr><th>Musical</th><th>Cambio nº</th><th>Escena que termina</th><th>Escena que comienza</th></tr></thead><tbody><tr><td>${esc(p.nombre)}</td><td><b>${j===0?'Montaje inicial':j===cs.length?'Desmontaje final':j}</b></td><td>${prev?esc(nomEsc(prev.e)):'—'}</td><td>${next?esc(nomEsc(next.e)):'—'}</td></tr></tbody></table>${aviso}${lado}<table class="cam"><thead><tr><th style="width:26%">Regidor / Alumno</th><th>Elementos que retira</th><th>Elementos que coloca</th></tr></thead><tbody>${bloque('A',prev,next)}${bloque('B',prev,next)}</tbody></table></div>`);
  }
  return hojas.join('');
}
export const CSS_ESC=`.mc{display:inline-block;min-width:26px;text-align:center;font-weight:700;font-size:.85em;padding:1px 6px;border-radius:999px;margin-right:4px;line-height:1.5}.mc.d{background:#7a1f3f;color:#fff}.mc.m{background:#dcb45f;color:#2b1620}.pista{margin-top:4px;font-weight:600}.descd{background:#dcb45f;color:#2b1620;font-weight:700;letter-spacing:.2em;text-align:center;padding:4px;margin:10px 0}.esct td{padding:3px 7px;border-bottom:1px solid #eadfce}.esct td.lb{width:17%;color:#6e1d3a;font-weight:600;font-size:8.2pt;text-transform:uppercase;letter-spacing:.04em}.ev{margin-bottom:12px}
.cue th,.cue td{font-size:8.6pt}.cue tr.acto td{background:#6e1d3a;color:#f6eee3;font-weight:700;letter-spacing:.14em;text-align:center}.cue tr.desc td{background:#dcb45f;color:#2b1620;font-weight:700;letter-spacing:.2em;text-align:center}.cue tr.can td{background:#fbf3e4}.cue .pie{font-style:italic;font-size:8pt;margin:2px 0}
.hoja{break-after:page;padding-bottom:4mm}.hoja:last-child{break-after:auto}.cab4 th,.cab4 td{font-size:9.5pt;padding:7px 9px;border:1px solid #cbb6a0}.cam th,.cam td{border:1px solid #cbb6a0;padding:7px 9px;font-size:9.5pt}.cam tr.alt td{height:34px}.cam tr.eqh td{background:#e8dccb;font-weight:700;color:#6e1d3a;font-size:10pt}.aviso{margin:8px 0;padding:6px 10px;border:1px solid #d9453f;border-radius:6px;color:#8e1d1d;background:#fdeeee;font-weight:600}`;
/* ---------- acciones, cambios y formularios (se añaden a A, C y F desde app.js) ---------- */
const maxOrden=l=>Math.max(-1,...l.map(x=>x.orden||0))+1;
const num2=v=>String(v||'').trim();
export const A_ESC={
  escsub:el=>{view.escSub=el.dataset.v;render()},
  numir:el=>{view.escSub='can';view.numOpen=el.dataset.id;view.go='num-'+el.dataset.id;render()},
  presabre:el=>{view.presOpen=view.presOpen===el.dataset.id?null:el.dataset.id;render()},
  escabre:el=>{const id=el.dataset.id;view.escOpen=view.escOpen===id?null:id;if(view.escOpen)view.go='esc-'+id;render()},
  escmueve:async el=>{const p=P(),ss=escenasDe(p),i=ss.findIndex(x=>x.id===el.dataset.id),o=ss[i+ +el.dataset.d];if(i<0||!o)return;const a=ss[i].orden||0,b=o.orden||0;await upd('escenas',ss[i].id,{orden:b===a?b+ +el.dataset.d:b});await upd('escenas',o.id,{orden:a});view.go='esc-'+ss[i].id;render()},
  escdel:async el=>{const e=DB.escenas.find(x=>x.id===el.dataset.id);if(!e||!confirm('¿Eliminar la escena «'+nomEsc(e)+'» con todo lo que lleva dentro?'))return;if(await del('escenas',e.id)){DB.elenco=DB.elenco.filter(x=>x.escena_id!==e.id);DB.items=DB.items.filter(x=>x.escena_id!==e.id);view.escOpen=null;render()}},
  itemdel:async el=>{if(await del('items',el.dataset.id))render()},
  exadd:async el=>{const e=DB.escenas.find(x=>x.id===el.dataset.id);if(!e)return;if(await ins('elenco',{proyecto_id:e.proyecto_id,escena_id:e.id,tipo:'extra',personaje_id:null,alumno_id:null,micro:'',nota:'',cantidad:1,orden:maxOrden(extrasDe(e))}))render()},
  eldel:async el=>{if(await del('elenco',el.dataset.id))render()},
  pjdel:async el=>{const x=DB.personajes.find(q=>q.id===el.dataset.id);if(!x||!confirm('¿Quitar el personaje «'+x.nombre+'»? También desaparece de las escenas.'))return;for(const r of DB.elenco.filter(q=>q.personaje_id===x.id))await del('elenco',r.id);if(await del('personajes',x.id))render()},
  tecdel:async el=>{const x=DB.tecnicos.find(q=>q.id===el.dataset.id);if(!x||!confirm('¿Quitar a «'+x.nombre+'» de los técnicos?'))return;if(await del('tecnicos',x.id)){DB.items.forEach(i=>{if(i.tecnico_id===x.id)i.tecnico_id=null});render()}},
  tecimp:async()=>{const p=P(),sel=document.getElementById('tecorig');if(!sel)return;const ya=new Set(tecnicosDe(p).map(t=>t.nombre.toLowerCase()));let o=maxOrden(tecnicosDe(p)),k=0;const rows=DB.alumnos.filter(a=>a.proyecto_id===sel.value).sort(ordAl).filter(a=>!ya.has(nomLargo(a).toLowerCase())).map(a=>({proyecto_id:p.id,nombre:nomLargo(a),equipo:(k++%2)?'B':'A',orden:o++}));if(!rows.length)return toast('No hay nadie nuevo que traer.');if(await ins('tecnicos',rows)){toast(rows.length+' técnicos traídos, repartidos entre A y B');render()}},
  tecauto:async()=>{const p=P(),al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl);let k=al.filter(a=>a.equipo_vico==='A').length>al.filter(a=>a.equipo_vico==='B').length?1:0;let n=0;for(const a of al){if(a.equipo_vico)continue;if(await upd('alumnos',a.id,{equipo_vico:(k++%2)?'B':'A'}))n++}toast(n+' alumno(s) repartidos entre A y B');render()},
  tecpasa:async el=>{const p=P(),b=DB.proyectos.find(x=>x.id===el.dataset.id);if(!b)return;const ts=tecnicosDe(b),al=DB.alumnos.filter(a=>a.proyecto_id===p.id&&a.equipo_vico).sort(ordAl);let o=maxOrden(ts),nuevos=[],cambios=0;for(const a of al){const t=ts.find(x=>x.nombre.toLowerCase()===nomLargo(a).toLowerCase());if(!t)nuevos.push({proyecto_id:b.id,nombre:nomLargo(a),equipo:a.equipo_vico,orden:o++});else if(t.equipo!==a.equipo_vico){if(await upd('tecnicos',t.id,{equipo:a.equipo_vico}))cambios++}}if(nuevos.length)await ins('tecnicos',nuevos);toast(nuevos.length+' técnicos añadidos'+(cambios?' y '+cambios+' cambiados de equipo':'')+' en «'+b.nombre+'»');render()},
  pdfesc:()=>{const p=P();pdfDoc('Escaleta - '+p.nombre,htmlEscaleta(p)+`<style>${CSS_ESC}</style>`)},
  pdfcue:()=>{const p=P(),s=document.getElementById('docdoble');pdfDoc('Cue sheet - '+p.nombre,htmlCue(p,!!s&&s.value==='sus')+`<style>${CSS_ESC}</style>`,true)},
  pdfcamb:()=>{const p=P();pdfDoc('Cambios de escena - '+p.nombre,htmlCambios(p)+`<style>${CSS_ESC}</style>`)}
};
export const C_ESC={
  umbral:async el=>{const p=P();const v=Math.max(0,Math.min(50,+String(el.value).replace(',','.')||0));if(await upd('proyectos',p.id,{reglas:{...(p.reglas||{}),umbral_prota:v}}))render()},
  exf:async el=>{const f=el.dataset.f;let v=el.value;if(f==='alumno_id')v=v||null;else if(f==='cantidad')v=Math.max(1,Math.round(+v)||1);else v=v.trim();const up={[f]:v};if(f==='alumno_id'&&v)up.cantidad=1;if(await upd('elenco',el.dataset.id,up)&&(f==='alumno_id'))render()},
  escf:async el=>{const e=DB.escenas.find(x=>x.id===el.dataset.id);if(!e)return;const f=el.dataset.f;let v=el.value;
    if(f==='cuenta')v=el.checked;else if(f==='acto')v=+v;else if(f==='enlace'||f==='cancion_url')v=v.trim()?urlSegura(v):'';else if(f==='num')v=v.trim();
    if(await upd('escenas',e.id,{[f]:v})){
      if(['acto','tipo','equipo','enlace','cancion_url','cuenta','especial'].includes(f))render();
      else{const h=document.querySelector(`[data-esc-h="${e.id}"]`);if(h){h.querySelector('.nb').textContent=e.cuenta===false?'·':(e.num||'·');h.querySelector('b').textContent=e.nombre||'(sin nombre)';const sm=h.querySelector('small');if(sm)sm.textContent=[TIPO_T[e.tipo]||'',e.lugar].filter(Boolean).join(' · ')}}}},
  itemf:async el=>{const f=el.dataset.f;let v=el.value;if(f==='tecnico_id')v=v||null;else v=v.trim();if(f==='texto'&&!v)return render();await upd('items',el.dataset.id,{[f]:v})},
  elmic:async el=>{const x=DB.elenco.find(q=>q.id===el.dataset.id);if(!x)return;await upd('elenco',x.id,{micro:el.value.trim()});const e=DB.escenas.find(q=>q.id===el.dataset.esc);if(e){const rep=microsRep(e);document.querySelectorAll(`.esc-b input.mic[data-esc="${e.id}"]`).forEach(i=>{const x2=DB.elenco.find(q=>q.id===i.dataset.id),m=x2?String(microDe(x2)).trim():'';i.classList.toggle('mal',!!m&&rep.includes(m))})}},
  escadd:async el=>{const v=el.value;if(!v)return;const e=DB.escenas.find(x=>x.id===el.dataset.id);if(!e)return;const [k,id]=v.split(':'),l=elencoDe(e,el.dataset.k);
    if(await ins('elenco',{proyecto_id:e.proyecto_id,escena_id:e.id,tipo:el.dataset.k,personaje_id:k==='p'?id:null,alumno_id:k==='a'?id:null,micro:'',nota:'',orden:maxOrden(l)}))render()},
  pjf:async el=>{const f=el.dataset.f;let v=el.value;if(f==='alumno_id'||f==='sustituto_id')v=v||null;else v=v.trim();if(f==='nombre'&&!v)return render();await upd('personajes',el.dataset.id,{[f]:v})},
  alequipo:async el=>{if(await upd('alumnos',el.dataset.id,{equipo_vico:el.value||null}))render()},
  tecf:async el=>{const f=el.dataset.f;let v=el.value;if(f==='nombre'){v=v.trim();if(!v)return render()}if(await upd('tecnicos',el.dataset.id,{[f]:v})&&f==='equipo')render()}
};
export const F_ESC={
  exnuevo:async d=>{const e=DB.escenas.find(x=>x.id===d.escena);if(!e)return;if(await ins('elenco',{proyecto_id:e.proyecto_id,escena_id:e.id,tipo:'extra',personaje_id:null,alumno_id:d.alumno||null,micro:'',nota:String(d.nota||'').trim(),cantidad:d.alumno?1:Math.max(1,Math.round(+d.cantidad)||1),orden:maxOrden(extrasDe(e))})){toast('Extras añadidos');render()}},
  escnueva:async d=>{const p=P(),ss=escenasDe(p);const r=await ins('escenas',{proyecto_id:p.id,orden:maxOrden(ss),acto:+d.acto||1,num:num2(d.num),nombre:num2(d.nombre),tipo:d.tipo||'escena',lugar:'',pie_entrada:'',pie_salida:'',audio:'',luces:'',efectos:'',mic_mano:'',ambiente:'',vestuario:'',notas:'',enlace:'',baile_nombre:'',baile_cancion:'',equipo:''});if(r){view.escOpen=r[0].id;view.go='esc-'+r[0].id;toast('Escena añadida');render()}},
  escvarias:async d=>{const p=P();let o=maxOrden(escenasDe(p));const rows=[];String(d.lista||'').split(/\r?\n/).forEach(l=>{l=l.trim();if(!l)return;const m=l.match(/^(\d+[a-zA-Z]?)[.)\s\-–]+(.+)$/);const nombre=m?m[2].trim():l,num=m?m[1]:'';const t=/canci[oó]n|song/i.test(nombre)?'cancion':/baile/i.test(nombre)?'baile':/orquesta/i.test(nombre)?'orquesta':/presentador/i.test(nombre)?'presentadores':'escena';rows.push({proyecto_id:p.id,orden:o++,acto:+d.acto||1,num,nombre,tipo:t,lugar:'',pie_entrada:'',pie_salida:'',audio:'',luces:'',efectos:'',mic_mano:'',ambiente:'',vestuario:'',notas:'',enlace:'',baile_nombre:'',baile_cancion:'',equipo:''})});
    if(!rows.length)return toast('Escribe al menos una escena.');if(await ins('escenas',rows)){toast(rows.length+' escenas creadas');render()}},
  escitem:async d=>{const e=DB.escenas.find(x=>x.id===d.escena);const t=num2(d.texto);if(!e||!t)return;const l=itemsDe(e);if(await ins('items',{proyecto_id:e.proyecto_id,escena_id:e.id,tipo:d.tipo,texto:t,tecnico_id:null,orden:maxOrden(l)})){render();const i=document.getElementById('ni-'+e.id+'-'+d.tipo);if(i)i.focus()}},
  pjnuevo:async d=>{const p=P();if(!num2(d.nombre))return;if(await ins('personajes',{proyecto_id:p.id,nombre:num2(d.nombre),tipo:d.tipo||'prota',alumno_id:null,sustituto_id:null,micro:num2(d.micro),notas:'',orden:maxOrden(personajesDe(p))})){toast('Personaje añadido');render()}},
  pjvarios:async d=>{const p=P();let o=maxOrden(personajesDe(p));const rows=String(d.lista||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(n=>({proyecto_id:p.id,nombre:n,tipo:'prota',alumno_id:null,sustituto_id:null,micro:'',notas:'',orden:o++}));if(!rows.length)return toast('Escribe al menos un personaje.');if(await ins('personajes',rows)){toast(rows.length+' personajes creados');render()}},
  tecnuevo:async d=>{const p=P();if(!num2(d.nombre))return;if(await ins('tecnicos',{proyecto_id:p.id,nombre:num2(d.nombre),equipo:d.equipo==='B'?'B':'A',orden:maxOrden(tecnicosDe(p))})){render()}}
};
