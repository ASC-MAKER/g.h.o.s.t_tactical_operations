// Rate Limiting Utility for Node.js API Endpoints
// Use this in your API routes for backend rate limiting

const rateLimitStore = new Map();
const RATE_LIMIT_CLEANUP_INTERVAL = 60000; // Clean up every minute

/**
 * Rate limit configuration
 */
const LIMITS = {
  auth: { max: 20, window: 60 },          // 20 requests per minute
  authCallback: { max: 5, window: 300 },  // 5 requests per 5 minutes
  discord: { max: 50, window: 60 },       // 50 requests per minute
  webhook: { max: 50, window: 60 },       // 50 requests per minute
  data: { max: 100, window: 60 },         // 100 requests per minute
  general: { max: 300, window: 60 },      // 300 requests per minute
};

/**
 * Get client IP from Express request
 */
function getClientIP(req) {
  return (
    req.headers['x-forwarded-for']?.split(',')[0].trim() ||
    req.headers['x-real-ip'] ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

/**
 * Check and enforce rate limit
 * @param {string} identifier - IP address or user ID
 * @param {string} limitType - Type of rate limit (auth, webhook, etc.)
 * @returns {object} - { limited: boolean, remaining: number, resetIn: number }
 */
function checkRateLimit(identifier, limitType = 'general') {
  const now = Date.now();
  const config = LIMITS[limitType] || LIMITS.general;
  const key = `${limitType}:${identifier}`;

  // Initialize or get existing record
  if (!rateLimitStore.has(key)) {
    rateLimitStore.set(key, {
      count: 0,
      resetAt: now + config.window * 1000,
    });
  }

  const record = rateLimitStore.get(key);

  // Reset if window has expired
  if (now >= record.resetAt) {
    record.count = 0;
    record.resetAt = now + config.window * 1000;
  }

  // Check if limited
  const limited = record.count >= config.max;

  // Increment count
  if (!limited) {
    record.count++;
  }

  // Calculate remaining and reset time
  const remaining = Math.max(0, config.max - record.count);
  const resetIn = Math.ceil((record.resetAt - now) / 1000);

  return {
    limited,
    remaining,
    resetIn,
    limit: config.max,
    window: config.window,
  };
}

/**
 * Express middleware for rate limiting
 * Usage: app.use('/api/auth', createRateLimitMiddleware('auth'));
 */
function createRateLimitMiddleware(limitType = 'general') {
  return (req, res, next) => {
    const ip = getClientIP(req);
    const rateLimitResult = checkRateLimit(ip, limitType);

    // Add headers
    res.set('X-RateLimit-Limit', rateLimitResult.limit.toString());
    res.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
    res.set('X-RateLimit-Reset', (Date.now() + rateLimitResult.resetIn * 1000).toString());
    res.set('X-RateLimit-Window', rateLimitResult.window.toString());

    if (rateLimitResult.limited) {
      console.warn(
        `[RATE_LIMIT] ${limitType.toUpperCase()} limit exceeded for IP: ${ip} at ${new Date().toISOString()}`
      );

      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Maximum ${rateLimitResult.limit} requests per ${rateLimitResult.window} seconds.`,
        retryAfter: rateLimitResult.resetIn,
        remainingTime: rateLimitResult.resetIn,
      });
    }

    // Store rate limit info on request for logging
    req.rateLimit = rateLimitResult;
    next();
  };
}

/**
 * Manual rate limit check (for use in route handlers)
 * Usage in route: const { limited } = checkRateLimit(ip, 'webhook');
 */
function rateLimitHandler(limitType = 'general') {
  return {
    check: (identifier) => checkRateLimit(identifier, limitType),
    middleware: () => createRateLimitMiddleware(limitType),
  };
}

/**
 * Clean up old rate limit records periodically
 */
function startCleanupInterval() {
  setInterval(() => {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, record] of rateLimitStore.entries()) {
      // Remove records that have been inactive for 10 minutes
      if (now - record.resetAt > 600000) {
        rateLimitStore.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`[RATE_LIMIT] Cleaned up ${cleaned} expired records`);
    }
  }, RATE_LIMIT_CLEANUP_INTERVAL);
}

/**
 * Get current rate limit stats for monitoring
 */
function getStats() {
  return {
    totalTracked: rateLimitStore.size,
    storeSize: new Blob([JSON.stringify(Array.from(rateLimitStore.entries()))]).size,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Reset rate limit for a specific identifier (admin use)
 */
function resetLimit(identifier, limitType) {
  const key = `${limitType}:${identifier}`;
  rateLimitStore.delete(key);
  console.log(`[RATE_LIMIT] Reset limit for ${key}`);
}

/**
 * Clear all rate limits (use with caution)
 */
function clearAllLimits() {
  const count = rateLimitStore.size;
  rateLimitStore.clear();
  console.log(`[RATE_LIMIT] Cleared all ${count} rate limit records`);
  return count;
}

// Start cleanup interval when module loads
startCleanupInterval();

module.exports = {
  checkRateLimit,
  createRateLimitMiddleware,
  rateLimitHandler,
  getClientIP,
  getStats,
  resetLimit,
  clearAllLimits,
  LIMITS,
};
