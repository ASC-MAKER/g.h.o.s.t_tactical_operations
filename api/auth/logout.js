// POST /api/auth/logout
// Revokes the current session and clears its HTTP-only cookie.

const {supabase} = require('../lib/supabase');
const {checkRateLimit, getClientIP} = require('../lib/rate-limit');
const {parseCookies, verifySessionToken} = require('../lib/auth-session');

function isSameOriginRequest(req) {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const protocol = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim().toLowerCase();

    if (!origin || !host || !/^https?$/.test(protocol)) return false;

    try {
        return new URL(origin).origin === new URL(`${protocol}://${host}`).origin;
    } catch {
        return false;
    }
}

module.exports = async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
        return res.status(405).json({error: 'Method not allowed. Use POST.'});
    }

    const fetchSite = req.headers['sec-fetch-site'];
    if (!isSameOriginRequest(req) || (fetchSite && fetchSite !== 'same-origin')) {
        return res.status(403).json({error: 'Forbidden: same-origin request required'});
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

    if (sessionIdentity) {
        try {
            const {error} = await supabase
                .from('ghost_sessions')
                .update({revoked_at: new Date().toISOString()})
                .eq('session_id', sessionIdentity.sessionId)
                .eq('discord_id', sessionIdentity.discordId)
                .is('revoked_at', null);

            if (error) {
                console.error('Auth session revoke error:', error);
                return res.status(500).json({error: 'Failed to revoke login session'});
            }
        } catch (err) {
            console.error('Auth session revoke error:', err);
            return res.status(500).json({error: 'Failed to revoke login session'});
        }
    }

    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const secureFlag = host && !host.includes('localhost') ? 'Secure; ' : '';
    res.setHeader('Set-Cookie', `ghost_session=; HttpOnly; ${secureFlag}SameSite=Lax; Path=/; Max-Age=0`);
    return res.status(200).json({success: true});
};
