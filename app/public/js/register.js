document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('register-form');
    if (!form) return;

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        const user = document.getElementById('user').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const role = document.getElementById('role').value;
        const grado = document.getElementById('grado').value;

        const res = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user, email, password, role, grado })
        });
        const data = await res.json();

        if (data.success) {
            alert('Usuario registrado correctamente');
            window.location.href = '/adminpage';
        } else {
            alert(data.message || 'Error al registrar');
        }
    });
});