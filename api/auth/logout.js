// GET /api/auth/logout
// Clears the session cookie and redirects to contact page

const {checkRateLimit, getClientIP} = require('../lib/rate-limit');

module.exports = function handler(req, res) {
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

    // Clear the session cookie
    res.setHeader('Set-Cookie', 'ghost_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0');

    res.writeHead(302, {Location: '/contact.html'});
    res.end();
};
