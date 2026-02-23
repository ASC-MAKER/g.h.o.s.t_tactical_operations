// Discord Auth & UI Integration
// Checks login state and updates global nav widget + classified intel.

(function () {
    'use strict';

    const AUTH_ME_URL = '/api/auth/me';
    const LOGOUT_URL = '/api/auth/logout';

    document.addEventListener('DOMContentLoaded', async () => {
        // Elements for global nav widget
        const navLoginBtn = document.getElementById('nav-login-btn');
        const navUserPanel = document.getElementById('nav-user-panel');
        const navAvatar = document.getElementById('nav-user-avatar');
        const navName = document.getElementById('nav-user-name');
        const navLogoutBtn = document.getElementById('nav-logout-btn');

        // Elements for legacy contact page widget (if it exists)
        const legacyLoginBtn = document.getElementById('discord-login-btn');
        const legacyUserPanel = document.getElementById('discord-user-panel');

        // Elements for personalized hero greeting
        const heroGreeting = document.getElementById('hero-personal-greeting');

        // Classified Intel elements
        const classifiedSections = document.querySelectorAll('.classified-intel');

        try {
            const response = await fetch(AUTH_ME_URL, { credentials: 'include' });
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
                    if (navLogoutBtn) {
                        navLogoutBtn.addEventListener('click', (e) => {
                            e.preventDefault();
                            window.location.href = LOGOUT_URL;
                        });
                    }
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
                    if (legLogout) {
                        legLogout.addEventListener('click', (e) => {
                            e.preventDefault();
                            window.location.href = LOGOUT_URL;
                        });
                    }
                }

                // 3. Update Hero Greeting (index.html)
                if (heroGreeting) {
                    heroGreeting.textContent = `// CONEXIÓN ESTABLECIDA: OPERATIVO ${user.discord_username.toUpperCase()} //`;
                    heroGreeting.style.color = 'var(--color-cyan)';
                }

                // 4. Unlock Classified Intel
                classifiedSections.forEach(section => {
                    section.classList.add('unlocked');
                    // Add click event to unlocked items if they have interactive content
                });

            } else {
                // Not logged in state
                if (navLoginBtn) navLoginBtn.style.display = 'flex';
                if (navUserPanel) navUserPanel.style.display = 'none';

                if (legacyLoginBtn) legacyLoginBtn.style.display = 'inline-flex';
                if (legacyUserPanel) legacyUserPanel.style.display = 'none';

                if (heroGreeting) {
                    heroGreeting.textContent = '// ACCESO PÚBLICO - IDENTIFICACIÓN REQUERIDA PARA INTEL //';
                }
            }
        } catch (err) {
            console.error('Auth check failed:', err);
            // On error, show login buttons as fallback
            if (navLoginBtn) navLoginBtn.style.display = 'flex';
            if (navUserPanel) navUserPanel.style.display = 'none';
        }
    });
})();
