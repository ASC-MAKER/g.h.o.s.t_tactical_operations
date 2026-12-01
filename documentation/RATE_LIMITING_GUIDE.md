# Rate Limiting: Current Behavior

Two independent in-memory rate limiters exist: the Vercel middleware in `middleware.js` and the API helper in `api/lib/rate-limit.js`. Both use fixed windows and process-local `Map` storage. They are not a shared or durable counter across serverless instances.

## Vercel middleware

The middleware counts requests by client IP and endpoint category. It skips common static file extensions and all paths under `/assets/`.

| Request path | Limit |
| --- | ---: |
| `/api/auth/*` | 20 requests per 60 seconds |
| `/api/*` containing `webhook` | 50 requests per 60 seconds |
| `/api/*` containing `save-data` | 10 requests per 300 seconds |
| Other `/api/*` | 100 requests per 60 seconds |
| Other non-static paths | 300 requests per 60 seconds |

When blocked, middleware returns HTTP 429 with `Retry-After`, `X-RateLimit-Limit`, and `X-RateLimit-Window` headers and a JSON error body. Its `static` limit entry is not used: static resources are returned from the middleware before limit classification. The middleware also does not apply the API helper's separate `authCallback` limit.

## API route limits

API handlers call `checkRateLimit` directly before their main processing:

| API route(s) | Helper category | Limit |
| --- | --- | ---: |
| `/api/auth/login`, `/api/auth/me`, `/api/auth/logout` | `auth` | 20 requests per 60 seconds |
| `/api/auth/callback` | `authCallback` | 5 requests per 300 seconds |
| `/api/discord-webhook` | `webhook` | 50 requests per 60 seconds |
| `/api/get-all`, `/api/save-data` | `data` | 100 requests per 60 seconds |

The helper also defines `discord` (50/min) and `general` (300/min) categories, but the listed API handlers do not use them. The generic `createRateLimitMiddleware` is exported for explicit use, but the current API routes use direct checks.

The API handlers set `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`. Their 429 JSON responses include `retryAfter`; the handlers do not set a `Retry-After` header or `X-RateLimit-Window`. Requests to API paths can be counted by both the Vercel middleware and an API handler, using separate stores and categories.

The helper starts a one-minute cleanup interval and removes records more than ten minutes past their reset time. `getStats`, `resetLimit`, and `clearAllLimits` are library functions; no admin monitoring or reset route is implemented in this repository.

## Configuration and deployment notes

- The numeric limits are constants in `middleware.js` and `api/lib/rate-limit.js`.
- The `RATE_LIMIT_*` environment values in `vercel.json` are not read by these implementations.
- Both stores are in memory. Counts can be independent across serverless instances or middleware isolates and may reset when an instance is replaced; they are not a distributed enforcement mechanism.
- `api/lib/rate-limit.js` accepts `x-forwarded-for` and `x-real-ip` before the socket address. Deploy only behind infrastructure that supplies trusted forwarding headers.
- `api/lib/security-config.js` contains additional proposed rate-limit values but is not imported by the middleware or API handlers.

For code changes, update the constants in the implementation and verify the corresponding request path, window, response headers, and 429 body. Do not treat example limits in this guide as runtime configuration.

**Last updated:** 2026-12-01
