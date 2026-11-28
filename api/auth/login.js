// GET /api/auth/login
// Redirects user to Discord's OAuth2 authorization page

const {checkRateLimit, getClientIP} = require('../lib/rate-limit');

module.exports = function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'GET') {
        return res.status(405).json({error: 'Method not allowed'});
    }

    const ip = getClientIP(req);
    const rateLimitResult = checkRateLimit(ip, 'auth');
    res.setHeader('X-RateLimit-Limit', rateLimitResult.limit.toString());
    res.setHeader('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
    res.setHeader('X-RateLimit-Reset', (Date.now() + rateLimitResult.resetIn * 1000).toString());
    if (rateLimitResult.limited) {
        return res.status(429).json({
            error: 'Too Many Requests',
            message: `Rate limit exceeded. Maximum ${rateLimitResult.limit} requests per ${rateLimitResult.window} seconds.`,
            retryAfter: rateLimitResult.resetIn,
        });
    }

    const clientId = process.env.DISCORD_CLIENT_ID;
    if (!clientId) {
        return res.status(500).json({error: 'DISCORD_CLIENT_ID not configured'});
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

    res.writeHead(302, {Location: discordAuthUrl});
    res.end();
};
