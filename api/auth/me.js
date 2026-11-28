// GET /api/auth/me
// Returns the currently logged-in user's profile, or { logged_in: false }

const {supabase} = require('../lib/supabase');
const {checkRateLimit, getClientIP} = require('../lib/rate-limit');
const {parseCookies, verifySessionToken} = require('../lib/auth-session');

module.exports = async function handler(req, res) {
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

    const cookies = parseCookies(req.headers.cookie);
    const sessionIdentity = verifySessionToken(cookies['ghost_session']);

    if (!sessionIdentity) {
        return res.status(200).json({logged_in: false});
    }

    try {
        const [sessionResult, userResult] = await Promise.all([
            supabase
                .from('ghost_sessions')
                .select('session_id')
                .eq('session_id', sessionIdentity.sessionId)
                .eq('discord_id', sessionIdentity.discordId)
                .is('revoked_at', null)
                .gt('expires_at', new Date().toISOString())
                .maybeSingle(),
            supabase
                .from('ghost_users')
                .select('discord_id, discord_username, avatar_url, logged_in_at')
                .eq('discord_id', sessionIdentity.discordId)
                .maybeSingle(),
        ]);

        if (sessionResult.error) {
            console.error('Auth session lookup error:', sessionResult.error);
            return res.status(500).json({error: 'Failed to verify login session'});
        }

        if (!sessionResult.data) {
            return res.status(200).json({logged_in: false});
        }

        if (userResult.error) {
            console.error('Auth user lookup error:', userResult.error);
            return res.status(500).json({error: 'Failed to verify user profile'});
        }

        if (!userResult.data) {
            return res.status(200).json({logged_in: false});
        }

        return res.status(200).json({
            logged_in: true,
            user: userResult.data,
        });
    } catch (err) {
        console.error('Auth me error:', err);
        return res.status(500).json({error: 'Internal server error'});
    }
};
