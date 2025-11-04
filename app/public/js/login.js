document.addEventListener('DOMContentLoaded', function () {
    const form = document.querySelector('form') || document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        
        const emailInput = form.querySelector('input[name="email"]') 
                        || form.querySelector('input[type="email"]') 
                        || form.querySelector('input');
        const passInput  = form.querySelector('input[name="password"]') 
                        || form.querySelector('input[type="password"]') 
                        || Array.from(form.querySelectorAll('input')).find(i => i !== emailInput);

        const email = emailInput?.value?.trim();
        const password = passInput?.value ?? '';

        if (!email || !password) {
            alert('Introduce email y contraseña.');
            return;
        }

        try {
           
            let res = await fetch('/api/users');
            if (!res.ok) {
                res = await fetch('/users.json');
            }
            const users = await res.json();

            const user = Array.isArray(users) ? users.find(u => u && u.email === email && u.password === password) : null;
            if (!user) {
                alert('Credenciales incorrectas.');
                return;
            }

           
            localStorage.setItem('emailLogged', user.email);
            localStorage.setItem('roleLogged', user.role ?? 'user');

            if (user.role === 'admin' || user.role === 'administrador') {
                window.location.href = '/adminpage?email=' + encodeURIComponent(user.email);
            } else {
                window.location.href = '/userpage?email=' + encodeURIComponent(user.email);
            }
        } catch (err) {
            console.error(err);
            alert('Error al iniciar sesión. Revisa la consola.');
        }
    });
});