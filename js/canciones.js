import { DB } from './calculo.js';
import { set_YO, esc, ins, upd, del, toast, uid, view, P, ordAl, nomDe } from './datos.js';
import { render } from './marco.js';
import { pdfDoc, pdfHdr, cursoTxt } from './pdf.js';
import { urlSegura } from './produccion.js';
import { chipDe, ctlEns } from './planifica.js';
import { estMapa, clsFila } from './estado.js';
import { durCampo, durChip, durCard, fmtTot } from './duraciones.js';
import { simple, tipoPj, escenasDe, elencoDe, personajesDe, microDe, actorDe, corto, nomLargo, etq, nomEsc, microsCfg, microsOn, numerosDe, CSS_ESC, micEtq, micChip, esMano, pistaHtml, enfasis, COMO, comoDe, comoTxt, cantaTxt, necesitaMic, optsAlumnos } from './escaleta.js';
import { guionDe, parseGuion, pesoPj } from './guion.js';
/* =====================================================================
   Canciones (una fila por aparición), plan de micros de diadema, dossier técnico
   y «Actualizar desde el guion».
   ===================================================================== */
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const alu=id=>DB.alumnos.find(a=>a.id===id);
const TIPO_N={baile:'Baile',vocal:'Número vocal'};
const comoChip=x=>{const c=comoDe(x);return c==='acapella'?'<i>a cappella</i>':esc(comoTxt(x))};
const COMO_E=x=>comoDe(x)==='directo'?[['directo','En directo (elige cuál)'],...COMO]:COMO;
const lineas=s=>esc(s).replace(/\n/g,'<br>');
const sel=(op,cur)=>op.map(([k,l])=>`<option value="${k}" ${k===cur?'selected':''}>${l}</option>`).join('');
/* ---------- vista Canciones ---------- */
export function vCanciones(p){
  const L=numerosDe(p),ss=escenasDe(p);
  const nuevo=ss.length?`<details class="card noprint"><summary>Añadir una canción o número</summary><form data-form="numnuevo" style="margin-top:12px"><div class="fg"><label>Título<input name="titulo" required placeholder="Piensa en mí"></label><label>Escena<select name="escena">${ss.map(e=>`<option value="${e.id}">${esc(nomEsc(e))}</option>`).join('')}</select></label><label>Tipo<select name="tipo">${sel(Object.entries(TIPO_N),'baile')}</select></label></div><div><button class="btn gold" type="submit">Añadir</button></div></form></details>`:'';
  if(!L.length)return `<div class="card"><b>Todavía no hay canciones.</b><p class="muted">Se crean solas al leer el guion (botón «Actualizar desde el guion» de la pestaña Guion) o las añades a mano abajo.</p></div>`+nuevo;
  const nb=L.filter(x=>x.tipo==='baile').length,EM=estMapa(p);
  const fila=x=>{const e=DB.escenas.find(q=>q.id===x.escena_id),open=view.numOpen===x.id,bl=(x.bailarines||[]).length;
    return `<div class="esc ${open?'open':''} ${clsFila(EM,'b:'+x.id)}" id="num-${x.id}"><button type="button" class="esc-h" data-act="numabre" data-id="${x.id}" aria-expanded="${open}"><span class="nb">${x.n}</span><span class="en"><b>${esc(x.titulo||'(sin título)')}${x.version?` <small style="font-weight:400">· ${esc(x.version)}</small>`:''}</b><small>${esc(e?etq(e)||e.nombre:'')}${e&&etq(e)?' · '+esc(e.nombre):''}</small></span><span class="chip ${x.tipo==='baile'?'y':''}">${esc(TIPO_N[x.tipo]||'Baile')}</span>${chipDe(p,'numeros',x)}${durChip(x.duracion)}${comoDe(x)!=='playback'?`<span class="chip">${comoChip(x)}</span>`:''}${bl?`<span class="chip">${bl} ${x.tipo==='baile'?'bailan':'participan'}</span>`:''}<i class="chev" aria-hidden="true">›</i></button>${open?cuerpoNum(p,x):''}</div>`};
  return durCard(p)+`<div class="cab-lista"><div><b>${L.length}</b> <span class="muted">apariciones · ${nb} de baile, ${L.length-nb} de número vocal${(()=>{const t=L.reduce((a,x)=>a+(+x.duracion||0),0);return t?' · canciones: ⏱ '+fmtTot(t):''})()}</span></div></div><div class="lista esc-l">${L.map(fila).join('')}</div>`+nuevo;
}
function cuerpoNum(p,x){
  const al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl),en=new Set(x.bailarines||[]),otros=numerosDe(p).filter(o=>o.id!==x.id&&(o.bailarines||[]).length);
  const f=(k,lab,ph='')=>`<label>${lab}<input value="${esc(x[k]||'')}" data-chg="numf" data-id="${x.id}" data-f="${k}"${ph?` placeholder="${esc(ph)}"`:''}></label>`;
  const sc=escenasDe(p);
  return `<div class="esc-b"><div class="fg">${f('titulo','Título')}${f('version','Versión o parte','primera parte, en directo con Christine…')}<label>Cómo suena<select data-chg="numf" data-id="${x.id}" data-f="como">${sel(COMO_E(x),comoDe(x))}</select></label><label>Tipo<select data-chg="numf" data-id="${x.id}" data-f="tipo">${sel(Object.entries(TIPO_N),x.tipo)}</select></label>${durCampo('numeros',x)}<label>Escena<select data-chg="numf" data-id="${x.id}" data-f="escena_id">${sc.map(e=>`<option value="${e.id}" ${e.id===x.escena_id?'selected':''}>${esc(nomEsc(e))}</option>`).join('')}</select></label></div>
  <div class="fg">${f('interpretes','Quién canta','Alexis, Ali…')}${f('audio','Audio o pista','Pista 4')}</div>
  ${/^(karaoke|coro_karaoke|coro_orquesta)$/.test(comoDe(x))?`<h4>${comoDe(x)==='karaoke'?'Quién canta en directo':'Quién canta en el coro'} <small class="muted">· ${esc(necesitaMic(x))}</small></h4><div class="chips">${(x.cantan||[]).map(id=>DB.alumnos.find(a=>a.id===id)).filter(Boolean).map(a=>`<button type="button" class="tw on" data-act="cantandel" data-id="${x.id}" data-a="${a.id}" title="Quitar">${esc(corto(a))} ×</button>`).join('')}</div><div class="erow"><select class="itc" data-chg="cantanadd" data-id="${x.id}" aria-label="Añadir alumno"><option value="">Añadir alumno de cualquier grupo…</option>${optsAlumnos(p,'')}</select><input class="itx" value="${esc(x.invitados||'')}" data-chg="numf" data-id="${x.id}" data-f="invitados" placeholder="Cantante invitada/o que no está en la app (nombre y curso)" aria-label="Invitada/o"></div>`:''}
  <label>Entra tras (la frase que oye el técnico)<textarea rows="2" data-chg="numf" data-id="${x.id}" data-f="entra" placeholder="Narradora 1 (Inés G.): «…sucia, ruidosa…»">${esc(x.entra||'')}</textarea></label>
  <div class="erow"><input class="itx" value="${esc(x.enlace||'')}" data-chg="numf" data-id="${x.id}" data-f="enlace" placeholder="Enlace a la canción (Drive, YouTube…)" aria-label="Enlace">${x.enlace?`<a class="btn sm gold" href="${esc(urlSegura(x.enlace))}" target="_blank" rel="noopener noreferrer">♪ Abrir</a>`:''}</div>
  <h4>${x.tipo==='baile'?'Quién baila':'Quién participa'} <small class="muted">· ${en.size} de ${al.length}</small></h4>
  <div class="row noprint" style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="todos">Todos</button><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="a">Mitad A</button><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="b">Mitad B</button><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="prota">Protagonistas</button><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="escena">Los de la escena</button><button class="btn sm" data-act="numatajo" data-id="${x.id}" data-v="nadie">Ninguno</button>${otros.length?`<select data-chg="numcopia" data-id="${x.id}" aria-label="Copiar de otro número"><option value="">Copiar de…</option>${otros.map(o=>`<option value="${o.id}">${o.n} · ${esc(o.titulo)}${o.version?' ('+esc(o.version)+')':''}</option>`).join('')}</select>`:''}</div>
  <div class="chips">${al.map(a=>`<button type="button" class="tw ${en.has(a.id)?'on':''}" data-act="numtoga" data-id="${x.id}" data-a="${a.id}" aria-pressed="${en.has(a.id)}">${esc(corto(a))}</button>`).join('')||'<span class="muted">Sin alumnado.</span>'}</div>
  ${ctlEns(p,'numeros',x)}
  <h4>Notas</h4><label><textarea rows="2" data-chg="numf" data-id="${x.id}" data-f="notas">${esc(x.notas||'')}</textarea></label>
  <div class="row" style="justify-content:space-between;margin-top:6px"><div class="row" style="gap:6px"><button class="btn sm" data-act="nummueve" data-id="${x.id}" data-d="-1">▲ Subir</button><button class="btn sm" data-act="nummueve" data-id="${x.id}" data-d="1">▼ Bajar</button></div><button class="btn sm red" data-act="numdel" data-id="${x.id}">Eliminar</button></div></div>`;
}
/* ---------- plan de micros ---------- */
const pjPorNombre=(pjs,n)=>{const k=norm(n);return pjs.find(x=>norm(x.nombre)===k)||pjs.find(x=>norm(x.nombre).split(' ')[0]===k.split(' ')[0]&&k.length>2)};
const MINP=6;   // menos de 6 palabras en una escena: un grito, no necesita diadema
const MEMO=new Map();
const datosGuion=g=>{if(g.datos&&g.datos.v===3)return g.datos;const k=g.id+'|'+(g.texto||'').length;if(!MEMO.has(k))MEMO.set(k,parseGuion(g.texto));return MEMO.get(k)};
function escGuion(p,e){const g=guionDe(p);if(!g||!g.datos)return null;const l=datosGuion(g).escenas||[];return l.find(x=>e.gk&&(x.acto+'.'+x.k.split('.').slice(1).join('.'))===e.gk)||l.find(x=>x.k===e.gk)||l.find(x=>norm(x.titulo)===norm(e.nombre))||null}
export function calcPlan(p){
  const cfg=microsCfg(p),ss=escenasDe(p),pjs=personajesDe(p);
  const fijos=new Map();   // personaje.id -> micro
  pjs.forEach(x=>{const m=String(x.micro||'').trim();if(/^\d+$/.test(m)&&+m>=1&&+m<=cfg.dia)fijos.set(x.id,m)});
  const habla=ss.map(e=>{const g=escGuion(p,e),w=new Map();if(g&&g.hablan)Object.entries(g.hablan).forEach(([n,v])=>{const x=pjPorNombre(pjs,n);if(x&&!/narrador/i.test(x.nombre)&&x.tipo!=='extra'&&v>=MINP)w.set(x.id,(w.get(x.id)||0)+v)});return w});
  const proponeFijos=!fijos.size;
  if(proponeFijos){
    const ps=pjs.filter(x=>tipoPj(p,x)==='prota'&&!/narrador/i.test(x.nombre)).map(x=>({x,w:pesoPj(p,x.nombre)||0})).sort((a,b)=>b.w-a.w).slice(0,Math.max(1,cfg.dia-1));
    ps.forEach((o,i)=>fijos.set(o.x.id,String(i+1)));
  }
  const todos=[];for(let i=1;i<=cfg.dia;i++)todos.push(String(i));
  const plan=[],avisos=[],hist=new Map();let prev=new Map();   // micro -> personaje en la escena anterior
  ss.forEach((e,i)=>{
    const w=habla[i],cur=new Map(),lib=new Set(todos);
    const orden=[...w.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    orden.filter(id=>fijos.has(id)).forEach(id=>{const m=fijos.get(id);cur.set(m,id);lib.delete(m)});
    // los fijos que no hablan no ocupan su micro: queda libre para otros
    const resto=orden.filter(id=>!fijos.has(id)),sin=[];
    const ocupadoPor=id=>[...cur.entries()].some(([,v])=>v===id);
    const dueno=new Map();fijos.forEach((m,id)=>dueno.set(m,id));
    const sigue=(m)=>{const d=dueno.get(m);if(!d)return Infinity;for(let j=i+1;j<habla.length;j++)if(habla[j].has(d))return j;return Infinity};
    const pend=[];
    // 1.º quien ya tenía micro en la escena anterior lo conserva (así no hay relevo)
    resto.forEach(id=>{const q=[...prev.entries()].find(([k,v])=>v===id&&lib.has(k)&&!cur.has(k));if(q){cur.set(q[0],id);lib.delete(q[0]);hist.set(id,q[0])}else pend.push(id)});
    // 2.º el resto: primero micros que no son de nadie, luego el de un protagonista que tarde más en volver a hablar
    pend.forEach(id=>{
      const libres=todos.filter(k=>lib.has(k)&&!cur.has(k));
      let m=libres.filter(k=>!dueno.has(k)&&!prev.has(k))[0]||libres.filter(k=>!dueno.has(k))[0];
      if(!m){const h=hist.get(id);if(h&&libres.includes(h))m=h}
      if(!m)m=libres.slice().sort((x,y)=>(sigue(y)-sigue(x))||(!prev.has(y)-!prev.has(x))||(+x-+y))[0];
      if(m){cur.set(m,id);lib.delete(m);hist.set(id,m)}else sin.push(id)});
    if(sin.length)avisos.push({e,txt:`${sin.length} personaje(s) con texto sin micro libre: ${sin.map(id=>personajesDe(p).find(x=>x.id===id).nombre).join(', ')}`});
    plan.push({e,m:cur,w});prev=cur;
  });
  // relevos: un micro pasa de un personaje a otro entre dos escenas seguidas
  const relevos=[];
  for(let i=1;i<plan.length;i++){plan[i].m.forEach((id,m)=>{const a=plan[i-1].m.get(m);if(a&&a!==id)relevos.push({micro:m,de:a,a:id,e:plan[i].e,ant:plan[i-1].e})})}
  return {cfg,plan,fijos,relevos,avisos,proponeFijos};
}
const nPj=id=>{const x=DB.personajes.find(q=>q.id===id);return x?x.nombre:'?'};
const ultimo=e=>{const m=String(e.pie_salida||'').match(/^([^(:]+?)(?:\s*\([^)]*\))?\s*:/);return m?m[1].trim():''};
/* Lo que hay realmente guardado en el reparto de cada escena (lo que se edita a mano) */
export function microsReales(p){
  const cfg=microsCfg(p),ss=escenasDe(p),filas=ss.map(e=>{const m=new Map(),dup=[];elencoDe(e,'actua').forEach(x=>{const v=String(microDe(x)).trim();if(!v)return;if(m.has(v))dup.push(v);else m.set(v,x)});return {e,m,dup}});
  const relevos=[];for(let i=1;i<filas.length;i++)filas[i].m.forEach((x,m)=>{const a=filas[i-1].m.get(m);if(a&&a.personaje_id!==x.personaje_id&&(a.personaje_id||x.personaje_id))relevos.push({micro:m,de:a.personaje_id,a:x.personaje_id,e:filas[i].e,ant:filas[i-1].e})});
  const max=Math.max(0,...filas.map(f=>[...f.m.keys()].filter(k=>!esMano(k)).length)),fuera=[...new Set(filas.flatMap(f=>[...f.m.keys()].filter(k=>esMano(k)?!(+k.slice(1)>=1&&+k.slice(1)<=cfg.mano):!(+k>=1&&+k<=cfg.dia))))];
  return {cfg,filas,relevos,max,fuera};
}
export function vMicros(p){
  const cfg=microsCfg(p);
  const sw=`<div class="card noprint"><div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end"><label class="row" style="gap:8px"><input type="checkbox" data-chg="miccfg" data-f="on" ${cfg.on?'checked':''}> <b>Este musical usa micros</b></label>${cfg.on?`<label>Diademas D1… (máx.)<input type="number" min="1" max="12" value="${cfg.dia}" data-chg="miccfg" data-f="dia" style="width:70px"></label><label>Micros de mano M1…<input type="number" min="0" max="6" value="${cfg.mano}" data-chg="miccfg" data-f="mano" style="width:70px"></label>`:''}</div>${cfg.on?'':`<p class="muted" style="margin-top:8px">Apagados: la escaleta no muestra micros. Actívalos cuando haya teatro con sonido (por ejemplo, el Vico).</p>`}</div>`;
  if(!cfg.on)return sw;
  const R=microsReales(p),ss=R.filas;
  if(!ss.length)return sw+`<div class="card"><b>Todavía no hay escenas.</b></div>`;
  const cols=[];for(let i=1;i<=cfg.dia;i++)cols.push(String(i));for(let i=1;i<=cfg.mano;i++)cols.push('M'+i);
  const nombre=x=>{const pj=x.personaje_id?DB.personajes.find(q=>q.id===x.personaje_id):null,a=alu(x.alumno_id);return esc(pj?pj.nombre:corto(a)||'?')};
  const fijos=personajesDe(p).filter(x=>/^(\d+|m\d+)$/i.test(String(x.micro||'').trim()));
  const hayPlan=ss.some(f=>f.m.size);
  const avis=[];ss.forEach(f=>{if(f.dup.length)avis.push(`${esc(nomEsc(f.e))}: micro repetido (${f.dup.map(esc).join(', ')})`)});
  ss.forEach(f=>{const k=DB.numeros.filter(x=>x.escena_id===f.e.id&&comoDe(x)==='karaoke').length;if(!k)return;const m=[...f.m.keys()].filter(esMano).length;if(m+k>cfg.mano)avis.push(`${esc(nomEsc(f.e))}: hay ${k} karaoke${m?' y '+m+' micro(s) de mano ya usados':''}, y solo tienes ${cfg.mano} micros de mano`)});
  if(R.fuera.length)avis.push('Hay micros fuera de lo configurado (D1–D'+cfg.dia+', M1–M'+cfg.mano+'): '+R.fuera.map(m=>esc(micEtq(m))).join(', '));
  const guion=guionDe(p);
  ss.forEach(f=>{const g=escGuion(p,f.e);if(!g||!g.hablan)return;const pjs=personajesDe(p);const sinM=Object.entries(g.hablan).filter(([,v])=>v>=MINP).map(([n])=>pjPorNombre(pjs,n)).filter(x=>x&&!/narrador/i.test(x.nombre)&&x.tipo!=='extra').filter(x=>!elencoDe(f.e,'actua').some(r=>r.personaje_id===x.id&&String(microDe(r)).trim()));if(hayPlan&&sinM.length)avis.push(`${esc(nomEsc(f.e))}: habla sin micro ${sinM.map(x=>esc(x.nombre)).join(', ')}`)});
  const tabla=`<div class="card" style="overflow:auto"><table class="micm"><thead><tr><th>Escena</th>${cols.map(c=>`<th>${micEtq(c)}</th>`).join('')}</tr></thead><tbody>${ss.map(f=>`<tr><td><a href="#" class="lnk" data-act="micesc" data-id="${f.e.id}">${esc(nomEsc(f.e))}</a></td>${cols.map(c=>{const x=f.m.get(c);return `<td class="${x?'on':''}">${x?nombre(x):''}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;
  return sw+`<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn gold" data-act="micplan">${hayPlan?'Volver a proponer el plan':'Proponer el plan de micros'}</button></div>
  <div class="muted" style="margin-bottom:10px">Los protagonistas llevan siempre el mismo número (lo fijas en <b>Reparto → Micro fijo</b>). Los demás cogen el micro libre de quien acaba de salir. Para ajustar a mano, abre la escena y cambia el micro de quien sale.</div>
  <div class="grid3" style="margin-bottom:12px"><div class="card" style="text-align:center;margin:0"><div class="big">${R.max}</div><div class="muted">diademas a la vez (máx. ${cfg.dia})</div></div><div class="card" style="text-align:center;margin:0"><div class="big">${R.relevos.length}</div><div class="muted">relevos</div></div><div class="card" style="text-align:center;margin:0"><div class="big">${cfg.mano}</div><div class="muted">micros de mano</div></div></div>
  ${avis.length?`<div class="card" style="border-color:#d9453f"><b>Avisos</b><ul style="margin:6px 0 0 18px">${avis.map(a=>`<li>${a}</li>`).join('')}</ul></div>`:''}
  ${fijos.length?`<div class="sec-l"><span>Micros fijos</span><small>${fijos.length}</small></div><div class="card">${fijos.sort((a,b)=>(esMano(a.micro)-esMano(b.micro))||((+String(a.micro).replace(/\D/g,''))-(+String(b.micro).replace(/\D/g,'')))).map(x=>`<span class="chip y">${esc(micEtq(x.micro))} · ${esc(x.nombre)}</span> `).join('')}</div>`:''}
  ${tabla}
  ${R.relevos.length?`<div class="sec-l"><span>Relevos</span><small>${R.relevos.length}</small></div><div class="card">${R.relevos.map(r=>`<div>${esc(micEtq(r.micro))}: <b>${esc(nPj(r.de))}</b> → <b>${esc(nPj(r.a))}</b> antes de ${esc(nomEsc(r.e))}${ultimo(r.ant)?`, mientras habla ${esc(ultimo(r.ant))}`:''}</div>`).join('')}</div>`:''}`;
}
/* ---------- dossier técnico ---------- */
export function htmlDossier(p){
  const ss=escenasDe(p),L=numerosDe(p),cfg=microsCfg(p),R=cfg.on?microsReales(p):null;
  const cn=k=>L.filter(x=>comoDe(x)===k).length,pb=cn('playback'),kar=cn('karaoke'),coro=cn('coro_karaoke')+cn('coro_orquesta'),orq=cn('orquesta'),dir=cn('directo');
  const humo=ss.filter(e=>/humo/i.test(e.efectos||'')).length,amb=ss.filter(e=>String(e.ambiente||'').trim()).length;
  const nec=[['Escenas',ss.filter(e=>e.cuenta!==false).length+(ss.some(e=>e.cuenta===false)?' (+ '+ss.filter(e=>e.cuenta===false).length+' breves sin numerar)':'')],['Canciones y números',L.length+' ('+L.filter(x=>x.tipo==='baile').length+' de baile, '+L.filter(x=>x.tipo==='vocal').length+' vocales)'],['Playback',pb],['Karaoke (micro de mano)',kar],['Coro (micros de ambiente)',coro],['Orquesta',orq]].concat(dir?[['En directo sin concretar',dir]]:[]);
  if(cfg.on)nec.push(['Diademas (D) a la vez',R.max+' de '+cfg.dia],['Micros de mano (M)',cfg.mano],['Relevos de micro',R.relevos.length]);
  nec.push(['Escenas con micro de ambiente',amb],['Escenas con máquina de humo',humo]);
  const resumen=`<h3>Resumen de necesidades</h3><table class="esct"><tbody>${nec.map(([k,v])=>`<tr><td class="lb">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</tbody></table>`;
  let acto=null;
  const esce=ss.map(e=>{
    let h='';if(acto!==null&&e.acto!==acto)h+=`<div class="descd">DESCANSO</div>`;if(e.acto!==acto){acto=e.acto;h+=`<h3>Acto ${acto===1?'I':acto===2?'II':acto}</h3>`}
    const mics=cfg.on?elencoDe(e,'actua').map(x=>({m:String(microDe(x)).trim(),pj:x.personaje_id?nPj(x.personaje_id):corto(alu(x.alumno_id))})).filter(x=>x.m).sort((a,b)=>(esMano(a.m)-esMano(b.m))||((+a.m.replace(/\D/g,'')||99)-(+b.m.replace(/\D/g,'')||99))).map(x=>`${micChip(x.m)}${esc(x.pj)}`).join(' '):'';
    const cs=L.filter(x=>x.escena_id===e.id).map(x=>pistaHtml(x,x.n)).join('');
    const f=(k,v)=>v?`<tr><td class="lb">${k}</td><td>${v}</td></tr>`:'';
    return h+`<div class="ev"><div class="evh"><span><span class="chip y">${esc(etq(e)||'·')}</span> ${esc(e.nombre)}</span><span class="mut">${esc(e.lugar||'')}</span></div><table class="esct"><tbody>${f('Entra con',lineas(e.pie_entrada))}${f('Pistas',cs)}${f('Audio',esc(e.audio))}${f('Luces',esc(e.luces).replace(/\n/g,'<br>'))}${f('Efectos',esc(e.efectos).replace(/\n/g,'<br>'))}${f('Micros',mics)}${f('Mano (nota)',esc(e.mic_mano))}${f('Ambiente',esc(e.ambiente))}${f('Oscuro tras',lineas(e.pie_salida))}</tbody></table></div>`}).join('');
  let pm='';
  if(cfg.on&&R.filas.some(f=>f.m.size)){
    const cols=[];for(let i=1;i<=cfg.dia;i++)cols.push(String(i));for(let i=1;i<=cfg.mano;i++)cols.push('M'+i);
    const nm=x=>esc(x.personaje_id?nPj(x.personaje_id):corto(alu(x.alumno_id)));
    pm=`<h3>Plan de micros</h3><table class="cue"><thead><tr><th>Escena</th>${cols.map(c=>`<th>${micEtq(c)}</th>`).join('')}</tr></thead><tbody>${R.filas.map(f=>`<tr><td>${esc(nomEsc(f.e))}</td>${cols.map(c=>`<td>${f.m.has(c)?nm(f.m.get(c)):''}</td>`).join('')}</tr>`).join('')}</tbody></table>${R.relevos.length?`<h3>Relevos</h3>${R.relevos.map(r=>`<div>${esc(micEtq(r.micro))}: <b>${esc(nPj(r.de))}</b> → <b>${esc(nPj(r.a))}</b> antes de ${esc(nomEsc(r.e))}${ultimo(r.ant)?`, mientras habla ${esc(ultimo(r.ant))}`:''}</div>`).join('')}`:''}`}
  const can=L.length?`<h3>Canciones</h3><table class="cue"><thead><tr><th style="width:6%">Pista</th><th>Título y entrada</th><th style="width:16%">Escena</th><th style="width:12%">Cómo</th><th style="width:18%">Quién</th></tr></thead><tbody>${L.map(x=>{const e=DB.escenas.find(q=>q.id===x.escena_id);return `<tr><td><b>${x.n}</b></td><td>${esc(x.titulo)}${x.version?` <span class="mut">(${esc(x.version)})</span>`:''}${x.entra?`<div class="pie"><span class="mut">entra tras:</span> ${enfasis(x.entra)}</div>`:''}${x.enlace?`<div class="mut">${esc(urlSegura(x.enlace))}</div>`:''}</td><td>${esc(e?etq(e)||e.nombre:'')}</td><td>${comoChip(x)||'<span class="mut">—</span>'}</td><td>${esc(x.interpretes||'')}</td></tr>`}).join('')}</tbody></table>`:'';
  return pdfHdr('Dossier técnico de sonido y luces',`${esc(p.nombre)} · ${cursoTxt(p)}`)+resumen+esce+pm+can+`<style>${CSS_ESC}.descd{background:#dcb45f;color:#2b1620;font-weight:700;letter-spacing:.2em;text-align:center;padding:4px;margin:10px 0}.micm{width:100%;border-collapse:collapse}.micm td,.micm th{border:1px solid #d8c9b6;padding:4px 6px;font-size:.85em}.micm td.on{background:#f6e6c4;font-weight:600}</style>`;
}
/* ---------- actualizar desde el guion ---------- */
const clave=(e,i)=>e.acto+'.'+(e.k.split('.').slice(1).join('.')||String(i));
export async function sincroniza(p,datos){
  const ss=escenasDe(p),gs=datos.escenas,usadas=new Set();
  const gkOf=e=>e.acto+'.'+e.k.split('.').slice(1).join('.');
  const par=gs.map(g=>{const k=gkOf(g);let e=ss.find(x=>!usadas.has(x.id)&&x.gk===k);if(!e)e=ss.find(x=>!usadas.has(x.id)&&!x.gk&&norm(x.nombre)&&norm(x.nombre)===norm(g.titulo));if(e)usadas.add(e.id);return {g,k,e}});
  let n=0,orden=0,creadas=0,cambiadas=0;const nuevas=[];
  for(const o of par){
    const {g,k}=o,e=o.e;orden++;
    const cuenta=e&&e.gk?e.cuenta!==false:g.cuenta!==false;
    const num=cuenta?String(++n):'',esp=g.esp||'';
    if(e){
      const patch={orden,acto:g.acto,num,cuenta,especial:esp,gk:k};
      if(!String(e.pie_entrada||'').trim()&&g.pin)patch.pie_entrada=g.pin;
      if(!String(e.pie_salida||'').trim()&&g.pout)patch.pie_salida=g.pout;
      if(!String(e.nombre||'').trim())patch.nombre=g.titulo||esp;
      const dif=Object.keys(patch).some(f=>String(e[f]??'')!==String(patch[f]));
      if(dif){if(await upd('escenas',e.id,patch))cambiadas++}
    }else{
      const row={id:uid(),proyecto_id:p.id,orden,acto:g.acto,num,cuenta,especial:esp,gk:k,nombre:g.titulo||esp||'',tipo:'escena',lugar:'',pie_entrada:g.pin||'',pie_salida:g.pout||'',audio:'',luces:'',efectos:'',mic_mano:'',ambiente:'',vestuario:'',notas:'',enlace:'',baile_nombre:'',baile_cancion:'',equipo:'',cancion_url:''};
      nuevas.push(row);o.e=row;creadas++}
  }
  if(nuevas.length&&!(await ins('escenas',nuevas)))return null;
  // las escenas que no están en el guion (hechas a mano) pasan al final, en su orden
  const aparte=escenasDe(p).filter(x=>!par.some(o=>o.e&&o.e.id===x.id));let ord=orden;
  for(const x of aparte){ord++;if(x.orden!==ord)await upd('escenas',x.id,{orden:ord})}
  // canciones: se crean las que faltan, sin tocar las que ya has editado
  const filas=[],pendE=[];
  for(const o of par){
    const e=o.e,ya=DB.numeros.filter(x=>x.escena_id===e.id),claves=new Set(ya.map(x=>norm(x.titulo)+'|'+norm(x.version)));
    let ord2=Math.max(0,...ya.map(x=>x.orden||0));
    const lista=o.g.nums||[];
    lista.forEach(c=>{const kk=norm(c.titulo)+'|'+norm(c.version);const ex=ya.find(q=>norm(q.titulo)+'|'+norm(q.version)===kk);if(ex&&!String(ex.entra||'').trim()&&c.entra)pendE.push([ex.id,c.entra]);if(claves.has(kk))return;claves.add(kk);
      filas.push({id:uid(),proyecto_id:p.id,escena_id:e.id,orden:++ord2,titulo:c.titulo,version:c.version||'',como:(!c.como||c.como==='pista')?'playback':c.como,cantan:[],invitados:'',tipo:c.tipo||'baile',interpretes:c.interp||'',entra:c.entra||'',enlace:lista.length===1&&!ya.length?(e.cancion_url||''):'',audio:'',notas:'',bailarines:[]})});
    if(!lista.length&&!ya.length&&!filas.some(f=>f.escena_id===e.id)&&String(e.baile_nombre||'').trim())
      filas.push({id:uid(),proyecto_id:p.id,escena_id:e.id,orden:1,titulo:e.baile_nombre.trim(),version:'',como:'playback',tipo:'baile',interpretes:'',entra:'',enlace:e.cancion_url||'',audio:'',notas:'',bailarines:[]});
  }
  for(const [id,en] of pendE)await upd('numeros',id,{entra:en});
  if(filas.length&&!(await ins('numeros',filas)))return null;
  return {creadas,cambiadas,canciones:filas.length+pendE.length};
}
/* ---------- acciones ---------- */
const guarda=async(p,patch)=>upd('proyectos',p.id,{reglas:{...(p.reglas||{}),micros:{...microsCfg(p),...patch}}});
export const A_CAN={
  vercomo:el=>{const x=DB.profesores.find(q=>q.id===el.dataset.id);if(!x)return;set_YO(x);view.vercomo=x.id;view.tab='dia';view.sub='hoy';view.gid=null;render()},
  vercomoSalir:()=>{set_YO(null);view.vercomo=null;view.tab='conf';view.conf='profes';render()},
  numabre:el=>{const id=el.dataset.id;view.numOpen=view.numOpen===id?null:id;if(view.numOpen)view.go='num-'+id;render()},
  numdel:async el=>{const x=DB.numeros.find(q=>q.id===el.dataset.id);if(!x||!confirm('¿Eliminar «'+x.titulo+'»?'))return;if(await del('numeros',x.id)){view.numOpen=null;render()}},
  nummueve:async el=>{const x=DB.numeros.find(q=>q.id===el.dataset.id);if(!x)return;const l=DB.numeros.filter(q=>q.escena_id===x.escena_id).sort((a,b)=>(a.orden||0)-(b.orden||0)),i=l.indexOf(x),o=l[i+ +el.dataset.d];if(!o)return toast('Dentro de su escena no se puede mover más. Cambia la escena en el desplegable si hace falta.');const a=x.orden||0,b=o.orden||0;await upd('numeros',x.id,{orden:b===a?b+ +el.dataset.d:b});await upd('numeros',o.id,{orden:a});render()},
  cantandel:async el=>{const x=DB.numeros.find(q=>q.id===el.dataset.id);if(!x)return;if(await upd('numeros',x.id,{cantan:(x.cantan||[]).filter(id=>id!==el.dataset.a)}))render()},
  numtoga:async el=>{const x=DB.numeros.find(q=>q.id===el.dataset.id);if(!x)return;const s=new Set(x.bailarines||[]);s.has(el.dataset.a)?s.delete(el.dataset.a):s.add(el.dataset.a);if(await upd('numeros',x.id,{bailarines:[...s]}))render()},
  numatajo:async el=>{const p=P(),x=DB.numeros.find(q=>q.id===el.dataset.id);if(!x)return;const al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl),v=el.dataset.v;let ids=[];
    if(v==='todos')ids=al.map(a=>a.id);
    else if(v==='a'||v==='b'){const m=Math.ceil(al.length/2);ids=(v==='a'?al.slice(0,m):al.slice(m)).map(a=>a.id)}
    else if(v==='prota')ids=personajesDe(p).filter(q=>tipoPj(p,q)==='prota').map(q=>q.alumno_id).filter(Boolean);
    else if(v==='escena'){const e=DB.escenas.find(q=>q.id===x.escena_id);ids=e?elencoDe(e,'actua').map(r=>(actorDe(r,false)||{}).id).filter(Boolean):[]}
    if(await upd('numeros',x.id,{bailarines:[...new Set(ids)]}))render()},
  micesc:el=>{view.escSub='esc';view.escOpen=el.dataset.id;view.go='esc-'+el.dataset.id;render()},
  micplan:async()=>{const p=P(),r=calcPlan(p);
    if(!r.plan.some(x=>x.w.size)){toast('Para proponer el plan hace falta el guion con sus personajes. Pega el guion y crea los personajes primero.');return}
    if(!confirm('Voy a rellenar el micro de quien habla en cada escena'+(r.proponeFijos?' y a fijar el micro de los protagonistas':'')+'. Lo que hayas puesto a mano en esas escenas se sustituye. ¿Seguimos?'))return;
    if(r.proponeFijos)for(const [id,m] of r.fijos)await upd('personajes',id,{micro:m});
    const nuevos=[],ss0=escenasDe(p);let cambios=0;
    for(const {e,m,w} of r.plan){
      const filas=elencoDe(e,'actua');let o=Math.max(0,...filas.map(x=>x.orden||0));
      const poner=new Map();m.forEach((id,mic)=>poner.set(id,mic));
      for(const id of w.keys()){
        const x=filas.find(q=>q.personaje_id===id),mic=poner.get(id),fijo=r.fijos.has(id);
        const val=fijo?'':(mic||'');
        if(x){if((x.micro||'')!==val){await upd('elenco',x.id,{micro:val});cambios++}}
        else nuevos.push({id:uid(),proyecto_id:e.proyecto_id,escena_id:e.id,tipo:'actua',personaje_id:id,alumno_id:null,micro:val,nota:'',orden:++o});
      }
    }
    // narradores: micro de mano fijo (M1, M2…) y su fila en cada escena donde hablan
    const narr=personajesDe(p).filter(x=>/narrador/i.test(x.nombre)).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),'es')),nm=microsCfg(p).mano,pjs=personajesDe(p);
    for(let i=0;i<narr.length&&i<nm;i++){if(!String(narr[i].micro||'').trim())await upd('personajes',narr[i].id,{micro:'M'+(i+1)});
      for(const e of ss0){const g=escGuion(p,e);if(!g||!g.hablan)continue;const w=Object.entries(g.hablan).filter(([n])=>(pjPorNombre(pjs,n)||{}).id===narr[i].id).reduce((t,[,v])=>t+v,0);
        if(w>=MINP&&!elencoDe(e,'actua').some(q=>q.personaje_id===narr[i].id)&&!nuevos.some(q=>q.escena_id===e.id&&q.personaje_id===narr[i].id))nuevos.push({id:uid(),proyecto_id:e.proyecto_id,escena_id:e.id,tipo:'actua',personaje_id:narr[i].id,alumno_id:null,micro:'',nota:'',orden:99})}}
    if(nuevos.length)await ins('elenco',nuevos);
    toast('Plan propuesto: '+nuevos.length+' apariciones añadidas'+(r.relevos.length?' y '+r.relevos.length+' relevos':'')+(r.avisos.length?'. Hay '+r.avisos.length+' aviso(s)':''));render()},
  pdfdossier:()=>{const p=P();pdfDoc('Dossier técnico - '+p.nombre,htmlDossier(p))},
  renumera:async()=>{const p=P(),ss=escenasDe(p);if(!confirm('Voy a numerar de nuevo las escenas por su posición (1, 2, 3…), saltando las que no cuentan. ¿Seguimos?'))return;let n=0,k=0;for(const e of ss){const num=e.cuenta!==false&&e.tipo!=='descanso'?String(++n):'';if(e.num!==num){await upd('escenas',e.id,{num});k++}}toast(k?k+' escenas renumeradas':'La numeración ya estaba bien');render()},
  guionesc:async()=>{const p=P(),g=guionDe(p);if(!g||!g.datos)return;const d=parseGuion(g.texto);await upd('guiones',g.id,{datos:d});const r=await sincroniza(p,d);if(r){toast(r.creadas+' escenas creadas, '+r.cambiadas+' corregidas, '+r.canciones+' canciones nuevas');render()}},
  guionsync:async()=>{const p=P(),g=guionDe(p);if(!g||!g.datos)return;const d=parseGuion(g.texto);await upd('guiones',g.id,{datos:d});const r=await sincroniza(p,d);if(r){toast(r.creadas+' escenas creadas, '+r.cambiadas+' corregidas, '+r.canciones+' canciones nuevas. No he tocado luces, sonido, vestuario ni notas.');render()}}
};
export const C_CAN={
  numf:async el=>{const x=DB.numeros.find(q=>q.id===el.dataset.id);if(!x)return;const f=el.dataset.f;let v=el.value;if(f==='enlace')v=v.trim()?urlSegura(v):'';else if(f!=='como'&&f!=='tipo'&&f!=='escena_id')v=v.trim();if(await upd('numeros',x.id,{[f]:v}))render()},
  cantanadd:async el=>{const x=DB.numeros.find(q=>q.id===el.dataset.id);if(!x||!el.value)return;const s=new Set(x.cantan||[]);s.add(el.value);if(await upd('numeros',x.id,{cantan:[...s]}))render()},
  numcopia:async el=>{const x=DB.numeros.find(q=>q.id===el.dataset.id),o=DB.numeros.find(q=>q.id===el.value);if(!x||!o)return;if(await upd('numeros',x.id,{bailarines:[...(o.bailarines||[])]}))render()},
  miccfg:async el=>{const p=P(),f=el.dataset.f;let v=f==='on'?el.checked:Math.max(f==='dia'?1:0,Math.min(12,Math.round(+el.value)||0));if(await guarda(p,{[f]:v}))render()}
};
export const F_CAN={
  numnuevo:async d=>{const p=P(),t=String(d.titulo||'').trim();if(!t)return;const l=DB.numeros.filter(q=>q.escena_id===d.escena);const r=await ins('numeros',{proyecto_id:p.id,escena_id:d.escena,orden:Math.max(0,...l.map(x=>x.orden||0))+1,titulo:t,version:'',como:'playback',cantan:[],invitados:'',tipo:d.tipo==='vocal'?'vocal':'baile',interpretes:'',enlace:'',audio:'',notas:'',bailarines:[]});if(r){view.numOpen=r[0].id;toast('Canción añadida');render()}}
};
