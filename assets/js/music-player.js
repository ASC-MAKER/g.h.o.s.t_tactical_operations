// G.H.O.S.T. Background Music Player
// Sistema de música de fondo táctica

(function () {
    'use strict';

    // Lista de canciones
    // Lista de canciones
    const playlist = [
        {title: 'Track 1', file: '/assets/sounds/songs/1.mpga'},
        {title: 'Track 2', file: '/assets/sounds/songs/2.mpga'},
        {title: 'Track 3', file: '/assets/sounds/songs/3.mpga'},
        {title: 'Track 4', file: '/assets/sounds/songs/4.mpga'},
    ];

    let currentTrack = 0;
    let audio = null;
    let isPlaying = false;
    let musicPanel = null;
    let musicIcon = null;
    let musicInitialized = false;

    // Restaurar estado de la sesión anterior
    function restoreState() {
        const savedTrack = sessionStorage.getItem('currentTrack');
        const savedTime = sessionStorage.getItem('currentTime');
        const savedPlaying = sessionStorage.getItem('isPlaying');

        if (savedTrack !== null) currentTrack = parseInt(savedTrack);

        return {
            track: currentTrack,
            time: savedTime ? parseFloat(savedTime) : 0,
            playing: savedPlaying === 'true',
        };
    }

    // Guardar estado para persistencia entre páginas
    function saveState() {
        if (audio && !isNaN(audio.currentTime)) {
            sessionStorage.setItem('currentTrack', currentTrack);
            sessionStorage.setItem('currentTime', audio.currentTime);
            sessionStorage.setItem('savedTrackForTime', currentTrack); // Track associated with currentTime
            sessionStorage.setItem('isPlaying', isPlaying);
            // Guardar también la duración de la canción actual
            if (audio.duration && !isNaN(audio.duration)) {
                sessionStorage.setItem('currentDuration', audio.duration);
            }
        }
    }

    // Crear icono de música en el header
    function createMusicIcon() {
        // check for pre-rendered placeholder
        const placeholder = document.getElementById('music-icon-placeholder');
        if (placeholder) {
            placeholder.style.display = 'flex';
            placeholder.innerHTML = `
                <button class="music-toggle-btn" aria-label="Control de música">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9 18V5l12-2v13"></path>
                        <circle cx="6" cy="18" r="3"></circle>
                        <circle cx="18" cy="16" r="3"></circle>
                    </svg>
                </button>
            `;
            musicIcon = placeholder.querySelector('.music-toggle-btn');
            musicIcon.addEventListener('click', toggleMusicPanel);
            return;
        }

        const navMenu = document.querySelector('.nav-menu');
        if (!navMenu) return;

        // Contenedor del icono (fallback)
        const iconContainer = document.createElement('div');
        iconContainer.className = 'music-icon-container';
        iconContainer.innerHTML = `
            <button class="music-toggle-btn" aria-label="Control de música">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 18V5l12-2v13"></path>
                    <circle cx="6" cy="18" r="3"></circle>
                    <circle cx="18" cy="16" r="3"></circle>
                </svg>
            </button>
        `;

        // Insertar antes del primer elemento del menú
        navMenu.parentElement.insertBefore(iconContainer, navMenu);
        musicIcon = iconContainer.querySelector('.music-toggle-btn');

        // Toggle panel al hacer click
        musicIcon.addEventListener('click', toggleMusicPanel);
    }

    // Crear panel de música
    function createMusicPanel() {
        musicPanel = document.createElement('div');
        musicPanel.className = 'music-panel';
        musicPanel.innerHTML = `
            <div class="music-panel-header">
                <span class="panel-title">◆ MÚSICA</span>
                <button class="panel-close" aria-label="Cerrar">×</button>
            </div>
            <div class="music-controls">
                <button class="music-btn music-prev" aria-label="Anterior">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
                    </svg>
                </button>
                <button class="music-btn music-play" aria-label="Play/Pause">
                    <svg class="play-icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7z"/>
                    </svg>
                    <svg class="pause-icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style="display:none;">
                        <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                    </svg>
                </button>
                <button class="music-btn music-next" aria-label="Siguiente">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
                    </svg>
                </button>
            </div>
            <div class="music-track-info">
                <div class="track-title">Track 1</div>
                <div class="track-progress">
                    <div class="progress-bar">
                        <div class="progress-fill"></div>
                    </div>
                    <div class="track-time">
                        <span class="time-current">0:00</span>
                        <span class="time-total">0:00</span>
                    </div>
                </div>
            </div>
            <div class="music-volume">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
                </svg>
                <input type="range" class="volume-slider" min="0" max="100" value="50">
            </div>
        `;

        document.body.appendChild(musicPanel);

        // Event listeners
        musicPanel.querySelector('.panel-close').addEventListener('click', closeMusicPanel);
        musicPanel.querySelector('.music-play').addEventListener('click', togglePlay);
        musicPanel.querySelector('.music-prev').addEventListener('click', previousTrack);
        musicPanel.querySelector('.music-next').addEventListener('click', nextTrack);
        musicPanel.querySelector('.volume-slider').addEventListener('input', changeVolume);
        musicPanel.querySelector('.progress-bar').addEventListener('click', seekTrack);

        // Cerrar al hacer click fuera
        document.addEventListener('click', handleOutsideClick);
    }

    // Toggle panel
    function toggleMusicPanel(e) {
        e.stopPropagation();
        if (!musicPanel) {
            createMusicPanel();
            initAudio();
            // Sincronizar el botón con el estado actual
            updatePlayButton();
            // Actualizar información de la pista actual
            if (audio) {
                const state = restoreState();
                const trackTitle = musicPanel.querySelector('.track-title');
                if (trackTitle) {
                    trackTitle.textContent = playlist[state.track].title;
                }
                updateProgress();
                updateDuration();
            }
        }
        musicPanel.classList.toggle('active');
    }

    // Cerrar panel
    function closeMusicPanel() {
        if (musicPanel) {
            musicPanel.classList.remove('active');
        }
    }

    // Manejar clicks fuera del panel
    function handleOutsideClick(e) {
        if (musicPanel && musicPanel.classList.contains('active')) {
            if (!musicPanel.contains(e.target) && !musicIcon.contains(e.target)) {
                closeMusicPanel();
            }
        }
    }

    // Inicializar audio
    function initAudio() {
        if (!audio && !musicInitialized) {
            musicInitialized = true;
            const state = restoreState();

            audio = new Audio();
            audio.volume = 0.5;
            audio.addEventListener('ended', nextTrack);
            audio.addEventListener('timeupdate', updateProgress);
            audio.addEventListener('loadedmetadata', () => {
                updateDuration();
                // Restaurar posición SOLO si el track es el mismo que cuando se guardó el tiempo
                const savedTrackForTime = sessionStorage.getItem('savedTrackForTime');
                const trackMatches = savedTrackForTime !== null && parseInt(savedTrackForTime) === currentTrack;
                if (state.time > 0 && state.playing && trackMatches) {
                    audio.currentTime = state.time;
                }
            });

            // Cargar la pista
            loadTrack(state.track);

            // Auto-start: Reproducir si es la primera vez
            const musicStarted = sessionStorage.getItem('musicStarted');

            if (!musicStarted) {
                // Primera vez que se activa la música (incluyendo recargas)
                sessionStorage.setItem('musicStarted', 'true');
                setTimeout(() => {
                    audio
                        .play()
                        .then(() => {
                            isPlaying = true;
                            updatePlayButton();
                            if (musicIcon) musicIcon.classList.add('playing');
                            saveState();
                        })
                        .catch((err) => {
                            console.log('Error iniciando música:', err);
                            isPlaying = false;
                            updatePlayButton();
                        });
                }, 500);
            } else if (state.playing) {
                // Continuar reproduciendo si estaba sonando antes
                setTimeout(() => {
                    audio
                        .play()
                        .then(() => {
                            isPlaying = true;
                            updatePlayButton();
                            if (musicIcon) musicIcon.classList.add('playing');
                        })
                        .catch(() => {
                            isPlaying = false;
                            updatePlayButton();
                        });
                }, 300);
            } else {
                // No estaba reproduciendo, asegurar que el estado sea correcto
                isPlaying = false;
                updatePlayButton();
            }

            // Guardar estado periódicamente
            setInterval(saveState, 2000);
        } else if (audio) {
            // Si el audio ya existe, solo actualizar el botón
            updatePlayButton();
        }
    }

    // Actualizar botones de play/pause
    function updatePlayButton() {
        if (!musicPanel) return;

        const playIcon = musicPanel.querySelector('.play-icon');
        const pauseIcon = musicPanel.querySelector('.pause-icon');

        if (!playIcon || !pauseIcon) return;

        if (isPlaying) {
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
        } else {
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
        }
    }

    // Cargar pista
    function loadTrack(index) {
        const track = playlist[index];
        if (audio) {
            // Pausar antes de cambiar la fuente
            const wasPlaying = !audio.paused;
            audio.pause();
            audio.currentTime = 0; // Resetear a 0
            audio.src = track.file;
            audio.load(); // Forzar carga de la nueva pista
        }
        // Solo actualizar UI si el panel existe y tiene el elemento
        if (musicPanel) {
            const trackTitle = musicPanel.querySelector('.track-title');
            if (trackTitle) {
                trackTitle.textContent = track.title;
            }
        }
        updateProgress();
    }

    // Play/Pause
    function togglePlay() {
        if (!audio) return;

        if (isPlaying) {
            audio.pause();
            isPlaying = false;
            updatePlayButton();
            musicIcon.classList.remove('playing');
        } else {
            audio.play().catch(() => {});
            isPlaying = true;
            updatePlayButton();
            musicIcon.classList.add('playing');
        }
        saveState();
    }

    // Pista anterior
    function previousTrack() {
        currentTrack = (currentTrack - 1 + playlist.length) % playlist.length;
        const wasPlaying = isPlaying;
        loadTrack(currentTrack);
        // Limpiar el tiempo guardado ya que es una nueva canción
        sessionStorage.setItem('currentTime', '0');
        if (wasPlaying) {
            setTimeout(() => {
                audio
                    .play()
                    .then(() => {
                        saveState();
                    })
                    .catch(() => {});
            }, 100);
        } else {
            saveState();
        }
    }

    // Pista siguiente
    function nextTrack() {
        currentTrack = (currentTrack + 1) % playlist.length;
        const wasPlaying = isPlaying;
        loadTrack(currentTrack);
        // Limpiar el tiempo guardado ya que es una nueva canción
        sessionStorage.setItem('currentTime', '0');
        if (wasPlaying) {
            setTimeout(() => {
                audio
                    .play()
                    .then(() => {
                        saveState();
                    })
                    .catch(() => {});
            }, 100);
        } else {
            saveState();
        }
    }

    // Cambiar volumen
    function changeVolume(e) {
        if (audio) {
            audio.volume = e.target.value / 100;
        }
    }

    // Actualizar progreso
    function updateProgress() {
        if (!audio || !musicPanel) return;

        const current = audio.currentTime;
        const duration = audio.duration || 0;
        const percent = duration > 0 ? (current / duration) * 100 : 0;

        const progressFill = musicPanel.querySelector('.progress-fill');
        const currentTime = musicPanel.querySelector('.time-current');

        if (progressFill) progressFill.style.width = percent + '%';
        if (currentTime) currentTime.textContent = formatTime(current);

        // Actualizar duración si está disponible y no se ha mostrado
        if (duration > 0) {
            const totalTime = musicPanel.querySelector('.time-total');
            if (totalTime && totalTime.textContent === '0:00') {
                totalTime.textContent = formatTime(duration);
            }
        }
    }

    // Actualizar duración
    function updateDuration() {
        if (!audio || !musicPanel) return;
        const totalTime = musicPanel.querySelector('.time-total');
        if (!totalTime) return;

        // Intentar usar la duración del audio, si no está disponible usar la guardada
        let duration = audio.duration;
        if (!duration || isNaN(duration)) {
            const savedDuration = sessionStorage.getItem('currentDuration');
            if (savedDuration) {
                duration = parseFloat(savedDuration);
            }
        }

        if (duration && !isNaN(duration)) {
            totalTime.textContent = formatTime(duration);
        }
    }

    // Buscar en la pista
    function seekTrack(e) {
        if (!audio) return;
        const bar = e.currentTarget;
        const percent = e.offsetX / bar.offsetWidth;
        audio.currentTime = percent * audio.duration;
    }

    // Formatear tiempo
    function formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return mins + ':' + (secs < 10 ? '0' : '') + secs;
    }

    // Iniciar cuando el DOM esté listo
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    function init() {
        createMusicIcon();

        // Detectar tipo de navegación
        const navigation = performance.getEntriesByType('navigation')[0];
        const navType = navigation?.type;
        const isReload = navType === 'reload';
        const isBackForward = navType === 'back_forward';

        // Verificar si el audio ya fue activado previamente
        const audioActivated = sessionStorage.getItem('audioActivated');

        // Manejar inicialización según el tipo de navegación
        if (isReload) {
            // En recarga, esperar siempre a la interacción (vía evento audioUnlocked)
            window.addEventListener('audioUnlocked', function () {
                if (!musicInitialized) {
                    initAudio();
                }
            });
        } else if (audioActivated === 'true' || isBackForward) {
            // Si ya está activado o es navegación por historial, intentar iniciar
            initAudio();
        } else {
            // Primera visita, esperar a interacción
            window.addEventListener('audioUnlocked', function () {
                if (!musicInitialized) {
                    initAudio();
                }
            });
        }

        // Eventos de persistencia (BFCache y cierre)
        window.addEventListener('pageshow', (event) => {
            // Si vuelve del BFCache y debería estar sonando
            if (event.persisted && sessionStorage.getItem('isPlaying') === 'true') {
                if (audio && audio.paused) {
                    audio.play().catch(() => {});
                    isPlaying = true;
                    updatePlayButton();
                    if (musicIcon) musicIcon.classList.add('playing');
                }
            }
        });

        window.addEventListener('pagehide', saveState);
        window.addEventListener('beforeunload', saveState);
    }
})();
