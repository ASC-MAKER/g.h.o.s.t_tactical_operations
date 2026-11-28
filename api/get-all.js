const {supabase} = require('./lib/supabase');
const {checkRateLimit, getClientIP} = require('./lib/rate-limit');

module.exports = async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({error: 'Method not allowed. Use GET.'});
    }

    const ip = getClientIP(req);
    const rateLimitResult = checkRateLimit(ip, 'data');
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

    // Require API_SECRET for authentication
    const apiSecret = process.env.API_SECRET;
    if (!apiSecret) {
        console.error('API_SECRET not configured on server.');
        return res.status(500).json({error: 'Server misconfiguration'});
    }

    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.replace('Bearer ', '');

    if (token !== apiSecret) {
        return res.status(401).json({error: 'Unauthorized — invalid or missing Bearer token'});
    }

    try {
        const {data, error} = await supabase.from('ghost_data').select('*').order('created_at', {ascending: false});

        if (error) {
            console.error('Supabase select error:', error);
            return res.status(500).json({error: error.message});
        }

        return res.status(200).json({success: true, count: data.length, data});
    } catch (err) {
        console.error('Server error:', err);
        return res.status(500).json({error: 'Internal server error'});
    }
};
