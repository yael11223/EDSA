// --- CÓDIGO COMÚN PARA TODAS LAS PÁGINAS ---

document.addEventListener('DOMContentLoaded', () => {
  // --- 1. CONTROL DEL NAVBAR (SCROLL) ---
  const nav = document.querySelector('.navbar-premium');

  function checkScroll() {
    nav?.classList.toggle('navbar-scrolled', window.scrollY > 20);
  }

  window.addEventListener('scroll', checkScroll);
  window.addEventListener('load', checkScroll);
  checkScroll();

  // --- 2. FIX PARA VIDEOS (LOOP INFINITO) ---
  document.querySelectorAll('video').forEach((video) => {
    video.addEventListener(
      'ended',
      function () {
        // Evitar rechazos sin manejar si el navegador bloquea la reproducción.
        if (this.currentSrc) this.play()?.catch(() => {});
      },
      false,
    );
  });
});
