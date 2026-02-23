// Discord Auth — Frontend login state management
// Checks if the user is logged in and updates the UI accordingly.
// This script should be loaded on pages where login state matters (e.g., contact.html).

(function () {
    'use strict';

    const AUTH_ME_URL = '/api/auth/me';
    const LOGIN_URL = '/api/auth/login';
    const LOGOUT_URL = '/api/auth/logout';

    // Check login state on page load
    document.addEventListener('DOMContentLoaded', async () => {
        const loginBtn = document.getElementById('discord-login-btn');
        const userPanel = document.getElementById('discord-user-panel');

        if (!loginBtn && !userPanel) return; // Not on a page with auth elements

        try {
            const response = await fetch(AUTH_ME_URL, { credentials: 'include' });
            const data = await response.json();

            if (data.logged_in && data.user) {
                // Show user panel, hide login button
                if (loginBtn) loginBtn.style.display = 'none';
                if (userPanel) {
                    userPanel.style.display = 'flex';

                    const avatar = userPanel.querySelector('.user-avatar');
                    const username = userPanel.querySelector('.user-name');
                    const logoutBtn = userPanel.querySelector('.logout-btn');

                    if (avatar && data.user.avatar_url) {
                        avatar.src = data.user.avatar_url;
                        avatar.alt = data.user.discord_username;
                    }
                    if (username) {
                        username.textContent = data.user.discord_username;
                    }
                    if (logoutBtn) {
                        logoutBtn.addEventListener('click', (e) => {
                            e.preventDefault();
                            window.location.href = LOGOUT_URL;
                        });
                    }
                }
            } else {
                // Show login button, hide user panel
                if (loginBtn) loginBtn.style.display = 'inline-flex';
                if (userPanel) userPanel.style.display = 'none';
            }
        } catch (err) {
            console.error('Auth check failed:', err);
            // On error, show login button as fallback
            if (loginBtn) loginBtn.style.display = 'inline-flex';
            if (userPanel) userPanel.style.display = 'none';
        }
    });
})();
