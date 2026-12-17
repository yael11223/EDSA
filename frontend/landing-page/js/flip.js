// --- CÓDIGO ESPECÍFICO PARA PÁGINAS CON TARJETAS GIRATORIAS ---

document.addEventListener('DOMContentLoaded', () => {
  // --- GIRO DE TARJETAS (CLIC INTERACTIVO) ---
  document.querySelectorAll('.flip-card-service').forEach((card) => {
    card.addEventListener('click', function () {
      this.classList.toggle('is-flipped');
    });
  });

  // La reproducción compartida de videos se gestiona una sola vez en common.js.
});
