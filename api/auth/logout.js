// GET /api/auth/logout
// Clears the session cookie and redirects to contact page

module.exports = function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Clear the session cookie
    res.setHeader('Set-Cookie', 'ghost_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0');

    res.writeHead(302, { Location: '/contact.html' });
    res.end();
};
