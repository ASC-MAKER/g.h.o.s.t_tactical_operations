const {supabase} = require('./lib/supabase');
const {checkRateLimit, getClientIP} = require('./lib/rate-limit');

module.exports = async function handler(req, res) {
    // CORS preflight
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        return res.status(204).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({error: 'Method not allowed. Use POST.'});
    }

    const ip = getClientIP(req);
    const rateLimitResult = checkRateLimit(ip, 'webhook');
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

    // Require API_SECRET for Discord bot authentication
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
        const {discord_id, discord_username, action, payload} = req.body || {};

        if (!discord_id || !action) {
            return res.status(400).json({error: 'Missing required fields: discord_id, action'});
        }

        const {data, error} = await supabase
            .from('ghost_data')
            .insert([
                {
                    discord_id,
                    discord_username: discord_username || null,
                    action,
                    payload: payload || {},
                },
            ])
            .select();

        if (error) {
            console.error('Supabase insert error:', error);
            return res.status(500).json({error: error.message});
        }

        return res.status(201).json({success: true, data});
    } catch (err) {
        console.error('Server error:', err);
        return res.status(500).json({error: 'Internal server error'});
    }
};
