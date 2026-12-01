# Security Implementation: Current State

This guide records security controls that are active in the repository. Configuration values that are not connected to request handling are identified as such; they should not be treated as deployed protections.

## Active response headers

`vercel.json` applies the following headers to all paths:

- `X-Robots-Tag: index, follow`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`

The `/api/*` rule sets JSON content type, wildcard `Access-Control-Allow-Origin`, allowed methods `GET, POST, OPTIONS`, allowed headers `Content-Type, Authorization`, and `Cache-Control: private, max-age=60, must-revalidate`. The `/api/auth/*` rule overrides the cache policy with `no-store`. Some API handlers also implement their own OPTIONS response.

There is no active Content Security Policy header in `vercel.json` or `middleware.js`. The API CORS policy is permissive (`*`), not limited to the origin list in `api/lib/security-config.js`.

## Rate limiting

`middleware.js` applies process-local, IP-based fixed-window counts to non-static paths and returns HTTP 429 after a category limit is reached. API routes also use the separate in-memory helper in `api/lib/rate-limit.js`; the specific route categories and limits are listed in [RATE_LIMITING_GUIDE.md](./RATE_LIMITING_GUIDE.md).

These in-memory counters are not shared across instances. They should not be described as a distributed rate limiter or network-level DDoS protection.

## Discord OAuth and sessions

- `/api/auth/login` starts Discord OAuth with the `identify` scope, creates a random state value, and stores it in an HttpOnly, Secure, SameSite=Lax cookie for five minutes.
- `/api/auth/callback` validates the returned state against the cookie before exchanging the authorization code. It stores the user profile in Supabase and revokes the Discord access token on a best-effort basis.
- A random session ID and seven-day expiry are stored in the `ghost_sessions` table. The session token is HMAC-SHA256 signed using `DISCORD_CLIENT_SECRET`.
- The `ghost_session` cookie is HttpOnly, SameSite=Lax, scoped to `/`, and has a seven-day lifetime. The callback adds `Secure` for non-local hosts; the logout handler also uses `Secure` for non-local hosts.
- `/api/auth/me` verifies the token signature and expiry, then checks that the database session exists, is not revoked, and has not expired.
- `/api/auth/logout` accepts POST only, validates a same-origin request (and rejects a present `Sec-Fetch-Site` value other than `same-origin`), revokes the database session, and clears the cookie.
- Auth routes set `Cache-Control: no-store`. The service worker bypasses `/api/auth/` requests.

Required secrets and service identifiers are read from environment variables, including `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, Supabase settings, and optional Discord bot/guild/role settings. Data-writing and data-reading routes require the `API_SECRET` bearer token.

## Other request protections

- API handlers enforce HTTP methods and return 405 for unsupported methods.
- `/api/save-data`, `/api/get-all`, and `/api/discord-webhook` require `Authorization: Bearer <API_SECRET>`.
- `/api/save-data` and `/api/discord-webhook` respond to OPTIONS with wildcard-origin CORS headers.
- User profile and session data are queried or written through the Supabase client in the corresponding handlers.

## Configuration that is not active

`api/lib/security-config.js` exports a configuration object describing CSP, a restricted CORS origin list, input validation/sanitization, bot detection, request timeouts, and logging. A repository search shows that the module is not imported by the API handlers or middleware. Those values do not currently implement those protections.

Likewise, the `RATE_LIMIT_*` environment values in `vercel.json` are not read by the rate-limit implementations. Do not rely on the unused configuration object or environment entries when assessing deployed behavior.

## Operational checks

- Keep OAuth, Supabase, and API secrets in deployment environment variables; never commit them.
- Confirm production headers and cache behavior from the deployed site after changing `vercel.json`.
- Validate OAuth state, cookie flags, session revocation, and expiry after auth changes.
- Review CORS needs before changing the current wildcard API origin policy.
- Treat rate-limit behavior as per-instance until the implementation uses shared storage.

**Last updated:** 2026-12-01
