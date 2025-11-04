function getQueryParam(param){
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}
const emailUsuario = getQueryParam('email') || localStorage.getItem('emailLogged');
const roleLogged = localStorage.getItem('roleLogged');

function setText(id, value){
  const el = document.getElementById(id);
  if(el) el.textContent = value ?? '';
}

function setHref(id, href){
  const el = document.getElementById(id);
  if(el) el.href = href;
}

function renderUsuarioEnTabla(usuario, totalHoras = 0, actividades = 0){
  
  setText('user-name', usuario?.user ?? usuario?.nombre ?? '[Sin nombre]');
  setText('user-email', usuario?.email ?? '[Sin email]');
  setText('user-grade', usuario?.grado ?? '—');
  setText('user-hours', String(totalHoras ?? 0));

 
  const avatarEl = document.getElementById('avatar');
  if(avatarEl){
    const name = usuario?.user ?? usuario?.nombre ?? '';
    avatarEl.textContent = (name && name[0]) ? name[0].toUpperCase() : 'U';
  }

  
  const activitiesEl = document.getElementById('user-activities');
  if(activitiesEl) activitiesEl.textContent = actividades > 0 ? String(actividades) : '—';

 
  const tbody = document.querySelector('#user-table tbody');
  if(tbody){
    tbody.innerHTML = '';
    const tr = document.createElement('tr');
   
    tr.innerHTML = `
      <td>${usuario?.user ?? usuario?.nombre ?? '[Sin nombre]'}</td>
      <td>${usuario?.email ?? '[Sin email]'}</td>
      <td>${usuario?.grado ?? '—'}</td>
      <td>${totalHoras ?? 0}</td>
    `;
    tbody.appendChild(tr);
  }
}

async function obtenerHorasTotales(){
  try{
    const res = await fetch('/api/horas');
    if(!res.ok) return { totales: {}, counts: {} };
    const horas = await res.json();
    const totales = {};
    const counts = {};
    Array.isArray(horas) && horas.forEach(h => {
      const key = h?.usuario;
      if(!key) return;
      const cantidad = Number(h.horas) || 0;
      totales[key] = (totales[key] || 0) + cantidad;
      counts[key] = (counts[key] || 0) + 1;
    });
    return { totales, counts };
  }catch(e){
    console.error('Error al obtener horas:', e);
    return { totales: {}, counts: {} };
  }
}

document.addEventListener('DOMContentLoaded', async function(){
  
  const verHorasBtn = document.getElementById('ver-horas-btn');
  if(verHorasBtn){
    const targetEmail = emailUsuario || localStorage.getItem('emailLogged') || '';
    verHorasBtn.href = '/horas?email=' + encodeURIComponent(targetEmail);
  }

  
  if(roleLogged === 'admin' || roleLogged === 'administrador'){
    
    window.location.href = '/adminpage?email=' + encodeURIComponent(emailUsuario || '');
    return;
  }

  if(!emailUsuario){
    const msg = document.getElementById('user-message');
    if(msg) msg.textContent = 'Email no proporcionado. Inicia sesión para ver tu perfil.';
    return;
  }

  try{
    const [usersRes, horasInfo] = await Promise.all([fetch('/api/users'), obtenerHorasTotales()]);
    const users = await usersRes.json();
    
    const usuario = Array.isArray(users) ? users.find(u => u && (u.email === emailUsuario)) : null;

    const total = horasInfo.totales[emailUsuario] || 0;
    const actividades = horasInfo.counts[emailUsuario] || 0;

    if(usuario){
      renderUsuarioEnTabla(usuario, total, actividades);
     
      const msg = document.getElementById('user-message');
      if(msg) msg.textContent = '';
    } else {
     
      const msg = document.getElementById('user-message');
      if(msg) msg.textContent = 'No se encontró el usuario en la base de datos.';
      
      const fallbackName = localStorage.getItem('nameLogged') || '';
      renderUsuarioEnTabla({ user: fallbackName, email: emailUsuario, grado: '' }, total, actividades);
    }
  }catch(err){
    console.error(err);
    const msg = document.getElementById('user-message');
    if(msg) msg.textContent = 'Error al cargar datos del usuario.';
  }
});
