let usuarios = [];

async function obtenerHorasTotales() {
    try {
        const res = await fetch('/api/horas');
        if (!res.ok) return {};
        const horas = await res.json();
        const totales = {};
        horas.forEach(h => {
            if (!h || !h.usuario) return;
            const cantidad = parseInt(h.horas) || 0;
            totales[h.usuario] = (totales[h.usuario] || 0) + cantidad;
        });
        return totales;
    } catch (e) {
        console.error('Error obteniendo horas:', e);
        return {};
    }
}

function normalize(str = '') {
    return String(str)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quitar acentos
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
}

function groupUsersByGrade(list = []) {
    const groups = {
        'Once 1': [],
        'Once 2': [],
        'Décimo 1': [],
        'Décimo 2': [],
        'Administradores': [],
        'Otros': []
    };

    list.forEach(u => {
        const role = normalize(u?.role || '');
        const grado = normalize(u?.grado || '');
        if (role === 'admin' || role === 'administrador') {
            groups['Administradores'].push(u);
            return;
        }
        if (/once\s*1/.test(grado)) { groups['Once 1'].push(u); return; }
        if (/once\s*2/.test(grado)) { groups['Once 2'].push(u); return; }
        if (/decimo\s*1/.test(grado) || /decimo1/.test(grado)) { groups['Décimo 1'].push(u); return; }
        if (/decimo\s*2/.test(grado) || /decimo2/.test(grado)) { groups['Décimo 2'].push(u); return; }

        // heurísticas extra
        if (grado.includes('once') && grado.includes('1')) { groups['Once 1'].push(u); return; }
        if (grado.includes('once') && grado.includes('2')) { groups['Once 2'].push(u); return; }
        if (grado.includes('decimo') && grado.includes('1')) { groups['Décimo 1'].push(u); return; }
        if (grado.includes('decimo') && grado.includes('2')) { groups['Décimo 2'].push(u); return; }

        groups['Otros'].push(u);
    });

    return groups;
}

function createUserCard(u, totalHoras = 0) {
    const card = document.createElement('div');
    card.className = 'admin-user-card';

    const horasHTML = (u.role === 'admin' || u.role === 'administrador')
        ? ''
        : `<p><strong>Total de horas:</strong> ${totalHoras}</p>`;

    card.innerHTML = `
        <h3>${u.user ?? '[Sin nombre]'}</h3>
        <p><strong>Email:</strong> ${u.email ?? ''}</p>
        <p><strong>Grado:</strong> ${u.grado ?? ''}</p>
        ${horasHTML}
    `;

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const btnDelete = document.createElement('button');
    btnDelete.className = 'delete-btn';
    btnDelete.type = 'button';
    btnDelete.innerHTML = '🗑️ Eliminar';
    btnDelete.onclick = () => eliminarUsuario(u.email);
    actions.appendChild(btnDelete);

    if (u.role !== 'admin' && u.role !== 'administrador') {
        const btnHoras = document.createElement('button');
        btnHoras.className = 'btn-hours';
        btnHoras.type = 'button';
        btnHoras.innerHTML = '⏱️ Horas';
        btnHoras.onclick = () => { window.location.href = '/horas?email=' + encodeURIComponent(u.email); };
        actions.appendChild(btnHoras);

        const btnAdd = document.createElement('button');
        btnAdd.className = 'btn-add';
        btnAdd.type = 'button';
        btnAdd.innerHTML = '＋ Añadir horas';
        btnAdd.onclick = () => { window.location.href = '/anadirhoras?email=' + encodeURIComponent(u.email); };
        actions.appendChild(btnAdd);
    }

    card.appendChild(actions);
    return card;
}

async function renderUsuarios(lista = []) {
    const cont = document.getElementById('users-list');
    if (!cont) return;

    // limpiar antes de renderizar
    cont.innerHTML = '';

    // deduplicar por email (mantener la primera aparición)
    const uniqueMap = new Map();
    (lista || []).forEach(u => {
        const key = String(u?.email || u?.user || '').trim().toLowerCase();
        if (!key) return;
        if (!uniqueMap.has(key)) uniqueMap.set(key, u);
    });
    const uniqueList = Array.from(uniqueMap.values());

    // agrupar por grado
    const groups = groupUsersByGrade(uniqueList);

    // obtener totales antes de pintar
    const totales = await obtenerHorasTotales();

    // render por grupos (orden específico)
    const order = ['Administradores', 'Once 1', 'Once 2', 'Décimo 1', 'Décimo 2', 'Otros'];
    order.forEach(groupName => {
        const group = groups[groupName];
        if (!group || group.length === 0) return;

        const section = document.createElement('section');
        section.className = 'users-group';
        const header = document.createElement('h2');
        header.className = 'group-title';
        header.textContent = `${groupName} (${group.length})`;
        section.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'users-grid-group';
        group.forEach(u => {
            const totalHoras = totales[u.email] || 0;
            const card = createUserCard(u, totalHoras);
            grid.appendChild(card);
        });

        section.appendChild(grid);
        cont.appendChild(section);
    });
}

function mostrarInfoUsuario(usuario) {
    const modal = document.createElement('div');
    modal.className = 'simple-modal-backdrop';
    modal.innerHTML = `
        <div class="simple-modal">
            <button class="simple-modal-close" title="Cerrar">✖</button>
            <h2>Información del usuario</h2>
            <p><strong>Usuario:</strong> ${usuario.user ?? ''}</p>
            <p><strong>Email:</strong> ${usuario.email ?? ''}</p>
            <p><strong>Contraseña:</strong> ${usuario.password ?? ''}</p>
            <p><strong>Grado:</strong> ${usuario.grado ?? ''}</p>
            <p><strong>Rol:</strong> ${usuario.role ?? ''}</p>
        </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('.simple-modal-close')?.addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
}

async function eliminarUsuario(email) {
    if (!confirm("¿Seguro que deseas eliminar este usuario?")) return;
    try {
        const res = await fetch('/api/deleteUser', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        const data = await res.json().catch(() => ({ success: false }));
        if (data && data.success) {
            usuarios = usuarios.filter(u => u.email !== email);
            await renderUsuarios(usuarios);
        } else {
            // si la API no existe o falla, eliminar localmente y re-renderizar
            usuarios = usuarios.filter(u => u.email !== email);
            await renderUsuarios(usuarios);
        }
    } catch (e) {
        console.error(e);
        usuarios = usuarios.filter(u => u.email !== email);
        await renderUsuarios(usuarios);
    }
}

async function modificarHoras(email, cambio) {
    try {
        const res = await fetch('/api/modificarHoras', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, cambio })
        });
        const data = await res.json().catch(() => ({ success: false }));
        if (data && data.success) {
            // actualizar horas en array local si existe
            const usuario = usuarios.find(u => u.email === email);
            if (usuario) {
                usuario.horas = data.horas ?? (Number(usuario.horas || 0) + Number(cambio || 0));
            }
            await renderUsuarios(usuarios);
        } else {
            // si API no responde, actualizar localmente como fallback
            const usuario = usuarios.find(u => u.email === email);
            if (usuario) {
                usuario.horas = Number(usuario.horas || 0) + Number(cambio || 0);
            }
            await renderUsuarios(usuarios);
        }
    } catch (e) {
        console.error(e);
        const usuario = usuarios.find(u => u.email === email);
        if (usuario) {
            usuario.horas = Number(usuario.horas || 0) + Number(cambio || 0);
        }
        await renderUsuarios(usuarios);
    }
}

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('import-users-form');
  const fileInput = document.getElementById('import-file');
  const btn = document.getElementById('import-submit');
  if (form && fileInput && btn) {
    btn.addEventListener('click', async function () {
      const f = fileInput.files[0];
      if (!f) return alert('Selecciona un archivo .xlsx');
      const fd = new FormData();
      fd.append('file', f);
      btn.disabled = true;
      btn.textContent = 'Importando...';
      try {
        const res = await fetch('/api/importUsers', { method: 'POST', body: fd });
        const j = await res.json();
        btn.disabled = false;
        btn.textContent = 'Importar usuarios';
        if (j && j.success) {
          alert(`Import completo. Añadidos: ${j.added}, actualizados: ${j.updated}, omitidos: ${j.skipped}`);
          // recargar lista de usuarios (si tienes función fetch de usuarios)
          if (typeof window.reloadUsuarios === 'function') window.reloadUsuarios();
          else location.reload();
        } else {
          alert('Error en import: ' + (j?.error || 'unknown'));
        }
      } catch (e) {
        console.error(e);
        btn.disabled = false; btn.textContent = 'Importar usuarios';
        alert('Error al enviar archivo');
      }
    });
  }
});

document.addEventListener('DOMContentLoaded', function () {
    if (window.__adminpage_initialized) return;
    window.__adminpage_initialized = true;

    // cargar usuarios una vez
    fetch('/api/users')
        .then(res => res.json())
        .then(data => {
            usuarios = Array.isArray(data) ? data : [];
            renderUsuarios(usuarios);
        })
        .catch(e => {
            console.error('Error cargando usuarios:', e);
            // fallback: intentar cargar users.json directamente
            fetch('/users.json')
                .then(r => r.json())
                .then(d => { usuarios = Array.isArray(d) ? d : []; renderUsuarios(usuarios); })
                .catch(err => console.error('No se pudo cargar usuarios desde users.json', err));
        });

    const inputBusqueda = document.getElementById('busqueda-usuario');
    if (inputBusqueda) {
        inputBusqueda.addEventListener('input', function() {
            const texto = inputBusqueda.value.toLowerCase();
            const filtrados = usuarios.filter(u =>
                (u.user && u.user.toLowerCase().includes(texto)) ||
                (u.email && u.email.toLowerCase().includes(texto)) ||
                (u.grado && u.grado.toLowerCase().includes(texto))
            );
            renderUsuarios(filtrados);
        });
    }
});

// Agregar controles de navegación a cada grupo
function addNavControls() {
  document.querySelectorAll('.users-group').forEach(group => {
    const container = group.querySelector('.users-grid-group');
    const cards = container.querySelectorAll('.admin-user-card');
    
    if (cards.length > 1) {
      const nav = document.createElement('div');
      nav.className = 'nav-controls';
      nav.innerHTML = `
        <button class="nav-btn prev">←</button>
        <span class="nav-counter">1/${cards.length}</span>
        <button class="nav-btn next">→</button>
      `;
      
      let currentIndex = 0;
      
      nav.querySelector('.prev').addEventListener('click', () => {
        currentIndex = (currentIndex - 1 + cards.length) % cards.length;
        cards[currentIndex].scrollIntoView({ behavior: 'smooth' });
        nav.querySelector('.nav-counter').textContent = `${currentIndex + 1}/${cards.length}`;
      });
      
      nav.querySelector('.next').addEventListener('click', () => {
        currentIndex = (currentIndex + 1) % cards.length;
        cards[currentIndex].scrollIntoView({ behavior: 'smooth' });
        nav.querySelector('.nav-counter').textContent = `${currentIndex + 1}/${cards.length}`;
      });
      
      group.appendChild(nav);
    }
  });
}

// Llamar después de renderizar usuarios
document.addEventListener('DOMContentLoaded', () => {
  // ... tu código existente ...
  
  // Agregar después de cargar usuarios
  addNavControls();
});