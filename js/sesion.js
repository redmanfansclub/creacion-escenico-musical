/* ---------- acceso ---------- */
function renderLogin(msg=''){
  $('#top').innerHTML='';
  const m=auth.mode,t={login:'Acceso del profesorado',signup:'Crear cuenta',recover:'Recuperar contraseña',reset:'Nueva contraseña'}[m];
  $('#app').innerHTML=`<div class="card login"><div style="display:flex;justify-content:center;margin-bottom:10px">${EMB('style="width:132px;height:99px"')}</div><h1 style="font-size:28px">Creación Escénico-Musical</h1><div class="muted" style="margin:8px 0 0;letter-spacing:.14em;font-size:10px;text-transform:uppercase;font-family:Cinzel,Georgia,serif;font-weight:600">IES Infanta Elena · Departamento de Música</div><div class="muted" style="margin:5px 0 18px;font:italic 500 13px 'Playfair Display',Georgia,serif;opacity:.8">by Manuel Esteve</div><h3 style="margin-bottom:12px">${t}</h3>
  ${msg?`<div class="warn">${esc(msg)}</div>`:''}
  <form id="fl">${m!=='reset'?'<label>Correo<input type="email" id="le" required autocomplete="email"></label>':''}
  ${m!=='recover'?`<label>${m==='reset'?'Nueva contraseña':'Contraseña'}<input type="password" id="lp" minlength="10" required autocomplete="${m==='login'?'current-password':'new-password'}"></label>`:''}
  <button class="btn gold" type="submit">${{login:'Entrar',signup:'Crear cuenta',recover:'Enviar enlace',reset:'Guardar contraseña'}[m]}</button></form>
  <div class="row" style="justify-content:center;margin-top:14px">${m==='login'?'<button class="btn sm" data-act="amode" data-v="signup">Crear cuenta</button><button class="btn sm" data-act="amode" data-v="recover">He olvidado la contraseña</button>':m==='reset'?'':'<button class="btn sm" data-act="amode" data-v="login">Volver</button>'}</div></div>`;
  $('#fl').onsubmit=async e=>{
    e.preventDefault();const em=$('#le')?.value.trim().toLowerCase(),pw=$('#lp')?.value;let r;
    try{
      if(m==='signup'){r=await sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:location.href.split('#')[0]}});if(r.error)throw r.error;if(!r.data.session){auth.mode='login';return renderLogin('Cuenta creada. Confirma tu correo y entra.')}}
      else if(m==='login'){r=await sb.auth.signInWithPassword({email:em,password:pw});if(r.error)throw r.error}
      else if(m==='recover'){r=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.href.split('#')[0]});if(r.error)throw r.error;auth.mode='login';return renderLogin('Si el correo existe, recibirás un enlace.')}
      else{r=await sb.auth.updateUser({password:pw});if(r.error)throw r.error;auth.mode='login';return renderLogin('Contraseña cambiada. Ya puedes entrar.')}
      await init();
    }catch(err){renderLogin(err.message||'No se pudo completar.')}
  };
}
async function initToken(){
  $('#app').innerHTML='<div class="card muted" style="text-align:center">Cargando…</div>';
  const {data,error}=await sb0.rpc('pe_prof_datos',{p_token:TOKEN});
  if(error||!data||data.error){$('#top').innerHTML='';$('#app').innerHTML=`<div class="card login"><div style="display:flex;justify-content:center;margin-bottom:10px">${EMB('style="width:110px;height:82px"')}</div><h3>No se puede abrir</h3><p class="muted">${esc(error?error.message:(data&&data.error)||'Enlace no válido.')}</p></div>`;return}
  YO=data.yo;ES_JEFE=false;auth.user={id:'token'};
  Object.keys(TBL).forEach(k=>{DB[k]=data[k]||[]});
  view={...view,pid:YO.proyecto_id,tab:'dia',sub:'hoy',gid:null};
  render();
}
async function init(){
  if(TOKEN)return initToken();
  const {data}=await sb.auth.getSession();
  if(!data.session){auth.user=null;return renderLogin()}
  auth.user=data.session.user;await loadData();
}
sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY'){auth.mode='reset';renderLogin()}else if(!s){auth.user=null;auth.mode='login';renderLogin()}});
