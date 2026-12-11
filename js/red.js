/* =====================================================================
   CEM · red.js — guardar SIN CONEXIÓN y sincronizar al volver
   ---------------------------------------------------------------------
   Idea (la misma que en MdP): primero se guarda en el dispositivo y después
   se sube a Supabase. Si falla internet, nada se pierde:
    · Los datos de la última vez se guardan en el dispositivo (IndexedDB) y se
      abren sin conexión.
    · Cada cambio hecho sin conexión (marcar un color, cambiar un rol, apuntar
      un patrocinador…) queda en una «cola» y se envía, EN ORDEN, en cuanto
      hay red. Después se vuelven a leer los datos del servidor.
    · Los identificadores se crean en el propio dispositivo y los cambios son
      parciales (solo los campos tocados), así que dos dispositivos que editan
      cosas distintas se juntan solos; si tocan el mismo campo, gana el último
      que sincroniza.
   Todo pasa por un único sitio: «envuelve(sb)» rodea al cliente de Supabase.
   El resto de la app no sabe si hay red o no.
   ===================================================================== */
export const RED=(()=>{
  // ---------- almacén en el dispositivo (IndexedDB) ----------
  let _bd=null;
  const abre=()=>_bd||(_bd=new Promise((ok,ko)=>{const r=indexedDB.open('cem',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
  const lee=async k=>{try{const d=await abre();return await new Promise((ok,ko)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)})}catch{return undefined}};
  const pon=async(k,v)=>{try{const d=await abre();await new Promise((ok,ko)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=ok;t.onerror=()=>ko(t.error)})}catch(e){console.warn('Almacén local:',e)}};
  const quita=async k=>{try{const d=await abre();await new Promise((ok,ko)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=ok;t.onerror=()=>ko(t.error)})}catch{}};

  // ---------- estado ----------
  let scope='',cola=[],vaciando=null,caidaHasta=0,fallos=[],fuente=()=>null,tSnap=null,alVaciar=()=>{},gancho={};
  const esRed=e=>{const m=String((e&&(e.message||e.name))||e||'');return /failed to fetch|networkerror|load failed|network request failed|retryable|abort|timed? ?out|err_internet|err_network/i.test(m)||(e&&e.status===0)};
  const dup=e=>!!e&&(e.code==='23505'||/duplicate key/i.test(String(e.message||'')));
  const hayRed=()=>navigator.onLine&&Date.now()>caidaHasta;
  const avisa=()=>{try{gancho.pinta&&gancho.pinta()}catch{}};
  const guardaCola=()=>pon('salida:'+scope,cola);

  // ---------- ejecutar una operación contra Supabase ----------
  const ejecuta=(real,o)=>{
    const q=real.from(o.t);
    try{
      if(o.op==='insert')return q.insert(o.fila);
      if(o.op==='upsert')return q.upsert(o.fila);
      if(o.op==='update')return q.update(o.fila).eq(o.col,o.val);
      if(o.op==='delete')return q.delete().eq(o.col,o.val);
    }catch(e){return Promise.resolve({error:e})}
    return Promise.resolve({error:{message:'Operación desconocida'}});
  };

  // ---------- vaciar la cola: de una en una y en orden ----------
  let _real=null;
  const vacia=()=>{
    if(vaciando)return vaciando;
    vaciando=(async()=>{
      let enviadas=0;
      while(cola.length&&hayRed()){
        const o=cola[0],r=await ejecuta(_real,o).then(x=>x,e=>({error:e}));
        if(r&&r.error&&esRed(r.error)){caidaHasta=Date.now()+15000;break}
        if(r&&r.error&&!(o.op==='insert'&&dup(r.error)))fallos.push({o,msg:String(r.error.message||r.error)});
        cola.shift();enviadas++;await guardaCola();avisa();
      }
      vaciando=null;avisa();
      if(fallos.length){const n=fallos.length;fallos=[];try{gancho.toast&&gancho.toast(n+' cambio(s) hecho(s) sin conexión no se pudieron aplicar (por ejemplo, algo que ya se había borrado). Se han vuelto a leer los datos.',9000)}catch{}}
      if(enviadas&&!cola.length)alVaciar();
    })();
    return vaciando;
  };
  const encola=o=>{cola.push(o);guardaCola();avisa();if(hayRed())setTimeout(vacia,250)};

  // ---------- el cliente envuelto ----------
  const escribe=async(real,o)=>{
    _real=real;
    if(cola.length||!hayRed()){encola(o);snapSoon();return {error:null}}
    const r=await ejecuta(real,o).then(x=>x,e=>({error:e}));
    if(r&&r.error&&esRed(r.error)){caidaHasta=Date.now()+15000;encola(o);snapSoon();return {error:null}}
    if(r&&r.error&&o.op==='insert'&&dup(r.error))return {error:null};
    snapSoon();return r||{error:null};
  };
  const envuelve=real=>{
    _real=real;
    return {
      auth:real.auth,rpc:(...a)=>real.rpc(...a),
      from:t=>({
        select:(...a)=>real.from(t).select(...a),
        insert:fila=>escribe(real,{t,op:'insert',fila}),
        upsert:fila=>escribe(real,{t,op:'upsert',fila}),
        update:fila=>({eq:(col,val)=>escribe(real,{t,op:'update',fila,col,val})}),
        delete:()=>({eq:(col,val)=>escribe(real,{t,op:'delete',col,val})}),
      }),
    };
  };

  // ---------- copia de los datos en el dispositivo ----------
  function snapSoon(){clearTimeout(tSnap);tSnap=setTimeout(()=>{const d=fuente();if(d&&scope)pon('datos:'+scope,{t:Date.now(),db:d})},600)}
  const guarda=d=>{if(scope)return pon('datos:'+scope,{t:Date.now(),db:d})};

  // ---------- usuario guardado por Supabase (para entrar sin conexión) ----------
  const usuarioLocal=()=>{try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.+-auth-token$/.test(k)){const v=JSON.parse(localStorage.getItem(k));if(v&&v.user&&v.user.id)return v.user}}}catch{}return null};

  // ---------- avisos de red ----------
  addEventListener('online',()=>{caidaHasta=0;avisa();vacia().then(()=>{if(!cola.length)alVaciar()})});
  addEventListener('offline',avisa);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&cola.length){caidaHasta=0;vacia()}});
  setInterval(()=>{if(cola.length&&navigator.onLine&&!vaciando){if(Date.now()>caidaHasta)vacia()}},15000);

  return {
    envuelve,vacia,guarda,snapSoon,usuarioLocal,esRed,hayRed,
    async ini(s){scope=s;cola=(await lee('salida:'+s))||[];avisa()},
    async snap(){const x=await lee('datos:'+scope);return x&&x.db?x:null},
    pend:()=>cola.length,
    estado:()=>({pend:cola.length,sinRed:!navigator.onLine||Date.now()<=caidaHasta,enCurso:!!vaciando}),
    fuente:f=>{fuente=f},alVaciar:f=>{alVaciar=f},ganchos:g=>{gancho=g},
    reintenta:()=>{caidaHasta=0;avisa();return vacia()},
    async olvida(){const s=scope;cola=[];await quita('salida:'+s);await quita('datos:'+s);avisa()},
  };
})();
