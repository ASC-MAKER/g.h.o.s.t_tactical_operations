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

    // Función para reproducir sonido de click
    function playClickSound() {
        clickSound.currentTime = 0;
        clickSound.play().catch(e => console.log('Audio play prevented:', e));
    }

    // Función para reproducir sonido de hover
    function playHoverSound() {
        hoverSound.currentTime = 0;
        hoverSound.play().catch(e => console.log('Audio play prevented:', e));
    }

    // Esperar a que el DOM esté listo
    document.addEventListener('DOMContentLoaded', function() {
        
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
