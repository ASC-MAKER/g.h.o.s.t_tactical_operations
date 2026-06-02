// Rate Limiting Integration Guide
// How to implement rate limiting in your API endpoints

/**
 * INTEGRATION EXAMPLES
 * =====================
 * 
 * In your API route files, add rate limiting like this:
 */

// Example 1: Using middleware in Express app
/*
const express = require('express');
const { createRateLimitMiddleware } = require('./lib/rate-limit');

const app = express();

// Apply rate limiting to auth routes
app.use('/api/auth', createRateLimitMiddleware('auth'));
app.use('/api/auth/callback', createRateLimitMiddleware('authCallback'));

// Apply to other endpoints
app.use('/api/webhook/discord', createRateLimitMiddleware('webhook'));
app.use('/api/data', createRateLimitMiddleware('data'));
*/

// Example 2: Per-route rate limiting
/*
const { rateLimitHandler, getClientIP } = require('./lib/rate-limit');
const authLimiter = rateLimitHandler('auth');

exports.handler = (req, res) => {
  const ip = getClientIP(req);
  const limit = authLimiter.check(ip);
  
  if (limit.limited) {
    return res.status(429).json({
      error: 'Too Many Requests',
      retryAfter: limit.resetIn
    });
  }
  
  // Route handler logic here
  res.json({ success: true });
};
*/

// Example 3: Using as Express middleware
/*
const { createRateLimitMiddleware } = require('./lib/rate-limit');

// In your route file:
router.post(
  '/login',
  createRateLimitMiddleware('auth'),
  (req, res) => {
    // Your login handler
  }
);
*/

/**
 * RATE LIMIT TIERS
 * ================
 * 
 * - Global: 300 req/min (normal browsing)
 * - API General: 100 req/min (API calls)
 * - Auth: 20 req/min (login attempts)
 * - Auth Callback: 5 req/5min (Discord callback)
 * - Webhooks: 50 req/min (Discord webhooks)
 * - Contact Form: 10 req/5min (contact submissions)
 * - Static Assets: 1000 req/min (CSS, JS, images)
 * 
 * These limits are protective but allow normal user activity
 */

/**
 * HEADERS IN RESPONSES
 * ====================
 * 
 * Every rate-limited response includes:
 * 
 * - X-RateLimit-Limit: Maximum requests allowed
 * - X-RateLimit-Remaining: Requests remaining in window
 * - X-RateLimit-Reset: Unix timestamp when limit resets
 * - X-RateLimit-Window: Duration of limit window in seconds
 * - Retry-After: Seconds to wait before retrying (on 429)
 */

/**
 * ERROR RESPONSE (429 Too Many Requests)
 * ======================================
 */
const exampleError429 = {
  error: 'Too Many Requests',
  message: 'Rate limit exceeded. Maximum 20 requests per 60 seconds.',
  retryAfter: 45,
  remainingTime: 45,
};

/**
 * SUCCESS RESPONSE (with rate limit headers)
 * ==========================================
 * 
 * HTTP/1.1 200 OK
 * X-RateLimit-Limit: 20
 * X-RateLimit-Remaining: 18
 * X-RateLimit-Reset: 1716547200000
 * X-RateLimit-Window: 60
 * 
 * {
 *   "success": true,
 *   "data": { ... }
 * }
 */

/**
 * MONITORING & ADMIN
 * ==================
 */

// Get rate limiting statistics
/*
const { getStats } = require('./lib/rate-limit');

app.get('/admin/rate-limit-stats', (req, res) => {
  // Protected route - verify admin auth
  if (!isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
  
  res.json(getStats());
  // Returns: {
  //   totalTracked: 1234,
  //   storeSize: 98304,
  //   timestamp: "2026-05-24T12:00:00Z"
  // }
});
*/

// Reset a specific IP limit (admin use)
/*
const { resetLimit } = require('./lib/rate-limit');

app.post('/admin/reset-limit/:ip/:type', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
  
  resetLimit(req.params.ip, req.params.type);
  res.json({ success: true, message: `Reset ${req.params.type} limit for ${req.params.ip}` });
});
*/

// Clear all rate limits (emergency use)
/*
const { clearAllLimits } = require('./lib/rate-limit');

app.post('/admin/clear-all-limits', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
  
  const count = clearAllLimits();
  res.json({ success: true, message: `Cleared ${count} rate limit records` });
});
*/

/**
 * PROTECTING AGAINST DDoS
 * =======================
 * 
 * This implementation protects against:
 * 
 * 1. Brute Force Attacks
 *    - Auth endpoint limited to 20 req/min
 *    - Callback endpoint limited to 5 req/5min
 * 
 * 2. Botnet Attacks
 *    - Global 300 req/min limit per IP
 *    - Endpoint-specific limits
 * 
 * 3. Volumetric Attacks
 *    - Edge middleware catches massive volumes
 *    - Vercel's infrastructure handles network-level attacks
 * 
 * 4. Application-Layer Attacks
 *    - API-specific rate limiting
 *    - Webhook protection
 * 
 * For production, consider:
 * - Using Redis for distributed rate limiting
 * - Implementing CAPTCHA challenges on repeated failures
 * - Setting up alerts for suspicious patterns
 * - Using Vercel's DDoS protection and WAF
 * - Implementing IP whitelisting for trusted services
 */

/**
 * TESTING RATE LIMITS
 * ===================
 * 
 * Test with curl:
 * 
 * # Normal request (should succeed)
 * for i in {1..20}; do
 *   curl -H "X-Forwarded-For: 1.2.3.4" https://your-domain.com/api/auth/me
 * done
 * 
 * # This should return 429 (21st request)
 * curl -H "X-Forwarded-For: 1.2.3.4" https://your-domain.com/api/auth/me
 * 
 * # Different IP should work fine
 * curl -H "X-Forwarded-For: 5.6.7.8" https://your-domain.com/api/auth/me
 */

/**
 * DEPLOYMENT NOTES
 * ================
 * 
 * Vercel Edge:
 * - Middleware.js runs on Vercel's edge network
 * - Provides global DDoS protection
 * - Automatically scales with traffic
 * 
 * Node.js API:
 * - Rate limit utility runs in your Node.js functions
 * - In-memory storage (for single-region deployment)
 * - Use Redis for multi-region deployments
 * 
 * For production:
 * 1. Deploy middleware.js to Vercel
 * 2. Add rate-limit.js to your API lib folder
 * 3. Update API endpoints to use rate limiting
 * 4. Monitor with getStats() endpoint
 * 5. Consider adding Redis for distributed caching
 * 6. Set up alerts for rate limit patterns
 */

/**
 * REDIS UPGRADE (Optional for production)
 * ========================================
 * 
 * For distributed rate limiting:
 * 
 * npm install ioredis
 * 
 * Then update rate-limit.js to use Redis instead of Map
 */

module.exports = {
  integrationGuide: true,
  version: '1.0.0',
};
