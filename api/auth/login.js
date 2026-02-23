// GET /api/auth/login
// Redirects user to Discord's OAuth2 authorization page

module.exports = function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const clientId = process.env.DISCORD_CLIENT_ID;
    if (!clientId) {
        return res.status(500).json({ error: 'DISCORD_CLIENT_ID not configured' });
    }

    // Determine redirect URI based on host
    const protocol = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const redirectUri = encodeURIComponent(`${protocol}://${host}/api/auth/callback`);

    // Only request 'identify' scope — username + avatar, nothing else
    const scope = 'identify';

    // Generate a random state to prevent CSRF attacks
    const state = require('crypto').randomBytes(16).toString('hex');

    // Store state in a short-lived cookie for validation in callback
    res.setHeader('Set-Cookie', `ghost_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=300`);

    const discordAuthUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`;

    res.writeHead(302, { Location: discordAuthUrl });
    res.end();
};
