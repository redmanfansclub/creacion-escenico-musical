/* =====================================================================
   Ordenar tarjetas arrastrando desde su asa (ratón, dedo o teclado con ↑ ↓).
   Solo el asa captura el gesto (touch-action:none): el resto de la tarjeta sigue haciendo scroll y se puede tocar.
   ordenable(contenedor, tarjeta, asa, alSoltar) → alSoltar(listaDeData-k en el orden nuevo)
   ===================================================================== */
const REG=[];
export const ordenable=(cont,item,asa,alSoltar)=>{REG.push({cont,item,asa,alSoltar})};
const claves=(c,item)=>[...c.querySelectorAll(':scope > '+item)].map(x=>x.dataset.k).filter(Boolean);
let D=null;
document.addEventListener('pointerdown',ev=>{
  const g=ev.target.closest&&ev.target.closest('[data-asa]');if(!g||ev.button>0)return;
  const r=REG.find(x=>g.matches(x.asa));if(!r)return;
  const card=g.closest(r.item),cont=card&&card.closest(r.cont);if(!cont)return;
  ev.preventDefault();
  try{g.setPointerCapture(ev.pointerId)}catch{}
  D={r,card,cont,g,id:ev.pointerId};card.classList.add('arrastrando');document.body.classList.add('arrastrando-ya');
});
document.addEventListener('pointermove',ev=>{
  if(!D||ev.pointerId!==D.id)return;
  const {r,card,cont}=D;
  if(ev.clientY<90)window.scrollBy(0,-14);else if(ev.clientY>window.innerHeight-90)window.scrollBy(0,14);
  const bajo=document.elementsFromPoint(ev.clientX,ev.clientY).find(x=>x!==card&&x.matches&&x.matches(r.cont+' > '+r.item));
  if(!bajo||bajo.parentElement!==cont)return;
  const b=bajo.getBoundingClientRect(),despues=ev.clientY>b.top+b.height/2;
  const ref=despues?bajo.nextElementSibling:bajo;
  if(ref!==card&&ref!==card.nextElementSibling||(!despues&&bajo.previousElementSibling!==card))cont.insertBefore(card,ref);
});
const suelta=ev=>{
  if(!D||(ev&&ev.pointerId!==D.id))return;
  const {r,card,cont}=D;card.classList.remove('arrastrando');document.body.classList.remove('arrastrando-ya');D=null;
  r.alSoltar(claves(cont,r.item));
};
document.addEventListener('pointerup',suelta);document.addEventListener('pointercancel',suelta);
/* Teclado: con el asa enfocada, ↑ y ↓ mueven la tarjeta */
document.addEventListener('keydown',ev=>{
  const g=ev.target.closest&&ev.target.closest('[data-asa]');if(!g||(ev.key!=='ArrowUp'&&ev.key!=='ArrowDown'))return;
  const r=REG.find(x=>g.matches(x.asa));if(!r)return;
  const card=g.closest(r.item),cont=card&&card.closest(r.cont);if(!cont)return;
  ev.preventDefault();
  const a=ev.key==='ArrowUp'?card.previousElementSibling:card.nextElementSibling;if(!a)return;
  cont.insertBefore(card,ev.key==='ArrowUp'?a:a.nextElementSibling);g.focus();
  r.alSoltar(claves(cont,r.item));
});
