const { supabase } = require('./lib/supabase');

module.exports = async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed. Use GET.' });
    }

    // Optional: protect with API_SECRET header
    const apiSecret = process.env.API_SECRET;
    if (apiSecret) {
        const authHeader = req.headers['authorization'] || '';
        const token = authHeader.replace('Bearer ', '');

        if (token !== apiSecret) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
    }

    try {
        const { data, error } = await supabase
            .from('ghost_data')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Supabase select error:', error);
            return res.status(500).json({ error: error.message });
        }

        return res.status(200).json({ success: true, count: data.length, data });
    } catch (err) {
        console.error('Server error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
