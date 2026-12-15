import { DB } from './calculo.js';
import { esc, ins, upd, del, toast, view, P, ordAl } from './datos.js';
import { render } from './marco.js';
import { pdfDoc, pdfHdr, cursoTxt } from './pdf.js';
import { escenasDe, etq, nomEsc, corto, nomLargo, CSS_ESC } from './escaleta.js';
import { conUndo } from './utiles.js';
import { chipTaller, estTaller, tallerDe, sesionesHechas } from './planifica.js';
import { escenoDe, escenoCompleta } from './estado.js';
/* =====================================================================
   Escenografía: catálogo de objetos (escenografía y atrezo) que se reutiliza entre escenas,
   con «lo tengo», responsable y cantidad. La lista general del musical sale sola.
   ===================================================================== */
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9ñ ]+/g,' ').replace(/\s+/g,' ').trim();
const alu=id=>DB.alumnos.find(a=>a.id===id);
const TIPO_N={escenografia:'Decorado',atrezo:'Atrezo',vestuario:'Vestuario'};
export const TIPOS_OBJ=['escenografia','atrezo','vestuario'];
const ES_PROFE='@profe';
/* Responsable de un objeto: un alumno, el profesor (resp_profe) o nadie. En el Taller, el equipo de alumnos. */
export const idsResp=o=>[...new Set([...(Array.isArray(o.equipo)?o.equipo:[]),...(o.alumno_id?[o.alumno_id]:[])])].filter(id=>alu(id));
export const respTxt=o=>{if(o.resp_profe)return 'Profe';const l=idsResp(o);return l.length?corto(alu(l[0]))+(l.length>1?' +'+(l.length-1):''):''};
const respChip=(o,key)=>{const t=respTxt(o);return `<button type="button" class="resp ${t?'':'sin'}" data-act="objabre" data-k="${key}" aria-label="Responsable" title="Responsable: pulsa para elegirlo">${t?esc(t):'＋ responsable'}</button>`};
export const objetosDe=p=>DB.objetos.filter(o=>o.proyecto_id===p.id).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),'es'));
export const objDe=it=>it.objeto_id?DB.objetos.find(o=>o.id===it.objeto_id):null;
const usosDe=o=>DB.items.filter(i=>i.objeto_id===o.id);
const cantMax=o=>Math.max(1,...usosDe(o).map(i=>+i.cantidad||1));
const escDe=id=>DB.escenas.find(e=>e.id===id);
/* ¿se parecen? mismo comienzo (4 letras o más) en alguna palabra, o una contiene a la otra: «espadita», «espadín» ~ «espada» */
const parecidos=(a,b)=>{const x=norm(a),y=norm(b);if(!x||!y||x===y)return false;if(x.includes(y)||y.includes(x))return true;
  const pf=(u,v)=>{let i=0;while(i<u.length&&i<v.length&&u[i]===v[i])i++;return i};
  return x.split(' ').some(u=>y.split(' ').some(v=>Math.min(u.length,v.length)>=3&&pf(u,v)>=Math.max(4,Math.min(u.length,v.length)-2)))};
/* ---------- piezas que usa la escaleta ---------- */
export const circulo=(o)=>o?`<button type="button" class="cir ${o.tengo?'on':''}" data-act="objtengo" data-id="${o.id}" aria-pressed="${!!o.tengo}" aria-label="Lo tengo" title="${o.tengo?'Lo tengo':'Falta: pulsa cuando lo tengas'}"></button>`:'';
export const listaNombres=p=>`<datalist id="objlist">${objetosDe(p).map(o=>`<option value="${esc(o.nombre)}">`).join('')}</datalist>`;
export function panelSug(e,tipo){
  const s=view.objSug;if(!s||s.esc!==e.id||s.tipo!==tipo)return '';
  return `<div class="card sug noprint"><b>«${esc(s.texto)}» se parece a algo que ya tienes. ¿Es lo mismo?</b><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${s.c.map(id=>{const o=DB.objetos.find(q=>q.id===id);return o?`<button class="btn sm gold" data-act="objsug" data-v="${o.id}">Sí, es «${esc(o.nombre)}»</button>`:''}).join('')}<button class="btn sm" data-act="objsug" data-v="nuevo">No, es nuevo</button><button class="btn sm" data-act="objsug" data-v="no">Cancelar</button></div></div>`;
}
async function vincula(e,tipo,o){
  if(DB.items.some(i=>i.escena_id===e.id&&i.objeto_id===o.id)){toast('«'+o.nombre+'» ya está en esta escena. Cambia la cantidad si hace falta más de uno.');return}
  const l=DB.items.filter(i=>i.escena_id===e.id&&i.tipo===tipo),ord=Math.max(-1,...l.map(x=>x.orden||0))+1;
  return ins('items',{proyecto_id:e.proyecto_id,escena_id:e.id,tipo,texto:o.nombre,objeto_id:o.id,cantidad:1,tecnico_id:null,orden:ord});
}
async function creaObjeto(p,tipo,nombre){const r=await ins('objetos',{proyecto_id:p.id,nombre,tipo,tengo:false,alumno_id:null,notas:'',orden:0});return r?r[0]:null}
let enlazando=false;
/* Lo que ya estaba escrito escena por escena se enlaza solo, uniendo los nombres iguales */
export async function enlazaViejos(p){
  if(enlazando)return;const sin=DB.items.filter(i=>i.proyecto_id===p.id&&!i.objeto_id&&String(i.texto||'').trim());if(!sin.length)return;
  enlazando=true;
  try{
    const m=new Map();objetosDe(p).forEach(o=>m.set(norm(o.nombre),o));
    for(const it of sin){const k=norm(it.texto);let o=m.get(k);if(!o){o=await creaObjeto(p,it.tipo,String(it.texto).trim());if(!o)break;m.set(k,o)}await upd('items',it.id,{objeto_id:o.id,texto:o.nombre})}
  }finally{enlazando=false}
  render();
}
export const eqObj=(o,al)=>{const ids=[...new Set([...(Array.isArray(o.equipo)?o.equipo:[]),...(o.alumno_id?[o.alumno_id]:[])])].filter(id=>alu(id));
    return `<div class="chips" style="margin-top:6px">${ids.map(id=>`<span class="eqc">${esc(corto(alu(id)))}<button type="button" class="eqx" data-act="objeqdel" data-id="${o.id}" data-a="${id}" aria-label="Quitar a ${esc(corto(alu(id)))}" title="Quitar">×</button></span>`).join('')}<select class="itc" data-chg="objeq" data-id="${o.id}" aria-label="Añadir alumno al equipo"><option value="">+ Alumno/a</option>${al.filter(a=>!ids.includes(a.id)).map(a=>`<option value="${a.id}">${esc(nomLargo(a))}</option>`).join('')}</select></div>`};
const tallerChk=o=>`<label class="chk" title="Lleva trabajo (cartón, pintura…): sale en el diario de clase y se le asignan varios alumnos" style="white-space:nowrap"><input type="checkbox" ${o.taller?'checked':''} data-chg="objtallertog" data-id="${o.id}"> Taller</label>`;
/* ---------- vista Escenografía ---------- */
const sinEnlazar=p=>DB.items.some(i=>i.proyecto_id===p.id&&!i.objeto_id&&String(i.texto||'').trim());
const selResp=(o,al)=>{const cur=o.resp_profe?ES_PROFE:(o.alumno_id||'');return `<select class="itc" data-chg="objresp" data-id="${o.id}" aria-label="Responsable"><option value="">Sin responsable</option><option value="${ES_PROFE}" ${cur===ES_PROFE?'selected':''}>Profesor/a</option>${al.map(a=>`<option value="${a.id}" ${a.id===cur?'selected':''}>${esc(nomLargo(a))}</option>`).join('')}</select>`};
const MODOS_OBJ=['gen','taller','resp'];
const TIPOS_ADD=[['escenografia','Decorado','cubo, silla, mesa, espejo de pie…'],['atrezo','Atrezo','espada, vaso, bandeja…'],['vestuario','Vestuario','vestido de la reina, capa…']];
const barraAdd=()=>{const t=view.objAdd,p=P(),al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl),T=TIPOS_ADD.find(x=>x[0]===t);
  const btns=`<div class="add-bar noprint"><span class="add-t">Añadir</span>${TIPOS_ADD.map(([k,n])=>`<button type="button" class="add-b ${t===k?'on':''} ab-${k}" data-act="objadd" data-v="${k}">＋ ${n}</button>`).join('')}</div>`;
  if(!T)return btns;
  return btns+`<form data-form="objnuevo" class="add-f noprint ab-${t}"><input type="hidden" name="tipo" value="${t}"><div class="add-r"><label class="add-n">${T[1]}<input class="itx" name="nombre" placeholder="${T[2]}" autocomplete="off" required></label><label>Responsable<select class="itc" name="resp"><option value="">Sin responsable</option><option value="${ES_PROFE}">Profesor/a</option>${al.map(a=>`<option value="${a.id}">${esc(nomLargo(a))}</option>`).join('')}</select></label><label>Escena (opcional)<select class="itc" name="escena"><option value="">Todavía en ninguna</option>${escenasDe(p).map(e=>`<option value="${e.id}">${esc(etq(e)?etq(e)+' · ':'')}${esc(e.nombre)}</option>`).join('')}</select></label></div><div class="row" style="gap:8px"><button class="btn gold">Añadir</button><button type="button" class="btn" data-act="objadd" data-v="">Cerrar</button></div></form>`};
export const segObj=m=>barraAdd()+`<div class="seg noprint" style="margin:0 0 12px;max-width:640px"><button type="button" class="${m==='esc'?'on':''}" data-act="objmodo" data-v="esc">Por escenas</button><button type="button" class="${m==='gen'?'on':''}" data-act="objmodo" data-v="gen">Lista general</button><button type="button" class="${m==='taller'?'on':''}" data-act="objmodo" data-v="taller">Taller</button><button type="button" class="${m==='resp'?'on':''}" data-act="objmodo" data-v="resp">Responsables</button></div>`;
export function vEscenografia(p){
  const modo=MODOS_OBJ.includes(view.objModo)?view.objModo:'esc';
  const ss=escenasDe(p);
  if(!ss.length)return `<div class="card"><b>Primero hacen falta las escenas.</b><p class="muted">Créalas en la pestaña Escenas y luego añade en cada una su escenografía y su atrezo.</p></div>`;
  if(sinEnlazar(p))setTimeout(()=>enlazaViejos(p),0);
  const al=DB.alumnos.filter(a=>a.proyecto_id===p.id).sort(ordAl),sel=(view.objSel||[]).filter(id=>ss.some(e=>e.id===id)),ver=sel.length?ss.filter(e=>sel.includes(e.id)):ss;
  if(modo==='taller')return segObj(modo)+vTaller(p,al);
  if(modo==='resp')return segObj(modo)+vResp(p,al);
  const tot=objetosDe(p).filter(o=>usosDe(o).length),faltan=tot.filter(o=>!o.tengo).length;
  const chips=`<div class="chips noprint" style="margin-bottom:6px"><button type="button" class="tw ${sel.length?'':'on'}" data-act="objselall">Todas</button>${ss.map(e=>`<button type="button" class="tw ${sel.includes(e.id)?'on':''} ${escenoCompleta(e)?'okc':''}" data-act="objsel" data-id="${e.id}" aria-pressed="${sel.includes(e.id)}" title="${esc(nomEsc(e))}">${esc(etq(e)||'·')}</button>`).join('')}</div>`;
  /* fila compacta de un objeto: se despliega al pulsar el nombre */
  const cuerpoIt=(it,o)=>`<div class="or-c"><label class="mut">Cantidad <input class="mic" type="number" min="1" value="${it.cantidad||1}" data-chg="itemcant" data-id="${it.id}" aria-label="Cantidad" style="width:64px"></label>${o?tallerChk(o):''}${o&&!o.taller?selResp(o,al):''}</div>${o&&o.taller?`<div style="padding-left:30px">${eqObj(o,al)}</div>`:''}`;
  const filaIt=it=>{const o=objDe(it),key='i:'+it.id,open=view.objOpen===key,q=+it.cantidad||1;
    return `<div class="or ${o&&o.tengo?'ok':''}"><div class="or-h">${circulo(o)}<button type="button" class="or-n" data-act="objabre" data-k="${key}" aria-expanded="${open}">${esc(o?o.nombre:it.texto)}</button>${q>1?`<span class="chip">×${q}</span>`:''}${o&&o.taller?'<span class="chip">taller</span>':''}${o?respChip(o,key):''}</div>${open?cuerpoIt(it,o):''}</div>`};
  const vacias=sel.length?0:ver.filter(e=>!DB.items.some(i=>i.escena_id===e.id)).length,
    tarjEsc=e=>{const l=DB.items.filter(i=>i.escena_id===e.id).sort((a,b)=>(a.tipo<b.tipo?-1:a.tipo>b.tipo?1:0)||(a.orden||0)-(b.orden||0)),c=escenoDe(e),ok=escenoCompleta(e);
      return `<div class="oc ${ok?'ok':''}"><div class="oc-h"><span class="mg-n">${esc(etq(e)||'·')}</span><b title="${esc(nomEsc(e))}">${esc(e.nombre||'')}</b>${c.tot?`<small>${c.ok}/${c.tot}</small>`:''}${ok?'<span class="tick" title="Toda la escenografía de la escena está conseguida">✓</span>':''}</div>${l.length?l.map(filaIt).join(''):'<div class="muted" style="font-size:13px;padding:6px 0">Sin escenografía ni atrezo apuntados.</div>'}</div>`},
    porEsc=`<div class="og">${(sel.length?ver:ver.filter(e=>DB.items.some(i=>i.escena_id===e.id))).map(tarjEsc).join('')}</div>`+(vacias?`<div class="muted" style="margin:8px 2px">${vacias} escena${vacias>1?'s':''} sin nada apuntado (elígelas arriba para verlas).</div>`:'');
  const filaOb=(o,otros)=>{const us=usosDe(o),cs=[...new Set(us.map(i=>escDe(i.escena_id)).filter(Boolean))].sort((a,b)=>ss.indexOf(a)-ss.indexOf(b)),key='o:'+o.id,open=view.objOpen===key;
    return `<div class="or ${o.tengo?'ok':''}"><div class="or-h">${circulo(o)}<button type="button" class="or-n" data-act="objabre" data-k="${key}" aria-expanded="${open}">${esc(o.nombre)}</button><span class="chip" title="Cantidad que hay que llevar">×${cantMax(o)}</span>${respChip(o,key)}<small>${cs.length?'Esc. '+cs.map(e=>esc(etq(e)||'·')).join(', '):'sin usar'}</small></div>${open?`<div class="or-c"><input class="itx" value="${esc(o.nombre)}" data-chg="objnom" data-id="${o.id}" aria-label="Nombre">${tallerChk(o)}${o.taller?'':selResp(o,al)}<select class="itc" data-chg="objunir" data-id="${o.id}" aria-label="Unir con otro" title="Si es el mismo objeto que otro, únelos"><option value="">Unir con…</option>${otros.map(q=>`<option value="${q.id}">${esc(q.nombre)}</option>`).join('')}</select><button type="button" class="ib" data-act="objdel" data-id="${o.id}" aria-label="Borrar" title="Borrar objeto">×</button></div>${o.taller?`<div style="padding-left:30px">${eqObj(o,al)}</div>`:''}`:''}</div>`};
  const general=TIPOS_OBJ.map(t=>{const l=objetosDe(p).filter(o=>o.tipo===t);if(!l.length)return '';
    return `<div class="sec-l"><span>${TIPO_N[t]}</span><small>${l.filter(o=>o.tengo).length}/${l.length}</small></div><div class="oc ocol">${l.map(o=>filaOb(o,l.filter(q=>q.id!==o.id))).join('')}</div>`}).join('');
  return `<div class="cab-lista"><div><b>${tot.length}</b> <span class="muted">objetos distintos · ${tot.length-faltan} conseguidos${faltan?`, <b>${faltan}</b> por conseguir`:''}</span></div></div>
  <div class="muted" style="font-size:12.5px;margin-bottom:10px">Al añadir un objeto a una escena, elígelo de la lista para reutilizarlo: cuenta una sola vez aunque salga en varias escenas. El circulito marca que ya lo tienes: la fila y la escena se ponen en verde. Pulsa el nombre para ver o cambiar cantidad, taller y responsable.</div>
  ${segObj(modo)}${modo==='esc'?`<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn gold" data-act="pdfobj" data-v="sel">${sel.length?'Imprimir las escenas elegidas':'Imprimir todas las escenas'}</button></div>
  <div class="muted" style="font-size:12.5px;margin-bottom:6px">Elige una o varias escenas, o ninguna para verlas todas.</div>${chips}${porEsc}`:`<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn gold" data-act="pdfobj" data-v="todo">Imprimir la lista general</button></div><div class="muted" style="font-size:12.5px;margin-bottom:6px">Lista única de lo que hay que llevar el día de la función, por orden alfabético. Pulsa un nombre para editarlo.</div>${general||'<div class="card muted">Todavía no hay objetos. Añádelos desde cada escena.</div>'}`}`;
}
/* ---------- PDF ---------- */
/* ---------- Responsables: quién trae qué (y qué falta por asignar) ---------- */
const objsUsados=p=>objetosDe(p);   // todos: un disfraz sin escena también tiene responsable
function gruposResp(p){
  const objs=objsUsados(p),prof=objs.filter(o=>o.resp_profe),sin=objs.filter(o=>!o.resp_profe&&!idsResp(o).length),por=new Map();
  objs.filter(o=>!o.resp_profe).forEach(o=>idsResp(o).forEach(id=>(por.get(id)||por.set(id,[]).get(id)).push(o)));
  const als=[...por.keys()].map(alu).filter(Boolean).sort(ordAl);
  return {objs,prof,sin,als,por};
}
function vResp(p,al){
  const {objs,prof,sin,als,por}=gruposResp(p);
  if(!objs.length)return `<div class="card"><b>Todavía no hay objetos.</b><p class="muted">Añade en cada escena su escenografía, atrezo y vestuario (Escaleta → editar la escena) y aquí verás quién trae cada cosa.</p></div>`;
  const fila=(o,conSel)=>`<div class="or ${o.tengo?'ok':''}"><div class="or-h">${circulo(o)}<span class="rs-n">${esc(o.nombre)}${cantMax(o)>1?` <b>×${cantMax(o)}</b>`:''}</span><span class="chip">${esc(TIPO_N[o.tipo]||'')}</span>${conSel?selResp(o,al):''}</div></div>`;
  const tarj=(tit,l,conSel,cls='')=>`<div class="oc ${cls} ${l.length&&l.every(o=>o.tengo)?'ok':''}"><div class="oc-h"><b>${tit}</b><small>${l.filter(o=>o.tengo).length}/${l.length}</small></div>${l.map(o=>fila(o,conSel)).join('')}</div>`;
  const resumen=`<div class="muted" style="font-size:12.5px;margin-bottom:10px">${objs.length} objetos · ${sin.length?`<b>${sin.length} sin responsable</b>`:'todos con responsable'} · ${objs.filter(o=>o.tengo).length} conseguidos. El círculo marca que ya lo tenéis.</div>`;
  return `<div class="row noprint" style="align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="btn gold" data-act="pdfobj" data-v="resp">PDF: qué trae cada uno</button></div>${resumen}<div class="og">${sin.length?tarj('Sin responsable',sin,true,'sinresp'):''}${prof.length?tarj('Profesor/a',prof,false):''}${als.map(a=>tarj(esc(nomLargo(a)),por.get(a.id),false)).join('')}</div>`;
}
function htmlResp(p){
  const {objs,prof,sin,als,por}=gruposResp(p),ss=escenasDe(p);
  const bloque=(tit,l)=>l.length?`<div class="ev"><div class="evh"><span>${tit}</span><span class="mut">${l.length} objeto${l.length>1?'s':''}</span></div><table class="cue"><tbody>${l.map(o=>{const cs=[...new Set(usosDe(o).map(i=>escDe(i.escena_id)).filter(Boolean))].sort((a,b)=>ss.indexOf(a)-ss.indexOf(b));return `<tr><td style="width:4%">${o.tengo?'☑':'☐'}</td><td>${esc(o.nombre)}${cantMax(o)>1?' <b>×'+cantMax(o)+'</b>':''}${o.notas?`<div class="mut">${esc(o.notas)}</div>`:''}</td><td style="width:16%" class="mut">${esc(TIPO_N[o.tipo]||'')}</td><td style="width:22%" class="mut">Esc. ${cs.map(e=>esc(etq(e)||'·')).join(', ')}</td></tr>`}).join('')}</tbody></table></div>`:'';
  return pdfHdr('Qué trae cada uno',`${esc(p.nombre)} · ${cursoTxt(p)}`)+(objs.length?bloque('<b>Profesor/a</b>',prof)+als.map(a=>bloque('<b>'+esc(nomLargo(a))+'</b>',por.get(a.id))).join('')+bloque('<b>Sin responsable</b>',sin):'<div class="mut" style="margin-top:14px">Todavía no hay objetos apuntados.</div>')+`<style>${CSS_ESC}</style>`;
}
export function htmlObj(p,modo){
  if(modo==='resp')return htmlResp(p);
  const ss=escenasDe(p),sel=(view.objSel||[]).filter(id=>ss.some(e=>e.id===id)),ver=modo==='todo'||!sel.length?ss:ss.filter(e=>sel.includes(e.id));
  const ids=new Set(ver.map(e=>e.id));
  const caja=o=>o.tengo?'☑':'☐';
  const resp=o=>esc(respTxt(o));
  const sec=ver.filter(e=>(sel.length&&modo!=='todo')||DB.items.some(i=>i.escena_id===e.id)).map(e=>{const l=DB.items.filter(i=>i.escena_id===e.id).sort((a,b)=>(a.tipo<b.tipo?-1:a.tipo>b.tipo?1:0)||(a.orden||0)-(b.orden||0));
    return `<div class="ev"><div class="evh"><span><span class="chip y">${esc(etq(e)||'·')}</span> ${esc(e.nombre)}</span></div>${l.length?`<table class="cue"><tbody>${l.map(it=>{const o=objDe(it);return `<tr><td style="width:4%">${o?caja(o):'☐'}</td><td>${esc(o?o.nombre:it.texto)}${(+it.cantidad||1)>1?' <b>×'+it.cantidad+'</b>':''}</td><td style="width:16%" class="mut">${esc(TIPO_N[it.tipo]||'')}</td><td style="width:22%">${o?resp(o):''}</td></tr>`}).join('')}</tbody></table>`:'<div class="mut">Nada apuntado.</div>'}</div>`}).join('');
  const objs=objetosDe(p).filter(o=>usosDe(o).some(i=>ids.has(i.escena_id)));
  const lista=TIPOS_OBJ.map(t=>{const l=objs.filter(o=>o.tipo===t);if(!l.length)return '';
    return `<h3>${TIPO_N[t]}</h3><table class="cue"><thead><tr><th style="width:4%"></th><th>Objeto</th><th style="width:8%">Cant.</th><th style="width:20%">Escenas</th><th style="width:22%">Responsable</th></tr></thead><tbody>${l.map(o=>{const us=usosDe(o).filter(i=>ids.has(i.escena_id)),cs=[...new Set(us.map(i=>escDe(i.escena_id)).filter(Boolean))].sort((a,b)=>ss.indexOf(a)-ss.indexOf(b));return `<tr><td>${caja(o)}</td><td>${esc(o.nombre)}</td><td><b>${Math.max(1,...us.map(i=>+i.cantidad||1))}</b></td><td>${cs.map(e=>esc(etq(e)||'·')).join(', ')}</td><td>${resp(o)}</td></tr>`}).join('')}</tbody></table>`}).join('');
  const titulo=ver.length===ss.length?'todo el musical':ver.length===1?'escena '+(etq(ver[0])||ver[0].nombre):'escenas '+ver.map(e=>etq(e)||'·').join(', ');
  const gen=view.objModo==='gen'||modo==='todo'&&view.objModo==='gen';
  return pdfHdr('Escenografía, atrezo y vestuario · '+(gen?'lista general':titulo),`${esc(p.nombre)} · ${cursoTxt(p)}`)+(gen?`<h3>Lista de lo que hace falta</h3>${lista||'<div class="mut">Nada apuntado.</div>'}`:`${sec||'<div class="mut">Nada apuntado.</div>'}`)+`<style>${CSS_ESC}</style>`;
}
/* ---------- acciones ---------- */
const guardaSel=s=>{view.objSel=s;render()};
export const A_OBJ={
  objadd:el=>{view.objAdd=el.dataset.v&&view.objAdd!==el.dataset.v?el.dataset.v:'';render();if(view.objAdd)setTimeout(()=>{const i=document.querySelector('.add-f input[name=nombre]');if(i)i.focus()},30)},
  objabre:el=>{view.objOpen=view.objOpen===el.dataset.k?null:el.dataset.k;render()},
  objtaller:async el=>{if(await upd('objetos',el.dataset.id,{taller:false}))render()},
  objeqdel:async el=>{const o=DB.objetos.find(q=>q.id===el.dataset.id);if(!o)return;const e=(Array.isArray(o.equipo)?o.equipo:[]).filter(x=>x!==el.dataset.a);const ch={equipo:e};if(o.alumno_id===el.dataset.a)ch.alumno_id=null;if(await conUndo('objeq',['objetos'],()=>upd('objetos',o.id,ch)))render()},
  objtengo:async el=>{const o=DB.objetos.find(q=>q.id===el.dataset.id);if(o&&await upd('objetos',o.id,{tengo:!o.tengo}))render()},
  objsel:el=>{const s=new Set(view.objSel||[]);s.has(el.dataset.id)?s.delete(el.dataset.id):s.add(el.dataset.id);guardaSel([...s])},
  objselall:()=>guardaSel([]),
  objestado:async el=>{const o=DB.objetos.find(q=>q.id===el.dataset.id);if(!o)return;const v=el.dataset.v;if(await upd('objetos',o.id,{taller_estado:v,tengo:v==='pulida'}))render()},
  objmodo:el=>{view.objModo=MODOS_OBJ.includes(el.dataset.v)?el.dataset.v:'esc';render()},
  objdel:async el=>{const o=DB.objetos.find(q=>q.id===el.dataset.id);if(!o)return;const n=usosDe(o).length;if(!confirm('¿Borrar «'+o.nombre+'»'+(n?' de las '+n+' escena(s) donde sale':'')+'?'))return;DB.items=DB.items.filter(i=>i.objeto_id!==o.id);if(await del('objetos',o.id))render()},
  objsug:async el=>{const s=view.objSug;view.objSug=null;if(!s||el.dataset.v==='no')return render();const e=escDe(s.esc),p=P();if(!e)return render();
    let o=el.dataset.v==='nuevo'?await creaObjeto(p,s.tipo,s.texto):DB.objetos.find(q=>q.id===el.dataset.v);if(o)await vincula(e,s.tipo,o);render()},
  pdfobj:el=>{const p=P();pdfDoc('Escenografía - '+p.nombre,htmlObj(p,el.dataset.v))}
};
/* ---------- Taller: lo que lleva trabajo y quién lo hace ---------- */
function vTaller(p,al){
  const l=tallerDe(p),h=sesionesHechas(p),libres=objetosDe(p).filter(o=>!o.taller);
  const fila=o=>{const n=h.get('o:'+o.id)||0;
    return `<div class="card" style="margin-bottom:8px"><div class="erow">${circulo(o)}<input class="itx" value="${esc(o.nombre)}" data-chg="objnom" data-id="${o.id}" aria-label="Nombre"><div class="tsel" role="group" aria-label="Estado del trabajo">${[['sin','Sin empezar'],['medias','En proceso'],['pulida','Terminado']].map(([k,l])=>`<button type="button" class="${estTaller(o,h).est===k?'on '+k:''}" data-act="objestado" data-id="${o.id}" data-v="${k}">${l}</button>`).join('')}</div><small class="muted" style="min-width:70px">${n?n+(n===1?' sesión':' sesiones'):'sin trabajar'}</small><button type="button" class="ib" data-act="objtaller" data-id="${o.id}" aria-label="Quitar del taller" title="Quitar del taller (no se borra el objeto)">×</button></div>${eqObj(o,al)}</div>`};
  const sin=l.filter(o=>!o.tengo&&!(h.get('o:'+o.id))).length,pr=l.filter(o=>!o.tengo&&(h.get('o:'+o.id))).length,fin=l.filter(o=>o.tengo).length;
  return `<div class="cab-lista"><div><b>${l.length}</b> <span class="muted">trabajos de taller · ${fin} terminados${pr?`, ${pr} en proceso`:''}${sin?`, ${sin} sin empezar`:''}</span></div></div>
  <div class="muted" style="font-size:12.5px;margin-bottom:10px">Aquí van solo los objetos que se fabrican con trabajo (la batería de cartón, el cartel…). Una mesa o una silla no hace falta. Salen en el diario de clase para apuntar cuándo se trabaja en ellos; el circulito los marca como terminados.</div>
  ${l.map(fila).join('')||'<div class="card muted">Todavía no hay trabajos de taller.</div>'}
  <form data-form="objtaller" class="card noprint" style="margin-top:12px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label style="flex:2;min-width:180px">Nuevo trabajo de taller<input class="itx" name="nombre" placeholder="Batería de cartón" required></label><button class="btn gold" type="submit">Añadir</button></div>${libres.length?`<label style="margin-top:10px;display:block">…o marca uno que ya está en la lista<select data-chg="objtallerex"><option value="">Elegir objeto…</option>${libres.map(o=>`<option value="${o.id}">${esc(o.nombre)}</option>`).join('')}</select></label>`:''}</form>`;
}
export const C_OBJ={
  objtallertog:async el=>{if(await upd('objetos',el.dataset.id,{taller:el.checked})){toast(el.checked?'Añadido al Taller: asigna alumnos aquí o en la pestaña Taller':'Quitado del Taller');render()}},
  objtallerex:async el=>{if(!el.value)return;if(await upd('objetos',el.value,{taller:true}))render()},
  objeq:async el=>{const o=DB.objetos.find(q=>q.id===el.dataset.id);if(!o||!el.value)return;const e=[...(Array.isArray(o.equipo)?o.equipo:[])];if(!e.includes(el.value))e.push(el.value);if(await upd('objetos',o.id,{equipo:e}))render()},
  itemcant:async el=>{const n=Math.max(1,Math.round(+el.value)||1);if(await upd('items',el.dataset.id,{cantidad:n}))render()},
  objresp:async el=>{const v=el.value,ch=v===ES_PROFE?{alumno_id:null,resp_profe:true}:{alumno_id:v||null,resp_profe:false};if(await upd('objetos',el.dataset.id,ch))render()},
  objnom:async el=>{const o=DB.objetos.find(q=>q.id===el.dataset.id),v=el.value.trim();if(!o)return;if(!v)return render();
    const otro=DB.objetos.find(q=>q.id!==o.id&&q.proyecto_id===o.proyecto_id&&norm(q.nombre)===norm(v));
    if(otro){if(confirm('Ya existe «'+otro.nombre+'». ¿Los uno en un solo objeto?'))return A_OBJ_unir(o,otro);return render()}
    if(await upd('objetos',o.id,{nombre:v})){for(const i of usosDe(o))await upd('items',i.id,{texto:v});render()}},
  objunir:async el=>{const o=DB.objetos.find(q=>q.id===el.dataset.id),t=DB.objetos.find(q=>q.id===el.value);if(!o||!t)return;if(confirm('¿Unir «'+o.nombre+'» con «'+t.nombre+'»? Quedará un solo objeto, «'+t.nombre+'».'))A_OBJ_unir(o,t);else render()}
};
async function A_OBJ_unir(o,t){
  const sc=new Set(usosDe(t).map(i=>i.escena_id));
  for(const i of usosDe(o)){
    if(sc.has(i.escena_id)){const e=usosDe(t).find(x=>x.escena_id===i.escena_id);await upd('items',e.id,{cantidad:Math.max(+e.cantidad||1,+i.cantidad||1)});DB.items=DB.items.filter(x=>x.id!==i.id);await del('items',i.id)}
    else await upd('items',i.id,{objeto_id:t.id,texto:t.nombre})}
  if(o.tengo&&!t.tengo)await upd('objetos',t.id,{tengo:true});
  if(!t.alumno_id&&o.alumno_id)await upd('objetos',t.id,{alumno_id:o.alumno_id});
  await del('objetos',o.id);render();
}
export const F_OBJ={
  objnuevo:async d=>{const p=P(),n=String(d.nombre||'').trim(),tipo=TIPOS_OBJ.includes(d.tipo)?d.tipo:'escenografia';if(!n)return;
    const ex=objetosDe(p).find(o=>norm(o.nombre)===norm(n)&&o.tipo===tipo);if(ex){toast('«'+ex.nombre+'» ya está en la lista.');return}
    const prof=d.resp===ES_PROFE,r=await ins('objetos',{proyecto_id:p.id,nombre:n,tipo,tengo:false,alumno_id:prof||!d.resp?null:d.resp,resp_profe:prof,notas:'',orden:0,equipo:[]});
    if(!r)return;const o=r[0],e=d.escena&&escDe(d.escena);if(e&&o)await vincula(e,tipo,o);
    toast('«'+n+'» añadido');render();setTimeout(()=>{const i=document.querySelector('.add-f input[name=nombre]');if(i)i.focus()},30)},
  objtaller:async d=>{const p=P(),n=String(d.nombre||'').trim();if(!n)return;const ex=objetosDe(p).find(o=>norm(o.nombre)===norm(n));
    if(ex){if(await upd('objetos',ex.id,{taller:true}))render();return}
    const r=await ins('objetos',{proyecto_id:p.id,nombre:n,tipo:'escenografia',tengo:false,alumno_id:null,notas:'',orden:0,taller:true,equipo:[]});if(r)render()},
  escitem:async d=>{const p=P(),e=escDe(d.escena),t=String(d.texto||'').trim();if(!e||!t)return;
    const k=norm(t),exacto=objetosDe(p).find(o=>norm(o.nombre)===k);
    if(exacto){if(await vincula(e,d.tipo,exacto)){render();const i=document.getElementById('ni-'+e.id+'-'+d.tipo);if(i)i.focus()}return}
    const c=objetosDe(p).filter(o=>parecidos(o.nombre,t)).map(o=>o.id);
    if(c.length){view.objSug={esc:e.id,tipo:d.tipo,texto:t,c};view.escOpen=e.id;render();return}
    const o=await creaObjeto(p,d.tipo,t);if(o&&await vincula(e,d.tipo,o)){render();const i=document.getElementById('ni-'+e.id+'-'+d.tipo);if(i)i.focus()}}
};
