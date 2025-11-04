document.addEventListener('DOMContentLoaded', () => {
  const cont = document.getElementById('mensajes-list');
  if (!cont) return;

  function escapeHtml(s) {
    if (!s) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function fetchMensajes() {
   
    try {
      const res = await fetch('/api/mensajes');
      if (!res.ok) throw new Error('no-api');
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      try {
        const r2 = await fetch('/mensajes.json');
        const d2 = await r2.json();
        return Array.isArray(d2) ? d2 : [];
      } catch (ee) {
        console.error('No se pudo cargar mensajes', ee);
        return [];
      }
    }
  }

  function renderMensajes(list) {
    if (!Array.isArray(list) || list.length === 0) {
      cont.innerHTML = '<div class="empty-state">No hay mensajes.</div>';
      return;
    }

    cont.innerHTML = list.map((m, idx) => {
      const name = escapeHtml(m.name || m.user || m.nombre || 'Usuario');
      const email = escapeHtml(m.email || '');
      const dateStr = m.date ? new Date(m.date).toLocaleString() : '';
      const body = escapeHtml(m.message || m.msg || m.text || '');
      const avatar = (name && name[0]) ? escapeHtml(name[0].toUpperCase()) : 'U';
      const rawId = String(m.id ?? m.date ?? `idx-${idx}`);
      const id = encodeURIComponent(rawId);

      return `
<article class="message-card" data-id="${id}">
  <div class="message-head">
    <div class="message-avatar">${avatar}</div>
    <div class="message-meta">
      <div class="name">${name}</div>
      <div class="email">${email} <span class="message-time">· ${dateStr}</span></div>
    </div>
  </div>
  <div class="message-body">${body}</div>
  <div class="message-actions">
    <button class="btn btn-delete" data-id="${id}">Eliminar</button>
  </div>
</article>`;
    }).join('');

    
    cont.querySelectorAll('.btn-delete').forEach(b => {
      b.addEventListener('click', (ev) => eliminarMensaje(ev.currentTarget.getAttribute('data-id')));
    });
  }

  async function cargar() {
    cont.innerHTML = '<div class="empty-state">Cargando mensajes...</div>';
    const list = await fetchMensajes();
    renderMensajes(list);
  }

  async function eliminarMensaje(id) {
    if (!id) return alert('ID inválido');
    if (!confirm('¿Seguro que deseas eliminar este mensaje?')) return;

    const card = cont.querySelector(`.message-card[data-id="${id}"]`);
    if (!card) { alert('Mensaje no encontrado en la interfaz'); return; }

    card.style.opacity = '0.6';
    card.style.transform = 'scale(0.995)';

    try {
      const resp = await fetch('/api/deleteMensaje', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });

      if (!resp.ok) {
        
        card.style.opacity = '';
        card.style.transform = '';
        let errText = resp.statusText;
        try { const j = await resp.json(); errText = j?.error || j?.message || errText; } catch(e){}
        alert('Error al eliminar: ' + errText);
        return;
      }

      const j = await resp.json().catch(()=>({ success: false }));
      if (j && j.success) {
        card.remove();
       
        if (!cont.querySelector('.message-card')) cont.innerHTML = '<div class="empty-state">No hay mensajes.</div>';
      } else {
        card.style.opacity = '';
        card.style.transform = '';
        alert(j.error || 'No se pudo eliminar el mensaje.');
      }
    } catch (err) {
      console.error('Error al eliminar mensaje:', err);
      card.style.opacity = '';
      card.style.transform = '';
      alert('Error de red al eliminar el mensaje.');
    }
  }

 
  window.cargarMensajes = cargar;

  cargar();
});