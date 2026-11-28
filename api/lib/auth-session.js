const crypto = require('crypto');

const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;
    cookieHeader.split(';').forEach((cookie) => {
        const [name, ...rest] = cookie.trim().split('=');
        cookies[name] = rest.join('=');
    });
    return cookies;
}

function createSessionToken(discordId, sessionId, timestamp) {
    const clientSecret = process.env.DISCORD_CLIENT_SECRET;
    if (!clientSecret) {
        throw new Error('DISCORD_CLIENT_SECRET is not configured.');
    }

    const payload = `${discordId}:${timestamp}:${sessionId}`;
    const signature = crypto.createHmac('sha256', clientSecret).update(payload).digest('hex');
    return `${payload}:${signature}`;
}

function verifySessionToken(sessionToken) {
    if (typeof sessionToken !== 'string') return null;

    const parts = sessionToken.split(':');
    if (parts.length !== 4) return null;

    const [discordId, timestampString, sessionId, signature] = parts;
    const timestamp = Number(timestampString);
    const clientSecret = process.env.DISCORD_CLIENT_SECRET;

    if (
        !discordId ||
        !/^\d+$/.test(timestampString) ||
        !Number.isSafeInteger(timestamp) ||
        !/^[a-f\d]{32}$/i.test(sessionId) ||
        !/^[a-f\d]{64}$/i.test(signature) ||
        !clientSecret
    ) {
        return null;
    }

    const age = Date.now() - timestamp;
    if (age < 0 || age > SESSION_MAX_AGE_MS) return null;

    const payload = `${discordId}:${timestampString}:${sessionId}`;
    const expectedSignature = crypto.createHmac('sha256', clientSecret).update(payload).digest();
    const suppliedSignature = Buffer.from(signature, 'hex');
    if (!crypto.timingSafeEqual(expectedSignature, suppliedSignature)) return null;

    return {discordId, sessionId};
}

module.exports = {createSessionToken, parseCookies, verifySessionToken};
