const { supabase } = require('./lib/supabase');

module.exports = async function handler(req, res) {
    // CORS preflight
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        return res.status(204).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed. Use POST.' });
    }

    try {
        const { discord_id, discord_username, action, payload } = req.body || {};

        if (!action) {
            return res.status(400).json({ error: 'Missing required field: action' });
        }

        const { data, error } = await supabase
            .from('ghost_data')
            .insert([
                {
                    discord_id: discord_id || null,
                    discord_username: discord_username || null,
                    action,
                    payload: payload || {},
                },
            ])
            .select();

        if (error) {
            console.error('Supabase insert error:', error);
            return res.status(500).json({ error: error.message });
        }

        return res.status(201).json({ success: true, data });
    } catch (err) {
        console.error('Server error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
