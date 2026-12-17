// --- CÓDIGO ESPECÍFICO PARA LA PÁGINA DE EQUIPO ---

document.addEventListener('DOMContentLoaded', () => {

    // --- CARRUSEL PREMIUM Y ANIMACIONES DE TEXTO ---
    const myCarouselEl = document.querySelector('#team-carousel');

    if (myCarouselEl) {
        const carousel = bootstrap.Carousel.getInstance(myCarouselEl);
        if (!carousel) {
            new bootstrap.Carousel(myCarouselEl, {
                interval: 6000,
                pause: false,
                ride: 'carousel'
            });
        }

        const triggerTextAnimations = () => {
            const activeTexts = myCarouselEl.querySelectorAll('.carousel-item.active .reveal-text');
            activeTexts.forEach((t) => {
                t.style.animation = 'none';
                void t.offsetWidth;
                t.style.animation = '';
            });
        };

        triggerTextAnimations();
        myCarouselEl.addEventListener('slid.bs.carousel', triggerTextAnimations);
    }

    // --- VIDEOS: play() con manejo de error ---
    document.querySelectorAll('video[autoplay]').forEach(video => {
        const playPromise = video.play();
        if (playPromise !== undefined) {
            playPromise.catch(() => {
                // Autoplay bloqueado por el navegador, silenciamos el error
            });
        }
    });

});
