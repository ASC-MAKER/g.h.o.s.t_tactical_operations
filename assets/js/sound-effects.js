// G.H.O.S.T. Sound Effects System
// Efectos de sonido UI para toda la web

(function() {
    'use strict';

    // Precargar sonidos
    const clickSound = new Audio('assets/sounds/basic-mouse-click-ui-sound.flac');
    const hoverSound = new Audio('assets/sounds/select_btn.wav');
    
    // Configurar volumen
    clickSound.volume = 0.3;
    hoverSound.volume = 0.2;

    // Flag para saber si el audio está desbloqueado
    let audioUnlocked = false;

    // Crear overlay para activar audio
    function createAudioPrompt() {
        // Verificar si ya se mostró en esta sesión
        if (sessionStorage.getItem('ghost_audio_activated') === 'true') {
            // Intentar activar audio silenciosamente
            audioUnlocked = true;
            return;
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

        // Click en cualquier parte para activar
        overlay.addEventListener('click', function() {
            unlockAudio();
            sessionStorage.setItem('ghost_audio_activated', 'true');
            overlay.style.animation = 'fadeOut 0.3s ease';
            setTimeout(() => overlay.remove(), 300);
        });

        // Scroll del ratón para activar
        const handleScroll = function(e) {
            unlockAudio();
            sessionStorage.setItem('ghost_audio_activated', 'true');
            overlay.style.animation = 'fadeOut 0.3s ease';
            setTimeout(() => overlay.remove(), 300);
            // Remover listener después de activar
            window.removeEventListener('wheel', handleScroll);
            window.removeEventListener('scroll', handleScroll);
        };
        
        window.addEventListener('wheel', handleScroll, { passive: true });
        window.addEventListener('scroll', handleScroll, { passive: true });

        // Intentar activación automática después de 100ms
        setTimeout(() => {
            // Simular click en un área sin botones (esquina inferior derecha invisible)
            const hiddenTrigger = document.createElement('div');
            hiddenTrigger.style.cssText = `
                position: fixed;
                bottom: 0;
                right: 0;
                width: 1px;
                height: 1px;
                opacity: 0;
                pointer-events: none;
            `;
            document.body.appendChild(hiddenTrigger);
            
            // Intentar click programático
            const clickEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                view: window
            });
            
            if (overlay.dispatchEvent(clickEvent)) {
                // Si el click funcionó, limpiar
                setTimeout(() => hiddenTrigger.remove(), 100);
            }
        }, 100);
    }

    // Función para desbloquear audio
    function unlockAudio() {
        if (!audioUnlocked) {
            // Reproducir ambos sonidos brevemente para desbloquearlos
            clickSound.play().then(() => clickSound.pause()).catch(() => {});
            hoverSound.play().then(() => hoverSound.pause()).catch(() => {});
            clickSound.currentTime = 0;
            hoverSound.currentTime = 0;
            audioUnlocked = true;
        }
    }

    // Función para reproducir sonido de click
    function playClickSound() {
        clickSound.currentTime = 0;
        clickSound.play().catch(e => console.log('Audio play prevented:', e));
    }

    // Función para reproducir sonido de hover
    function playHoverSound() {
        if (!audioUnlocked) return;
        hoverSound.currentTime = 0;
        hoverSound.play().catch(e => console.log('Audio play prevented:', e));
    }

    // Esperar a que el DOM esté listo
    document.addEventListener('DOMContentLoaded', function() {
        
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
                '.role-card'
            ];

            // Para cada selector, añadir evento hover
            cardSelectors.forEach(selector => {
                const cards = document.querySelectorAll(selector);
                cards.forEach(card => {
                    // Usar flag para evitar múltiples reproducciones
                    let hasPlayed = false;
                    
                    card.addEventListener('mouseenter', function() {
                        if (!hasPlayed) {
                            playHoverSound();
                            hasPlayed = true;
                        }
                    });
                    
                    card.addEventListener('mouseleave', function() {
                        hasPlayed = false;
                    });
                });
            });
        }
    });

})();
