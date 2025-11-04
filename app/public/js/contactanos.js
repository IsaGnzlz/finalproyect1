document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const submitBtn = form.querySelector('.btn-submit');

  const showMessage = (msg, isError = false) => {
    // simple inline message element (crea si no existe)
    let el = document.querySelector('.contact-msg');
    if (!el) {
      el = document.createElement('div');
      el.className = 'contact-msg';
      form.parentElement.insertBefore(el, form);
    }
    el.textContent = msg;
    el.style.color = isError ? '#b91c1c' : '#065f46';
    el.style.margin = '12px 0';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!submitBtn) return;

    const nombre = (form.nombre && form.nombre.value || '').trim();
    const email = (form.email && form.email.value || '').trim();
    const asunto = (form.asunto && form.asunto.value || '').trim();
    const mensaje = (form.mensaje && form.mensaje.value || '').trim();

    if (!nombre) return showMessage('Ingrese su nombre.', true);
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) return showMessage('Ingrese un email válido.', true);
    if (!asunto) return showMessage('Ingrese un asunto.', true);
    if (!mensaje) return showMessage('Escribe un mensaje.', true);

    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, asunto, mensaje, fecha: new Date().toISOString() })
      });

      const data = await res.json();
      if (res.ok && data && data.success) {
        showMessage('Mensaje enviado correctamente.');
        form.reset();
      } else {
        showMessage((data && data.message) || 'Error al enviar el mensaje.', true);
      }
    } catch (err) {
      console.error('Contacto error:', err);
      showMessage('Error de red al enviar. Revisa la consola.', true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Enviar mensaje';
    }
  });
});