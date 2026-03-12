// G.H.O.S.T. Sound Effects System
// Efectos de sonido UI para toda la web

(function () {
    'use strict';

    // Precargar sonidos
    // Detectar si estamos en una subcarpeta (ej: assets/operations/)
    const isSubfolder = window.location.pathname.includes('/assets/operations/');
    const pathPrefix = isSubfolder ? '../../' : '';

    const clickSound = new Audio(pathPrefix + 'assets/sounds/basic-mouse-click-ui-sound.flac');
    const hoverSound = new Audio(pathPrefix + 'assets/sounds/select_btn.wav');

    // Configurar volumen
    clickSound.volume = 0.3;
    hoverSound.volume = 0.2;

    // Flag para saber si el audio está desbloqueado
    let audioUnlocked = false;

    // Crear overlay para activar audio
    function createAudioPrompt() {
        // Detectar si es una recarga (Ctrl+R/F5) o navegación
        const navigation = performance.getEntriesByType('navigation')[0];
        const isReload = navigation?.type === 'reload';
        const audioActivated = sessionStorage.getItem('audioActivated');

        // Si es una recarga, resetear el estado de la música para que se reinicie
        if (isReload) {
            sessionStorage.removeItem('musicStarted');
        }

        // Mostrar solo si: es recarga O no está activado en esta sesión
        if (!isReload && audioActivated === 'true') {
            audioUnlocked = true;
            // Asegurar que el evento se dispare para la música
            window.dispatchEvent(new Event('audioUnlocked'));
            return; // No mostrar splash
        }

        const overlay = document.createElement('div');
        overlay.id = 'audio-unlock-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.95);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 99999;
            cursor: pointer;
            animation: fadeIn 0.3s ease;
        `;

        const content = document.createElement('div');
        content.style.cssText = `
            text-align: center;
            padding: 3rem;
            background: linear-gradient(135deg, #2E3236 0%, #0D0D0D 100%);
            border: 3px solid #00C8A8;
            box-shadow: 0 0 50px rgba(0, 200, 168, 0.5);
            max-width: 500px;
        `;

        content.innerHTML = `
            <div style="font-family: 'Orbitron', sans-serif; font-size: 1.5rem; color: #00C8A8; margin-bottom: 1.5rem; letter-spacing: 3px;">
                ◆ G.H.O.S.T. ◆
            </div>
            <div style="font-family: 'Rajdhani', sans-serif; font-size: 1.1rem; color: #C2A878; margin-bottom: 2rem; line-height: 1.6;">
                ESTA PÁGINA INCLUYE EFECTOS DE SONIDO TÁCTICOS<br>
                <span style="font-size: 0.9rem; opacity: 0.8;">Click o scroll para activar el audio</span>
            </div>
            <div style="font-family: 'Rajdhani', sans-serif; font-size: 0.85rem; color: #3F4A3C; letter-spacing: 2px;">
                CLICK O SCROLL PARA CONTINUAR
            </div>
        `;

        overlay.appendChild(content);
        document.body.appendChild(overlay);

        // Añadir animación CSS
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes fadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
        `;
        document.head.appendChild(style);

        // Función para activar y cerrar
        const activateAndClose = function (e) {
            unlockAudio();
            sessionStorage.setItem('audioActivated', 'true');

            // Disparar evento personalizado para que la música se active
            window.dispatchEvent(new Event('audioUnlocked'));

            overlay.style.animation = 'fadeOut 0.3s ease';
            setTimeout(() => {
                overlay.remove();
            }, 300);
            // Remover listeners
            overlay.removeEventListener('click', activateAndClose);
            overlay.removeEventListener('wheel', handleWheel);
            document.removeEventListener('wheel', handleWheel);
            overlay.removeEventListener('touchstart', activateAndClose);
        };

        // Handler especial para wheel que no previene el default
        const handleWheel = function (e) {
            activateAndClose(e);
        };

        // Click y touch para activar
        overlay.addEventListener('click', activateAndClose);
        overlay.addEventListener('touchstart', activateAndClose);

        // Scroll del ratón para activar
        overlay.addEventListener('wheel', handleWheel);
        document.addEventListener('wheel', handleWheel);
    }

    // Función para desbloquear audio
    function unlockAudio() {
        if (!audioUnlocked) {
            // Reproducir ambos sonidos brevemente para desbloquearlos
            clickSound
                .play()
                .then(() => clickSound.pause())
                .catch(() => {});
            hoverSound
                .play()
                .then(() => hoverSound.pause())
                .catch(() => {});
            clickSound.currentTime = 0;
            hoverSound.currentTime = 0;
            audioUnlocked = true;
        }
    }

    // Función para reproducir sonido de click
    function playClickSound() {
        if (!audioUnlocked) return;
        clickSound.currentTime = 0;
        clickSound.play().catch((e) => {
            // Silenciar errores comunes de audio que son normales
            if (!e.message.includes('interrupted') && !e.message.includes('pause')) {
                console.log('Audio play prevented:', e);
            }
        });
    }

    // Función para reproducir sonido de hover
    function playHoverSound() {
        if (!audioUnlocked) return;
        hoverSound.currentTime = 0;
        hoverSound.play().catch((e) => {
            // Silenciar errores comunes de audio que son normales
            if (!e.message.includes('interrupted') && !e.message.includes('pause')) {
                console.log('Audio play prevented:', e);
            }
        });
    }

    // Esperar a que el DOM esté listo
    document.addEventListener('DOMContentLoaded', function () {
        // Mostrar prompt de audio solo si no se ha activado en esta sesión
        createAudioPrompt();

        // Click izquierdo y derecho en toda la página
        document.addEventListener('click', playClickSound);
        document.addEventListener('contextmenu', playClickSound);

        // Verificar si estamos en protocols.html
        const isProtocolsPage = window.location.pathname.includes('protocols.html');

        // Hover en tarjetas (excepto en protocols.html)
        if (!isProtocolsPage) {
            const cardSelectors = [
                '.operation-card',
                '.equipment-card',
                '.operative-card',
                '.protocol-section',
                '.code-item',
                '.signal-card',
                '.info-card',
                '.stat-card',
                '.value-card',
                '.briefing-document',
                '.specialty-card',
                '.recruitment-step',
                '.role-card',
            ];

            // Para cada selector, añadir evento hover
            cardSelectors.forEach((selector) => {
                const cards = document.querySelectorAll(selector);
                cards.forEach((card) => {
                    // Usar flag para evitar múltiples reproducciones
                    let hasPlayed = false;

                    card.addEventListener('mouseenter', function () {
                        if (!hasPlayed) {
                            playHoverSound();
                            hasPlayed = true;
                        }
                    });

                    card.addEventListener('mouseleave', function () {
                        hasPlayed = false;
                    });
                });
            });
        }
    });
})();
