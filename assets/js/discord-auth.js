// Discord Auth & UI Integration
// Checks login state and updates global nav widget + classified intel.

(function () {
    'use strict';

    const AUTH_ME_URL = '/api/auth/me';
    const LOGOUT_URL = '/api/auth/logout';

    // Ghost Toast Notification System
    function showToast(message, type = 'info') {
        let container = document.getElementById('ghost-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'ghost-toast-container';
            container.className = 'ghost-toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `ghost-toast ${type}`;

        let icon = '◆';
        if (type === 'warning') icon = '⚠';
        if (type === 'error') icon = '❌';

        toast.innerHTML = `
            <span class="ghost-toast-icon">${icon}</span>
            <span class="ghost-toast-message">${message}</span>
            <button class="ghost-toast-close">✕</button>
            <div class="ghost-toast-progress"></div>
        `;

        container.appendChild(toast);

        const closeBtn = toast.querySelector('.ghost-toast-close');

        const removeToast = () => {
            toast.style.animation = 'toast-slide-out 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        };

        closeBtn.addEventListener('click', removeToast);
        setTimeout(removeToast, 5000);
    }

    // Check for pending logout alert
    if (localStorage.getItem('ghost_logout_alert')) {
        showToast('SESIÓN CERRADA. DESCONEXIÓN EXITOSA.', 'warning');
        localStorage.removeItem('ghost_logout_alert');
    }

    // Discard any auth state cached by older versions of this script.
    sessionStorage.removeItem('ghost_auth_cache');

    document.addEventListener('DOMContentLoaded', async () => {
        // Elements for global nav widget
        const navLoginBtn = document.getElementById('nav-login-btn');
        const navUserPanel = document.getElementById('nav-user-panel');
        const navAvatar = document.getElementById('nav-user-avatar');
        const navName = document.getElementById('nav-user-name');
        const navLogoutBtn = document.getElementById('nav-logout-btn');

        // Elements for legacy contact page widget
        const legacyLoginBtn = document.getElementById('discord-login-btn');
        const legacyUserPanel = document.getElementById('discord-user-panel');

        // Elements for personalized hero greeting
        const heroGreetings = document.querySelectorAll('.hero-greeting');

        // Classified Intel elements
        const classifiedSections = document.querySelectorAll('.classified-intel');

        // lazy‑load equipment images to reduce initial shift
        const equipImages = document.querySelectorAll('.equipment-img');
        equipImages.forEach((img) => {
            img.setAttribute('loading', 'lazy');
        });

        // Handle logout
        const doLogout = async (e) => {
            e.preventDefault();
            const logoutButton = e.currentTarget;
            if (logoutButton) logoutButton.disabled = true;

            try {
                const response = await fetch(LOGOUT_URL, {
                    method: 'POST',
                    credentials: 'same-origin',
                    cache: 'no-store'
                });
                if (!response.ok) {
                    throw new Error(`Logout failed with status ${response.status}`);
                }

                localStorage.setItem('ghost_logout_alert', 'true');
                window.location.href = '/contact.html';
            } catch (err) {
                console.error('Logout request failed:', err);
                if (logoutButton) logoutButton.disabled = false;
                showToast('NO SE PUDO CERRAR LA SESIÓN. INTÉNTALO DE NUEVO.', 'error');
            }
        };

        try {
            const response = await fetch(AUTH_ME_URL, {
                credentials: 'include',
                cache: 'no-store',
                signal: AbortSignal.timeout(5000)
            });
            if (!response.ok) {
                throw new Error(`Auth check failed with status ${response.status}`);
            }
            const data = await response.json();

            if (data.logged_in && data.user) {
                const user = data.user;

                // 1. Update Global Nav Widget
                if (navLoginBtn) navLoginBtn.style.display = 'none';
                if (navUserPanel) {
                    navUserPanel.style.display = 'flex';
                    if (navAvatar && user.avatar_url) {
                        navAvatar.src = user.avatar_url;
                        navAvatar.alt = user.discord_username;
                    }
                    if (navName) navName.textContent = user.discord_username;
                    if (navLogoutBtn) navLogoutBtn.addEventListener('click', doLogout);
                }

                // 2. Update Legacy Contact Widget
                if (legacyLoginBtn) legacyLoginBtn.style.display = 'none';
                if (legacyUserPanel) {
                    legacyUserPanel.style.display = 'flex';
                    const legAvatar = legacyUserPanel.querySelector('.user-avatar');
                    const legName = legacyUserPanel.querySelector('.user-name');
                    const legLogout = legacyUserPanel.querySelector('.logout-btn');

                    if (legAvatar && user.avatar_url) legAvatar.src = user.avatar_url;
                    if (legName) legName.textContent = user.discord_username;
                    if (legLogout) legLogout.addEventListener('click', doLogout);
                }

                // 3. Update Hero Greetings (all pages)
                heroGreetings.forEach((greeting) => {
                    greeting.textContent = `// CONEXIÓN ESTABLECIDA: OPERATIVO ${user.discord_username.toUpperCase()} //`;
                    greeting.style.color = 'var(--color-cyan)';
                });

                // 4. Unlock Classified Intel
                classifiedSections.forEach((section) => {
                    section.classList.add('unlocked');
                });
            } else {
                // Not logged in state
                if (navLoginBtn) navLoginBtn.style.display = 'flex';
                if (navUserPanel) navUserPanel.style.display = 'none';

                if (legacyLoginBtn) legacyLoginBtn.style.display = 'inline-flex';
                if (legacyUserPanel) legacyUserPanel.style.display = 'none';

                heroGreetings.forEach((greeting) => {
                    greeting.textContent = '// ACCESO PÚBLICO - IDENTIFICACIÓN REQUERIDA PARA INTEL //';
                    greeting.style.color = 'var(--color-cyan)';
                });
            }
        } catch (err) {
            console.error('Auth check failed:', err);
            // On error, show login buttons as fallback
            if (navLoginBtn) navLoginBtn.style.display = 'flex';
            if (navUserPanel) navUserPanel.style.display = 'none';
        }
    });
})();
