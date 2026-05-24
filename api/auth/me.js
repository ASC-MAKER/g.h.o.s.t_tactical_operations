// GET /api/auth/me
// Returns the currently logged-in user's profile, or { logged_in: false }

const {supabase} = require('../lib/supabase');
const {checkRateLimit, getClientIP} = require('../lib/rate-limit');

function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;
    cookieHeader.split(';').forEach((cookie) => {
        const [name, ...rest] = cookie.trim().split('=');
        cookies[name] = rest.join('=');
    });
    return cookies;
}

function verifySession(sessionToken) {
    if (!sessionToken) return null;

    const parts = sessionToken.split(':');
    if (parts.length !== 3) return null;

    const [discordId, timestamp, signature] = parts;
    const clientSecret = process.env.DISCORD_CLIENT_SECRET;

    if (!clientSecret) return null;

    // Verify HMAC signature
    const crypto = require('crypto');
    const expectedPayload = `${discordId}:${timestamp}`;
    const expectedSignature = crypto.createHmac('sha256', clientSecret).update(expectedPayload).digest('hex');

    if (signature !== expectedSignature) return null;

    // Check if session is expired (7 days)
    const sessionAge = Date.now() - parseInt(timestamp, 10);
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in ms
    if (sessionAge > maxAge) return null;

    return discordId;
}

module.exports = async function handler(req, res) {
    // CORS
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.setHeader('Access-Control-Allow-Credentials', 'true');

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

    const cookies = parseCookies(req.headers.cookie);
    const discordId = verifySession(cookies['ghost_session']);

    if (!discordId) {
        return res.status(200).json({logged_in: false});
    }

    try {
        const {data, error} = await supabase
            .from('ghost_users')
            .select('discord_id, discord_username, avatar_url, logged_in_at')
            .eq('discord_id', discordId)
            .single();

        if (error || !data) {
            return res.status(200).json({logged_in: false});
        }

        return res.status(200).json({
            logged_in: true,
            user: data,
        });
    } catch (err) {
        console.error('Auth me error:', err);
        return res.status(500).json({error: 'Internal server error'});
    }
};
