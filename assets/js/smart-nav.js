document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.tactical-nav');
    const navMenu = document.querySelector('.nav-menu');
    const navToggle = document.createElement('button');
    let lastScrollY = window.scrollY;

    // Configurar el botón toggle dinámicamente si no existe en el HTML
    // Esto evita tener que editar todos los archivos HTML manualmente si es posible,
    // pero para mayor robustez, lo añadiremos al HTML después.
    // Por ahora, busquemos el toggle en el DOM.

    // Función para manejar el menú móvil
    const initMobileMenu = () => {
        const toggle = document.querySelector('.nav-toggle');
        const menu = document.querySelector('.nav-menu');

        if (toggle && menu) {
            toggle.addEventListener('click', () => {
                toggle.classList.toggle('active');
                menu.classList.toggle('active');

                // Bloquear scroll cuando el menú está abierto
                if (menu.classList.contains('active')) {
                    document.body.style.overflow = 'hidden';
                } else {
                    document.body.style.overflow = '';
                }
            });

            // Cerrar menú al hacer clic en un enlace
            menu.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', () => {
                    toggle.classList.remove('active');
                    menu.classList.remove('active');
                    document.body.style.overflow = '';
                });
            });
        }
    };

    // Añadir estilo de transición dinámicamente
    if (nav) {
        nav.style.transition = 'transform 0.4s cubic-bezier(0.165, 0.84, 0.44, 1)';
    }

    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;

        // No ocultar si el menú móvil está abierto
        if (navMenu && navMenu.classList.contains('active')) return;

        // Umbral para prevenir vibraciones en la parte superior
        if (Math.abs(currentScrollY - lastScrollY) < 10) return;

        if (currentScrollY > lastScrollY && currentScrollY > 100) {
            // Scrolling ABAJO -> Ocultar
            if (nav) nav.style.transform = 'translateY(-100%)';
        } else {
            // Scrolling ARRIBA -> Mostrar
            if (nav) nav.style.transform = 'translateY(0)';
        }

        lastScrollY = currentScrollY;
    });

    initMobileMenu();
});
