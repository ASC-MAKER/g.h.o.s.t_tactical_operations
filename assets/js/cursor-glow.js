/**
 * G.H.O.S.T. Tactical Cursor Glow
 * Efecto Cyberpunk Avanzado
 * 
 * Características:
 * - Brillo ambiental (Grande, difuminado/suave)
 * - Brillo central (Pequeño, nítido/intenso)
 * - Rastro fantasma (Partículas que desaparecen)
 * - Optimizado para rendimiento (Aceleración por GPU, throttle)
 */

(function () {
    'use strict';

    // 1. COMPATIBILIDAD: Desactivar en móviles/tablets
    // El efecto no tiene sentido en touch y consume batería
    if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024) {
        return;
    }

    // Configuración del efecto
    const CONFIG = {
        colors: {
            primary: '0, 200, 168' // #00c8a8 (Cyan Táctico)
        },
        core: {
            size: 65,      // Tamaño del núcleo
            zIndex: 3,     // Capa superior dentro del contenedor
            opacity: 0.6   // Brillante
        },
        ambient: {
            size: 350,     // Tamaño del glow ambiental (Reducido de 600)
            zIndex: 1,     // Capa inferior
            blur: 35,      // Desenfoque fuerte
            opacity: 0.12  // Muy sutil
        },
        trail: {
            size: 12,      // Tamaño partículas
            zIndex: 2,     // Entre ambient y core
            lifetime: 400, // Duración en ms
            throttle: 30   // Generar cada X ms (evita saturación DOM)
        }
    };

    let lastTrailTime = 0;

    function initCursorGlow() {
        const body = document.body;

        // Container Principal
        // Usamos z-index muy alto (9999) + pointer-events: none para que sea puramente visual
        // y se superponga a todo (efecto luz real)
        const container = document.createElement('div');
        container.id = 'ghost-cursor-container';
        container.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 9999;
            overflow: hidden;
        `;
        body.appendChild(container);

        // 1. Capa Ambiental (Glow grande y suave)
        const ambient = document.createElement('div');
        ambient.style.cssText = `
            position: absolute;
            top: 0; left: 0;
            width: ${CONFIG.ambient.size}px;
            height: ${CONFIG.ambient.size}px;
            background: radial-gradient(circle, 
                rgba(${CONFIG.colors.primary}, ${CONFIG.ambient.opacity}) 0%, 
                rgba(${CONFIG.colors.primary}, ${CONFIG.ambient.opacity * 0.3}) 40%, 
                transparent 70%);
            border-radius: 50%;
            filter: blur(${CONFIG.ambient.blur}px);
            mix-blend-mode: screen;
            z-index: ${CONFIG.ambient.zIndex};
            transform: translate3d(-1000px, -1000px, 0) translate(-50%, -50%);
            will-change: transform;
            transition: opacity 0.4s ease;
            opacity: 0;
        `;
        container.appendChild(ambient);

        // 2. Core Glow (Foco táctico intenso)
        const core = document.createElement('div');
        core.style.cssText = `
            position: absolute;
            top: 0; left: 0;
            width: ${CONFIG.core.size}px;
            height: ${CONFIG.core.size}px;
            background: radial-gradient(circle, 
                rgba(${CONFIG.colors.primary}, ${CONFIG.core.opacity}) 0%, 
                rgba(${CONFIG.colors.primary}, 0) 70%);
            border-radius: 50%;
            mix-blend-mode: screen;
            z-index: ${CONFIG.core.zIndex};
            transform: translate3d(-1000px, -1000px, 0) translate(-50%, -50%);
            will-change: transform;
            transition: opacity 0.4s ease;
            opacity: 0;
        `;
        container.appendChild(core);

        let isVisible = false;

        // Loop principal de animación
        const onMouseMove = (e) => {
            const x = e.clientX;
            const y = e.clientY;

            // Mostrar si estaba oculto
            if (!isVisible) {
                ambient.style.opacity = '1';
                core.style.opacity = '1';
                isVisible = true;
            }

            // Usamos translate3d para aceleración GPU
            const transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
            ambient.style.transform = transform;
            core.style.transform = transform;

            // 3. Ghost Trail (Rastro fantasma)
            const now = Date.now();
            if (now - lastTrailTime > CONFIG.trail.throttle) {
                createTrail(x, y, container);
                lastTrailTime = now;
            }
        };

        const createTrail = (x, y, parent) => {
            const dot = document.createElement('div');

            // Variación aleatoria para efecto más "orgánico/cyber"
            const randomSize = CONFIG.trail.size + (Math.random() * 6 - 3);

            dot.style.cssText = `
                position: absolute;
                top: 0; left: 0;
                width: ${randomSize}px;
                height: ${randomSize}px;
                background: rgba(${CONFIG.colors.primary}, 0.5);
                border-radius: 50%;
                z-index: ${CONFIG.trail.zIndex};
                pointer-events: none;
                mix-blend-mode: screen;
                transform: translate3d(${x}px, ${y}px, 0) translate(-50%, -50%);
                transition: transform ${CONFIG.trail.lifetime}ms ease-out, opacity ${CONFIG.trail.lifetime}ms ease-out;
                opacity: 0.8;
                will-change: transform, opacity;
            `;

            parent.appendChild(dot);

            // Animar salida
            requestAnimationFrame(() => {
                // Pequeño delay para asegurar que el navegador registre el estado inicial
                setTimeout(() => {
                    dot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(0.1)`;
                    dot.style.opacity = '0';
                }, 16);
            });

            // Limpieza del DOM
            setTimeout(() => {
                dot.remove();
            }, CONFIG.trail.lifetime + 50);
        };

        // Oyentes de eventos
        document.addEventListener('mousemove', (e) => requestAnimationFrame(() => onMouseMove(e)));

        document.addEventListener('mouseout', (e) => {
            // Si el mouse sale de la ventana del navegador
            if (!e.relatedTarget && !e.toElement) {
                ambient.style.opacity = '0';
                core.style.opacity = '0';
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
