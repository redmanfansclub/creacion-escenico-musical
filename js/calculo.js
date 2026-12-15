import { cerrDia, fecha } from './datos.js';
/*<calc>*/
export const COLORES=['verde','lima','amarillo','naranja','rojo'];
export const MOTIVOS_DEF=[['Uso del móvil','dia'],['Habla durante las explicaciones o los ensayos','dia'],['Interrumpe o molesta a los compañeros','dia'],['Falta de respeto a compañeros o profesorado','ambos'],['No realiza la tarea asignada','ambos'],['Se ausenta de su tarea o de su grupo','dia'],['Pierde el tiempo','dia'],['No atiende a las indicaciones','dia'],['No colabora con su equipo','ambos'],['No trae el material','dia'],['No se sabe el texto, la coreografía o su parte','rol'],['No cumple los plazos o las tareas de su rol','rol'],['Uso inadecuado del material o del espacio','ambos'],['Llega tarde','dia'],['Llamada de atención reiterada','ambos']].map(([n,a])=>({n,a}));
export const HOJA_DEF={verde:'Excelente. Participa con iniciativa, atiende, cumple su tarea y ayuda al grupo.',lima:'Muy bien. Trabaja con constancia y colabora; algún despiste puntual.',amarillo:'Suficiente. Cumple lo básico, pero necesita recordatorios o se despista con frecuencia.',naranja:'Hay que mejorar. Trabaja poco o interrumpe parte de la sesión. Se anota el motivo.',rojo:'Insuficiente. Apenas trabaja o dificulta el trabajo del grupo durante la sesión. Se anota el motivo.'};
export const NOMBRE_COLOR={verde:'Verde',lima:'Lima',amarillo:'Amarillo',naranja:'Naranja',rojo:'Rojo'};
export const MK={marca:{arr:()=>DB.marcas,t:'marcas',ambito:'dia'},val:{arr:()=>DB.valoraciones,t:'valoraciones',ambito:'rol'},apm:{arr:()=>DB.apMarcas,t:'apMarcas',ambito:'dia'},apv:{arr:()=>DB.apValoraciones,t:'apValoraciones',ambito:'rol'},mrol:{arr:()=>DB.marcas,t:'marcas',ambito:'dia'}};
export const pendMotivo=m=>(m.color==='naranja'||m.color==='rojo')&&Array.isArray(m.motivos)&&m.motivos.length===0;
export const pendMotivoRol=m=>!!m&&!!m.colores_rol&&Object.entries(m.colores_rol).some(([r,c])=>(c==='naranja'||c==='rojo')&&!(((m.motivos_rol||{})[r])||[]).length);
export const REGLAS_DEF={
  rubrica:{verde:10,lima:8,amarillo:6,naranja:4,rojo:2},
  bonus:{verde:1,lima:0.75,amarillo:0.5,naranja:0.25,rojo:0},
  pesos_eval:[30,30,40],
  falta_sj_resta:0.5, falta_sj_cuenta_cero:true,
  escala_just:[0,0,0,0.5,0.7,1,1.5,2], mas_just_resta:0.5,
  aviso_amarillo:3, aviso_rojo:5,
  vico_peso:30, vico_w:[1,2], vico_tope:4, vico_tope_activo:true,
  motivos:MOTIVOS_DEF, hoja:HOJA_DEF, texto_calculo:'',
  peso_diaria:68.75, peso_actuacion:20,
  patro:{grande:100,mediano:50,minimo:10}, entradas:[{n:'Butaca',p:5},{n:'Palco de platea',p:3},{n:'General',p:2}], funciones:['Función 1 (puerta cerrada)','Función 2'], drive:''
};
export let DB={proyectos:[],alumnos:[],roles:[],asignaciones:[],sesiones:[],marcas:[],eventos:[],vico:[],notas:[],valoraciones:[],resultados:[],cierres:[],profesores:[],grupos:[],cierresDia:[],evGrupo:[],apMarcas:[],apValoraciones:[],enlaces:[],cuentas:[],tramites:[],escenas:[],personajes:[],tecnicos:[],elenco:[],items:[],archivo:[],guiones:[],diario:[],diarioNotas:[],numeros:[],objetos:[],pases:[],tareas:[],presentaciones:[]};
export function reglas(p){const r=(p&&p.reglas)||{};return {...REGLAS_DEF,...r,rubrica:{...REGLAS_DEF.rubrica,...(r.rubrica||{})},bonus:{...REGLAS_DEF.bonus,...(r.bonus||{})},hoja:{...HOJA_DEF,...(r.hoja||{})}}}
export function penalJust(n,r){if(n<=2)return 0;const e=r.escala_just;return n<e.length?e[n]:e[e.length-1]+r.mas_just_resta*(n-(e.length-1))}
export const asgEvs=x=>Array.isArray(x.evals)?x.evals.map(Number):[1,2,3];
/* Los dos topes de un rol para un alumno: día a día y valoración del rol. Una nota adaptada sustituye a los dos. */
export const topesDe=(ro,x)=>{const ad=!!x&&x.valor_adaptado!==null&&x.valor_adaptado!==undefined&&x.valor_adaptado!=='';if(ad){const v=Number(x.valor_adaptado);return {dia:v,rol:v,ad:true}}const d=ro&&ro.tope_dia!==null&&ro.tope_dia!==undefined?Number(ro.tope_dia):10,r=ro&&ro.tope_rol!==null&&ro.tope_rol!==undefined?Number(ro.tope_rol):10;return {dia:d,rol:r,ad:false}};
export const fmtTopes=(ro,x)=>{const t=topesDe(ro,x),f=v=>String(Math.round(v*10)/10).replace('.',',');return (t.dia===t.rol?f(t.dia):f(t.dia)+' · '+f(t.rol))+(t.ad?' · adaptado':'')};
/* Qué hace cada rol, en palabras de clase (se enseña al asignarlo) */
const DESC={'actor/actriz':'Sale en escena. Elige si es principal o secundario.','narrador/a':'Sale en escena y ensaya las escenas.','bailarin/a':'Sale en escena bailando.','coreografo/a':'Monta y dirige un baile; también sale en escena.','interprete en directo':'Toca o canta en directo durante la función.','escenografo/a':'Piensa y diseña los decorados y además trabaja como técnico. Es el arquitecto que dirige a los albañiles; el día de la función vigila a los técnicos y a los actores.','tecnico de decorados':'Construye los decorados trabajando en clase (cortar, pegar, pintar). El día de la función apenas actúa.','regidor/a':'Controla los ensayos en clase. En la función no tiene un papel fijo.','presentador/a':'Solo habla al principio y al final; no se ensaya.','extra':'Aparece en escena sin un papel principal.','vestuario':'Prepara el vestuario.','tecnico de sonido y luces':'Pone las canciones y las luces.','prensa, carteleria y redes':'Cartel, prensa y redes sociales.'};
const sinT=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const descRol=(ro,x)=>{if(!ro)return '';const t=topesDe(ro,x),f=v=>String(Math.round(v*10)/10).replace('.',','),base=DESC[sinT(ro.nombre)]||'';
  const tp=esSuple(ro)&&!t.ad?'Es un suplemento: suma como máximo '+f(Math.max(t.dia,t.rol))+' puntos y sirve para subir nota.':t.dia===t.rol?'Suma hasta '+f(t.dia)+' puntos.':'El día a día suma hasta '+f(t.dia)+' puntos y su valoración final, hasta '+f(t.rol)+'.';
  return (base?base+' ':'')+tp+(t.ad?' (Nota adaptada.)':'')};
/* Suplemento: un rol que solo suma (máx. 5) para subir nota, no sustituye a los de escena */
export const esSuple=ro=>!!ro&&Number(ro.tope_dia??10)<=5&&Number(ro.tope_rol??10)<=5;
/* Chico o chica por el nombre de pila (se puede corregir en la ficha del alumno: pe_alumnos.genero) */
const NM=new Set(('alex alejandro alberto alfonso alonso andres angel antonio bilal carlos cesar cristian cristobal daniel david diego eduardo elvin emilio enrique fernando francisco gabriel gonzalo guillermo hugo ismael ivan izan jaime javier jesus joaquin jorge jose juan julian lucas luis manuel marcos mario martin mateo miguel mohammed mohamed mohamad nicolas oscar pablo pedro rafael raul ricardo roberto rodrigo ruben samuel santiago saul sergio sylvester victor vicente yassine youssef adam amin omar ayoub hamza ilyas karim rayan sofiane aitor adrian aaron borja dario esteban fabian felix ian iker jon leo marc moises noel oliver pascual patricio salvador tomas unai xavier cheis maykel kevin brian dylan nelson hector yariel'.split(' ')));
const FM=new Set(('aya wissal wisal hanane hanan ikhlas ines irene isabel julia laura lidia lola lucia luisa luna maria marina marta mireia monica nadia natalia noelia nuria olga paula pilar raquel rebeca rocio rosa sandra sara silvia sofia sonia teresa vanesa vera victoria yolanda alba alicia ana anais andrea angela angeles carmen carolina catalina celia claudia cristina daniela elena eva emma estefania fatima gema ines jessica joana lorena mar marisol miriam naiara nerea noa patricia sheila africa abril aida aitana ainhoa alma amparo ariadna beatriz berta blanca candela carla clara dolores eugenia fiona gloria guadalupe helena irina jana jenifer judith kenza leire lina lourdes lucia manuela maite mercedes nayara nuria paloma rita sabrina salma samira soraya susana tania triana valeria veronica yasmin zoe ximena elsa diana julieth emily alejandra mary agyapomaa adelia reina michelle erika luzmila amira lisbeth pamela jazmin alexandra christabel elisa myriam anahi jaycee jovia gyasewaa'.split(' ')));
const sinTilde=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function generoDe(a){
  if(!a)return 'm';if(a.genero==='m'||a.genero==='f')return a.genero;
  const nom=String(a.nombre||''),pila=sinTilde(nom.includes(',')?nom.split(',').slice(1).join(' '):nom).replace(/[^a-z ]/g,' ').trim().split(/\s+/).filter(Boolean);
  for(const w of pila){if(FM.has(w))return 'f';if(NM.has(w))return 'm'}
  const w=pila[0]||'';return /a$/.test(w)?'f':'m';
}
/* Nombre de un rol para un alumno: «Actor/Actriz» se muestra como Actor o Actriz, con su nivel */
export const rolNom=(ro,x,a)=>{const n=String((ro&&ro.nombre)||'?');if(!/^actor\/actriz$/i.test(n))return n;const f=generoDe(a)==='f',niv=x&&x.nivel;return (f?'Actriz':'Actor')+(niv==='principal'?' principal':niv==='secundario'?(f?' secundaria':' secundario'):'')};
export const rolesAsig=(aid,ev)=>DB.asignaciones.filter(x=>x.alumno_id===aid&&asgEvs(x).includes(ev)).map(x=>x.rol_id);
export function rolesPorDefecto(aid,ev,fecha){
  const asig=rolesAsig(aid,ev);if(!asig.length)return [];
  const prev=DB.marcas.filter(m=>m.alumno_id===aid&&Array.isArray(m.roles_dia)&&m.roles_dia.length).map(m=>({m,se:DB.sesiones.find(x=>x.id===m.sesion_id)})).filter(x=>x.se&&x.se.evaluacion===ev&&!x.se.sin_clase&&x.se.fecha<fecha).sort((x,y)=>y.se.fecha.localeCompare(x.se.fecha));
  for(const {m} of prev){const r=m.roles_dia.filter(x=>asig.includes(x));if(r.length)return r}
  return asig.length===1?asig:[];
}
export const pendRol=(m,ev)=>!!m&&m.color!=='falta'&&m.color!=='falta_j'&&rolesAsig(m.alumno_id,ev).length>1&&!(Array.isArray(m.roles_dia)&&m.roles_dia.some(x=>rolesAsig(m.alumno_id,ev).includes(x)));
export const apDe=(sid,aid)=>DB.apMarcas.find(x=>x.sesion_id===sid&&x.alumno_id===aid);
export const marcaDe=(sid,aid)=>{const mt=DB.marcas.find(x=>x.sesion_id===sid&&x.alumno_id===aid),ap=apDe(sid,aid);
  if(mt){if(mt.elige_ap&&ap&&mt.color!=='falta'&&mt.color!=='falta_j')return {...mt,color:ap.color,motivos:ap.motivos,colores_rol:null,via:'apoyo'};return mt}
  return ap?{id:ap.id,sesion_id:sid,alumno_id:aid,color:ap.color,motivo:ap.motivo,motivos:ap.motivos,via:'apoyo',soloAp:true}:null};
export const apVal=(aid,rid,ev)=>DB.apValoraciones.find(v=>v.alumno_id===aid&&v.rol_id===rid&&Number(v.evaluacion)===ev);
export const valEf=(aid,rid,ev)=>{const t=DB.valoraciones.find(v=>v.alumno_id===aid&&v.rol_id===rid&&Number(v.evaluacion)===ev),ap=apVal(aid,rid,ev);
  if(t)return t.elige_ap&&ap?{...t,color:ap.color,via:'apoyo'}:t;return ap?{...ap,via:'apoyo',soloAp:true}:null};
/* Nota 0-10 de una valoración (rol o actuación de grupo); si solo tiene color, su equivalente de la rúbrica */
export const notaDe=(p,v)=>{if(!v)return null;if(v.nota!==null&&v.nota!==undefined&&v.nota!=='')return Number(v.nota);const c=v.color;return c&&reglas(p).rubrica[c]!==undefined?Number(reglas(p).rubrica[c]):null};
/* El color que refleja una nota (para lo que sigue usando colores) */
export const colorDeNota=n=>n>=9?'verde':n>=7?'lima':n>=5?'amarillo':n>=3?'naranja':'rojo';
export const evCerrada=(p,e,gid)=>DB.cierres.some(c=>c.proyecto_id===p.id&&c.grupo_id===gid&&Number(c.evaluacion)===e&&c.cerrada);
export function valEvento(p,e,a){
  const r=reglas(p),x=DB.resultados.find(q=>q.evento_id===e.id&&q.alumno_id===a.id),es=x?x.estado:'participa';
  if(es==='falta'||es==='noaplica')return {v:0,falta:true};
  if(es==='falta_j'){const m=x.valor_manual;return (m===null||m===undefined||m==='')?{v:null,faltaJ:true,sinValor:true}:{v:Number(m),faltaJ:true}}
  if(COLORES.includes(es))return {v:Number(r.rubrica[es]),c:es};
  const gr=DB.evGrupo.find(q=>q.evento_id===e.id&&q.grupo_id===a.grupo_id),g=notaDe(p,gr);
  if(es==='penalizado')return g===null?{v:null,sinNota:true,pen:true}:{v:g/2,pen:true,g};
  return g!==null?{v:g,c:colorDeNota(g),g}:{v:null,sinNota:true};
}
export function calcActuacion(p,a,ev){
  const evs=DB.eventos.filter(e=>e.proyecto_id===p.id&&Number(e.evaluacion)===ev);let sw=0,sv=0;
  const items=evs.map(e=>{const w=Number(e.peso??1)||1,r=valEvento(p,e,a);if(r.v!==null){sv+=r.v*w;sw+=w}return {e,...r}});
  return {nota:sw?sv/sw:null,items};
}
export const rolesActivos=(m,roles)=>{if(m&&Array.isArray(m.roles_dia)&&m.roles_dia.length){const a=roles.filter(x=>m.roles_dia.includes(x.rolId));if(a.length)return a}return roles};
export function calcEval(p,a,ev){
  const r=reglas(p);
  const ses=DB.sesiones.filter(s=>s.proyecto_id===p.id&&s.evaluacion===ev&&cerrDia(s,a.grupo_id)&&!s.sin_clase&&!s.no_eval);
  const pd=Math.max(0,Math.min(100,Number(r.peso_diaria)))/100,pr=1-pd;
  /* Cada rol tiene dos topes: lo máximo que suma el día a día y lo máximo que suma su valoración final.
     La nota de un día es la suma de (carita × tope/10) de los roles que ha hecho, cortada en 10; la valoración de los roles, igual. */
  const roles=DB.asignaciones.filter(x=>x.alumno_id===a.id&&asgEvs(x).includes(ev)).map(x=>{const ro=DB.roles.find(q=>q.id===x.rol_id)||{};const t=topesDe(ro,x);const va=valEf(a.id,x.rol_id,ev);return {nombre:ro.nombre?rolNom(ro,x,a):'(rol borrado)',rolId:x.rol_id,tDia:t.dia,tRol:t.rol,valor:t.dia,adaptado:t.ad,val:va?va.color:null,vn:va?notaDe(p,va):null,dias:0}});
  let sum=0,n=0,fsj=0,fsjW=0,fj=0,dSumW=0;
  ses.forEach(s=>{
    const w=Number(s.peso??1);
    const m=marcaDe(s.id,a.id);const c=m?m.color:'verde';
    if(c==='falta_j'){fj++;return}
    if(c==='falta'){fsj++;fsjW+=w;if(r.falta_sj_cuenta_cero)n+=w;return}
    const cv=Number(r.rubrica[c]);sum+=cv*w;n+=w;
    let ds=0;rolesActivos(m,roles).forEach(x=>{const cr=m&&m.colores_rol&&m.colores_rol[x.rolId],cvx=cr?Number(r.rubrica[cr]):cv;ds+=cvx*x.tDia/10;x.dias++});
    dSumW+=Math.min(10,ds)*w;
  });
  const media=n?sum/n:10;
  const maxDia=Math.min(10,roles.reduce((t,x)=>t+x.tDia,0)),maxRol=Math.min(10,roles.reduce((t,x)=>t+x.tRol,0));
  const base=maxDia;
  const D=n?dSumW/n:maxDia;
  const pendV=roles.filter(x=>!x.val).length,todoVal=roles.length>0&&!pendV;
  const R=todoVal?Math.min(10,roles.reduce((t,x)=>t+x.tRol*x.vn/10,0)):null;
  /* Las faltas y la actitud del día solo bajan la parte del día a día; la nota de rol es independiente de ellas */
  const dayP=todoVal?pd*D:D,rolP=todoVal?pr*R:0;
  const bruto=dayP+rolP;
  const pen=fsjW*r.falta_sj_resta+penalJust(fj,r);
  const real=Math.max(0,dayP-pen)+rolP;
  const diaScore=ses.length?Math.min(10,Math.max(0,todoVal?D-(pd>0?pen/pd:pen):Math.max(0,D-pen))):null,rolScore=todoVal?R:null;
  const clase=ses.length?Math.min(10,real):null;
  const ac=calcActuacion(p,a,ev),cerrada=evCerrada(p,ev,a.grupo_id),wA=Math.max(0,Math.min(100,Number(r.peso_actuacion)))/100;
  /* La nota de la evaluación es la suma de lo que ya está puesto, cada parte con su porcentaje real:
     día a día × (1-act)·pd + roles × (1-act)·pr + actuación × act. Si la evaluación tiene actuación y aún no tiene nota,
     ese hueco vale 0 (nunca puede llegar a la nota completa) y la nota sale como provisional. Toda evaluación reserva su porcentaje para la actuación (un ensayo general o una clase en la que se actúe), tenga o no actuación creada. */
  const hasAct=ac.items.length>0,wAe=wA,dd=ses.length?Math.max(0,D-(pd>0?pen/pd:pen)):null;
  let nota=null;if(ses.length){nota=Math.min(10,(1-wAe)*(pd*dd+(todoVal?pr*R:0))+(ac.nota!==null?wAe*ac.nota:0))}
  const completa=ses.length>0&&todoVal&&ac.nota!==null;
  return {hasAct,completa,diaScore,rolScore,ses:ses.length,media,base,bruto,pen,real,clase,act:ac.nota,actItems:ac.items,wA,cerrada,pendVal:pendV,nota,fsj,fj,roles,maxDia,maxRol};
}
export function calcVico(p,a){
  const r=reglas(p),W=r.vico_w||[1,2],fs=p.curso==='1BACH'?[2]:[1,2];let vals=[],ws=[],pend=false,sinJust=false,bon=[0,0];
  fs.forEach(f=>{
    const x=DB.vico.find(v=>v.alumno_id===a.id&&v.funcion===f);if(!x)return;
    if(x.color==='falta'){vals.push(0);ws.push(W[f-1]);sinJust=true;return}
    if(x.color==='falta_j'){if(x.valor_manual===null||x.valor_manual===undefined||x.valor_manual==='')pend=true;else{vals.push(Number(x.valor_manual));ws.push(W[f-1])}return}
    vals.push(Number(r.rubrica[x.color]));ws.push(W[f-1]);bon[f-1]=Number(r.bonus[x.color]);
  });
  const sw=ws.reduce((t,w)=>t+w,0);
  return {nota:vals.length&&sw?vals.reduce((t,v,i)=>t+v*ws[i],0)/sw:null,pend,sinJust,bonus:(bon[0]+bon[1])/2,entradas:DB.vico.filter(v=>v.alumno_id===a.id).length};
}
export function calcFinal(p,a){
  const r=reglas(p);
  const vico=calcVico(p,a);
  const ev=[1,2,3].map(e=>calcEval(p,a,e));
  let s=0,ws=0;
  ev.forEach((x,i)=>{if(x.ses>0){let n=x.nota;if(p.curso==='4ESO'&&i===2)n=Math.min(10,n+vico.bonus);x.notaFinalEv=n;s+=n*r.pesos_eval[i];ws+=r.pesos_eval[i]}});
  const clase=ws?s/ws:null;
  let final=clase,tope=false,vicoPend=false;
  if(p.curso==='1BACH'&&clase!==null){
    if(vico.nota!==null){final=(1-r.vico_peso/100)*clase+r.vico_peso/100*vico.nota}
    if(vico.pend)vicoPend=true;
    if(vico.sinJust&&r.vico_tope_activo&&final>r.vico_tope){final=r.vico_tope;tope=true}
  }
  return {ev,clase,final,vico,tope,vicoPend};
}
/*</calc>*/

/* clase de color de un rol: por bloque (escena, danza, música…) y por categoría (principal, secundario, extra) */
const BLQ={'Escena':'esc','Danza':'dan','Música':'mus','Diseño y construcción':'dis','Función':'fun','Producción':'pro','Comunicación':'com','Libre':'lib'};
export const rolClase=ro=>{if(!ro)return '';const t=(esSuple(ro)||/extra/i.test(String(ro.nombre||'')))?'t3':'';return 'rc b-'+(BLQ[ro.bloque]||'lib')+(t?' '+t:'')};

/* teatro (lo que valora el apoyo de lengua): bloque Escena, sin los extras (no hablan) */
export const esTeatro=ro=>!!ro&&ro.bloque==='Escena'&&!/extra/i.test(String(ro.nombre||''));
