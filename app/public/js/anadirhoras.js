function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}
const emailUsuario = getQueryParam('email');

document.addEventListener('DOMContentLoaded', async function() {
    const selectDirectivo = document.getElementById('directivo');
    if (selectDirectivo) {
        try {
            const res = await fetch('/api/users');
            const users = await res.json();
            const admins = users.filter(u => u.role === 'admin' || u.role === 'administrador');
            admins.forEach(admin => {
                const option = document.createElement('option');
                option.value = admin.email;
                option.textContent = `${admin.user} (${admin.email})`;
                selectDirectivo.appendChild(option);
            });
        } catch (err) {
            console.error('Error al cargar los directivos:', err);
        }
    }
    const inputHoras = document.getElementById('cantidad-horas');
    const btnSumar = document.getElementById('sumar-horas');
    const btnRestar = document.getElementById('restar-horas');
    if (btnSumar && inputHoras) {
        btnSumar.onclick = function() {
            inputHoras.value = parseInt(inputHoras.value) + 1;
        };
    }
    if (btnRestar && inputHoras) {
        btnRestar.onclick = function() {
            if (parseInt(inputHoras.value) > 1) {
                inputHoras.value = parseInt(inputHoras.value) - 1;
            }
        };
    }

    const form = document.getElementById('anadir-horas-form');
    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const data = {
                usuario: emailUsuario,
                directivo: form.directivo.value,
                actividad: form.actividad.value,
                horas: inputHoras.value,
                fecha: new Date().toISOString()
            };
            await fetch('/api/horas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            alert('Horas guardadas');
            form.reset();
            inputHoras.value = 1; 
        });
    }
});