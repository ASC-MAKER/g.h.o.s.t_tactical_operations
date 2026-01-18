/**
 * G.H.O.S.T. Tactical Cursor Glow
 * Efecto de iluminación interactiva para el cursor
 */

(function () {
    'use strict';

    function initCursorGlow() {
        // Crear elemento para el glow
        const glow = document.createElement('div');
        glow.id = 'cursor-glow';

        // Estilos para el efecto de luz
        // radial-gradient: centro sólido al 12% opacity, degradado suave hasta transparente
        // z-index: 1 (encima del fondo pero debajo del contenido)
        // pointer-events: none (para no interferir con clicks)
        glow.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 600px;
            height: 600px;
            background: radial-gradient(circle, rgba(0, 200, 168, 0.08) 0%, rgba(0, 200, 168, 0.03) 40%, transparent 70%);
            border-radius: 50%;
            pointer-events: none;
            z-index: 1;
            transform: translate(-50%, -50%);
            transition: opacity 0.4s ease;
            mix-blend-mode: screen;
            will-change: left, top;
        `;
        document.body.appendChild(glow);

        // Ocultar inicialmente
        glow.style.opacity = '0';
        let isVisible = false;

        // Actualizar posición
        const updatePosition = (e) => {
            if (!isVisible) {
                glow.style.opacity = '1';
                isVisible = true;
            }
            glow.style.left = e.clientX + 'px';
            glow.style.top = e.clientY + 'px';
        };

        // Escuchar movimiento del mouse
        document.addEventListener('mousemove', (e) => {
            requestAnimationFrame(() => updatePosition(e));
        });

        // Ocultar al salir de la ventana
        document.addEventListener('mouseout', (e) => {
            if (!e.relatedTarget && !e.toElement) {
                glow.style.opacity = '0';
                isVisible = false;
            }
        });
    }

    // Inicializar cuando el DOM esté listo
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCursorGlow);
    } else {
        initCursorGlow();
    }

})();
