# Performance and Responsive Design

This document describes the behavior implemented in the repository. Performance figures are not included unless they have been measured.

## Application and delivery

- The site is a static HTML/CSS/JavaScript project deployed with Vercel. `package.json` does not define a compilation or bundling step.
- `vercel.json` sets cache headers for CSS and JavaScript under `/assets/`, images under `/assets/img/`, and WebP image paths to `public, max-age=31536000, immutable`.
- Files under `/assets/sounds/` receive a one-day cache lifetime.
- `.html` paths receive a one-hour public cache with revalidation.
- The general `/api/` header rule sets `private, max-age=60, must-revalidate`; `/api/auth/` overrides this with `no-store`. Auth handlers also set `Cache-Control: no-store`.
- Because asset URLs are not content-hashed, replacing a file at an immutable URL can leave returning visitors with a stale browser or CDN copy until that cache is refreshed or expires.

## Service worker

The service worker is registered by `index.html`, `about.html`, `operatives.html`, `contact.html`, and `equipment.html`. The operations and protocols pages do not register it.

`sw.js` pre-caches the root page, `index.html`, the shared and home CSS files, and four shared JavaScript files. It then applies these strategies:

- CSS, JavaScript, WebP, PNG, and JPG requests: cache-first, then network.
- HTML and `/`: network-first, then cached response.
- API requests: network-first, then cached response; `/api/auth/` requests bypass the service worker.
- Other GET requests: network-first with cached fallback.

Offline availability depends on what has already been cached. The worker does not pre-cache every page or every page-specific stylesheet. It maintains three named caches (`ghost-v3`, `ghost-assets-v3`, `ghost-api-v2`) and handles a `CLEAR_CACHE` message by deleting all caches for the origin.

## Authentication requests

`assets/js/discord-auth.js` requests `/api/auth/me` on page load with `cache: 'no-store'` and a five-second timeout. It removes the legacy `ghost_auth_cache` session-storage entry; it does not cache authentication status. Equipment images are marked `loading="lazy"` by this script.

Pages include Google Fonts preconnect/preload links and load the stylesheet asynchronously using `media="print"` followed by `onload`. The font URL requests `display=swap`.

## Responsive layout

Shared styles use a 15px root font size and page-specific CSS supplies responsive breakpoints and grid layouts. The home, about, operatives, operations, and protocols layouts use narrower content widths and spacing than the previous oversized styles. The breakpoints differ between page stylesheets; this document does not claim that every viewport or device has been physically tested.

## Validation and monitoring

- Run the site locally with a static file server and inspect narrow, tablet, and desktop viewport widths.
- Check the browser console and network panel for failed assets, uncached requests, and layout overflow.
- Use Lighthouse or another performance tool to capture measurements before making numerical performance claims.
- Verify offline behavior only after the service worker has installed and the relevant pages and assets have been visited.

**Last updated:** 2026-12-01
