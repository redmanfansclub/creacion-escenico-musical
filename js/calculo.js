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
export let DB={proyectos:[],alumnos:[],roles:[],asignaciones:[],sesiones:[],marcas:[],eventos:[],vico:[],notas:[],valoraciones:[],resultados:[],cierres:[],profesores:[],grupos:[],cierresDia:[],evGrupo:[],apMarcas:[],apValoraciones:[],enlaces:[],cuentas:[],tramites:[],escenas:[],personajes:[],tecnicos:[],elenco:[],items:[],archivo:[],guiones:[],diario:[],numeros:[],objetos:[],pases:[],tareas:[]};
export function reglas(p){const r=(p&&p.reglas)||{};return {...REGLAS_DEF,...r,rubrica:{...REGLAS_DEF.rubrica,...(r.rubrica||{})},bonus:{...REGLAS_DEF.bonus,...(r.bonus||{})},hoja:{...HOJA_DEF,...(r.hoja||{})}}}
export function penalJust(n,r){if(n<=2)return 0;const e=r.escala_just;return n<e.length?e[n]:e[e.length-1]+r.mas_just_resta*(n-(e.length-1))}
export const asgEvs=x=>Array.isArray(x.evals)?x.evals.map(Number):[1,2,3];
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
  const roles=DB.asignaciones.filter(x=>x.alumno_id===a.id&&asgEvs(x).includes(ev)).map(x=>{const ro=DB.roles.find(q=>q.id===x.rol_id)||{};const ad=x.valor_adaptado!==null&&x.valor_adaptado!==undefined;const va=valEf(a.id,x.rol_id,ev);return {nombre:ro.nombre||'(rol borrado)',rolId:x.rol_id,valor:Number(ad?x.valor_adaptado:(ro['v'+ev]||0))*Number(x.factor??1),adaptado:ad,val:va?va.color:null,vn:va?notaDe(p,va):null,dias:0}});
  let sum=0,n=0,fsj=0,fsjW=0,fj=0;const Dr={};roles.forEach(x=>Dr[x.rolId]=0);
  ses.forEach(s=>{
    const w=Number(s.peso??1);
    const m=marcaDe(s.id,a.id);const c=m?m.color:'verde';
    if(c==='falta_j'){fj++;return}
    if(c==='falta'){fsj++;fsjW+=w;if(r.falta_sj_cuenta_cero)n+=w;return}
    const cv=Number(r.rubrica[c]);sum+=cv*w;n+=w;
    rolesActivos(m,roles).forEach(x=>{const cr=m&&m.colores_rol&&m.colores_rol[x.rolId],cvx=cr?Number(r.rubrica[cr]):cv;Dr[x.rolId]+=x.valor*cvx/10*w;x.dias++});
  });
  const media=n?sum/n:10;
  const base=roles.reduce((t,x)=>t+x.valor,0);
  /* Las faltas y la actitud del día solo bajan la parte del día a día; la nota de rol es independiente de ellas */
  let dayP=0,rolP=0;roles.forEach(x=>{const d=n?Dr[x.rolId]/n:x.valor;if(x.val){dayP+=pd*d;rolP+=pr*x.valor*x.vn/10}else dayP+=d});
  const bruto=dayP+rolP;
  const pen=fsjW*r.falta_sj_resta+penalJust(fj,r);
  const real=Math.max(0,dayP-pen)+rolP;
  const dSum=roles.reduce((t,x)=>t+(n?Dr[x.rolId]/n:x.valor),0),rSum=roles.reduce((t,x)=>t+(x.val?x.valor*x.vn/10:0),0),pendV=roles.filter(x=>!x.val).length;
  const diaScore=ses.length?Math.min(10,Math.max(0,pendV?Math.max(0,dayP-pen)+rolP:dSum-(pd>0?pen/pd:pen))):null,rolScore=roles.length&&!pendV?Math.min(10,rSum):null;
  const clase=ses.length?Math.min(10,real):null;
  const ac=calcActuacion(p,a,ev),cerrada=evCerrada(p,ev,a.grupo_id),wA=Math.max(0,Math.min(100,Number(r.peso_actuacion)))/100;
  let nota=clase;if(clase!==null&&cerrada&&ac.nota!==null)nota=Math.min(10,(1-wA)*clase+wA*ac.nota);
  return {diaScore,rolScore,ses:ses.length,media,base,bruto,pen,real,clase,act:ac.nota,actItems:ac.items,wA,cerrada,pendVal:roles.filter(x=>!x.val).length,nota,fsj,fj,roles};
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
export const rolClase=ro=>{if(!ro)return '';const n=String(ro.nombre||''),t=/principal/i.test(n)?'t1':/secundari/i.test(n)?'t2':/extra/i.test(n)?'t3':'';return 'rc b-'+(BLQ[ro.bloque]||'lib')+(t?' '+t:'')};

/* teatro (lo que valora el apoyo de lengua): bloque Escena, sin los extras (no hablan) */
export const esTeatro=ro=>!!ro&&ro.bloque==='Escena'&&!/extra/i.test(String(ro.nombre||''));
