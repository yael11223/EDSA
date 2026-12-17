const whatsappForm = document.getElementById('whatsappForm');

whatsappForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!whatsappForm.reportValidity()) return;

  const nombre = document.getElementById('wa_nombre').value;
  const telefono = document.getElementById('wa_telefono').value;
  const mensaje = document.getElementById('wa_mensaje').value;
  const numero = '527733429815';
  const texto = `*NUEVO PROYECTO EDSA*\n\n*Nombre:* ${nombre}\n*Teléfono:* ${telefono}\n*Mensaje:* ${mensaje}`;

  // Codificar todo el mensaje evita truncarlo cuando contiene &, +, # o saltos de línea.
  const url = `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
});
