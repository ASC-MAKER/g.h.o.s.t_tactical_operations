// Comportamiento de navegación inteligente
// Oculta el encabezado al hacer scroll hacia abajo, lo muestra al subir

document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.tactical-nav');
    let lastScrollY = window.scrollY;

    // Añadir estilo de transición dinámicamente
    if (nav) {
        nav.style.transition = 'transform 0.4s cubic-bezier(0.165, 0.84, 0.44, 1)';
    }

    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;

        // Umbral para prevenir vibraciones en la parte superior
        if (Math.abs(currentScrollY - lastScrollY) < 10) return;

        if (currentScrollY > lastScrollY && currentScrollY > 100) {
            // Scrolling ABAJO -> Ocultar
            nav.style.transform = 'translateY(-100%)';
        } else {
            // Scrolling ARRIBA -> Mostrar
            nav.style.transform = 'translateY(0)';
        }

        lastScrollY = currentScrollY;
    });
});
