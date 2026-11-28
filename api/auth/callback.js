// GET /api/auth/callback
// Discord redirects here after user authorizes. Exchanges code for token,
// fetches user profile, saves to Supabase, sets secure session cookie.

const {supabase} = require('../lib/supabase');
const {checkRateLimit, getClientIP} = require('../lib/rate-limit');
const {createSessionToken, parseCookies} = require('../lib/auth-session');

module.exports = async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'GET') {
        return res.status(405).json({error: 'Method not allowed'});
    }

    const ip = getClientIP(req);
    const rateLimitResult = checkRateLimit(ip, 'authCallback');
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

    const {code, state} = req.query || {};

    if (!code) {
        return res.status(400).json({error: 'Missing authorization code from Discord'});
    }

    // Validate CSRF state
    const cookies = parseCookies(req.headers.cookie);
    const savedState = cookies['ghost_oauth_state'];

    if (!state || !savedState || state !== savedState) {
        return res.status(403).json({error: 'Invalid state parameter — possible CSRF attack'});
    }

    const clientId = process.env.DISCORD_CLIENT_ID;
    const clientSecret = process.env.DISCORD_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        return res.status(500).json({error: 'Discord OAuth credentials not configured'});
    }

    const protocol = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/auth/callback`;

    try {
        // 1. Exchange code for access token
        const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                grant_type: 'authorization_code',
                code,
                redirect_uri: redirectUri,
            }),
        });

        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok || !tokenData.access_token) {
            console.error('Discord token exchange failed:', tokenData);
            return res.status(400).json({error: 'Failed to exchange code for token'});
        }

        // 2. Fetch user profile from Discord
        const userResponse = await fetch('https://discord.com/api/users/@me', {
            headers: {Authorization: `Bearer ${tokenData.access_token}`},
        });

        const userData = await userResponse.json();

        if (!userResponse.ok || !userData.id) {
            console.error('Discord user fetch failed:', userData);
            return res.status(400).json({error: 'Failed to fetch Discord user profile'});
        }

        // 3. Build avatar URL
        let avatarUrl = null;
        if (userData.avatar) {
            const ext = userData.avatar.startsWith('a_') ? 'gif' : 'png';
            avatarUrl = `https://cdn.discordapp.com/avatars/${userData.id}/${userData.avatar}.${ext}`;
        }

        // 4. Upsert user into Supabase
        const {error: dbError} = await supabase.from('ghost_users').upsert(
            {
                discord_id: userData.id,
                discord_username: userData.global_name || userData.username,
                avatar_url: avatarUrl,
                logged_in_at: new Date().toISOString(),
            },
            {onConflict: 'discord_id'}
        );

        if (dbError) {
            console.error('Supabase upsert error:', dbError);
            return res.status(500).json({error: 'Failed to save user data'});
        }

        // 5. Asignar rol "Verificado" en el servidor de Discord
        const botToken = process.env.DISCORD_BOT_TOKEN;
        const guildId = process.env.DISCORD_GUILD_ID;
        const roleId = process.env.DISCORD_VERIFIED_ROLE_ID;

        if (botToken && guildId && roleId && userData.id) {
            try {
                const addRoleResponse = await fetch(
                    `https://discord.com/api/v10/guilds/${guildId}/members/${userData.id}/roles/${roleId}`,
                    {
                        method: 'PUT',
                        headers: {
                            Authorization: `Bot ${botToken}`,
                            'Content-Type': 'application/json',
                            'X-Audit-Log-Reason': 'Verificación G.H.O.S.T Web Oauth2',
                        },
                    }
                );

                if (!addRoleResponse.ok && addRoleResponse.status !== 204) {
                    console.error('Error al asignar rol en Discord:', await addRoleResponse.text());
                } else {
                    console.log(`Rol asignado al usuario ${userData.id}`);
                }
            } catch (roleErr) {
                console.error('Excepción al asignar rol:', roleErr);
            }
        }

        // 6. Revoke Discord access token immediately (we don't need it anymore)
        fetch('https://discord.com/api/oauth2/token/revoke', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                token: tokenData.access_token,
            }),
        }).catch(() => {
            /* best-effort revoke */
        });

        // 7. Persist a revocable session and create its signed cookie token
        const crypto = require('crypto');
        const sessionId = crypto.randomBytes(16).toString('hex');
        const sessionTimestamp = Date.now();
        const expiresAt = new Date(sessionTimestamp + 7 * 24 * 60 * 60 * 1000).toISOString();
        const {error: sessionError} = await supabase.from('ghost_sessions').insert({
            session_id: sessionId,
            discord_id: userData.id,
            expires_at: expiresAt,
        });

        if (sessionError) {
            console.error('Supabase session insert error:', sessionError);
            return res.status(500).json({error: 'Failed to create login session'});
        }

        const sessionToken = createSessionToken(userData.id, sessionId, sessionTimestamp);

        // 8. Set secure HTTP-only session cookie + clear OAuth state cookie
        const isProduction = host && !host.includes('localhost');
        const cookieFlags = `HttpOnly; ${isProduction ? 'Secure;' : ''} SameSite=Lax; Path=/; Max-Age=604800`; // 7 days

        res.setHeader('Set-Cookie', [
            `ghost_session=${sessionToken}; ${cookieFlags}`,
            `ghost_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`,
        ]);

        // 9. Redirect user back to contact page
        res.writeHead(302, {Location: '/contact.html'});
        res.end();
    } catch (err) {
        console.error('OAuth callback error:', err);
        return res.status(500).json({error: 'Internal server error during login'});
    }
};
