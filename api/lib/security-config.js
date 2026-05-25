// G.H.O.S.T Security Configuration
// Comprehensive protection against common web attacks

module.exports = {
  /**
   * SECURITY HEADERS
   * All responses should include these headers
   */
  securityHeaders: {
    // Prevent MIME type sniffing
    'X-Content-Type-Options': 'nosniff',

    // Enable XSS filtering in browsers
    'X-XSS-Protection': '1; mode=block',

    // Prevent clickjacking attacks
    'X-Frame-Options': 'DENY',

    // Control referrer information
    'Referrer-Policy': 'strict-origin-when-cross-origin',

    // Content Security Policy - prevent injection attacks
    'Content-Security-Policy': `
      default-src 'self';
      script-src 'self' https://fonts.googleapis.com https://vercel.live https://*.vercel.app;
      style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
      font-src 'self' https://fonts.gstatic.com;
      img-src 'self' data: https:;
      connect-src 'self' https://*.vercel.app https://discord.com https://api.discord.com;
      frame-ancestors 'none';
      base-uri 'self';
      form-action 'self';
    `.replace(/\n/g, ''),

    // Force HTTPS
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',

    // Prevent information leakage
    'X-Powered-By': 'G.H.O.S.T Tactical Operations',

    // Control permissions
    'Permissions-Policy': `
      geolocation=(),
      microphone=(),
      camera=(),
      payment=(),
      usb=(),
      magnetometer=(),
      gyroscope=(),
      accelerometer=()
    `.replace(/\n/g, ''),
  },

  /**
   * CORS CONFIGURATION
   * Only allow trusted origins
   */
  cors: {
    allowedOrigins: [
      'https://g-h-o-s-t-tactical-operations.vercel.app',
      'https://www.g-h-o-s-t-tactical-operations.vercel.app',
      'http://localhost:3000', // Development only
      'http://localhost:5000', // Development only
    ],
    allowedMethods: ['GET', 'POST', 'OPTIONS', 'HEAD'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
      'X-RateLimit-Window',
    ],
    credentials: true,
    maxAge: 600, // 10 minutes
  },

  /**
   * RATE LIMITING CONFIGURATION
   * Different limits for different endpoints
   */
  rateLimiting: {
    // Per IP address limits
    perIP: {
      global: { requests: 300, window: 60 },        // 300 req/min
      api: { requests: 100, window: 60 },           // 100 req/min
      auth: { requests: 20, window: 60 },           // 20 req/min
      authCallback: { requests: 5, window: 300 },   // 5 req/5min
      webhook: { requests: 50, window: 60 },        // 50 req/min
      contact: { requests: 10, window: 300 },       // 10 req/5min
      static: { requests: 1000, window: 60 },       // 1000 req/min
    },

    // Response behavior
    responses: {
      statusCode: 429,
      message: 'Too Many Requests',
      includeRetryAfter: true,
      logViolations: true,
    },

    // Storage backend
    storage: 'memory', // 'memory' or 'redis'
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD,
      db: 0,
    },
  },

  /**
   * REQUEST VALIDATION
   * Validate and sanitize all inputs
   */
  validation: {
    // Maximum request sizes
    maxJsonSize: '10kb',
    maxUrlEncodedSize: '10kb',
    maxHeaderSize: 8192,

    // Timeout settings
    requestTimeout: 30000, // 30 seconds
    keepAliveTimeout: 65000, // 65 seconds

    // Input sanitization
    sanitize: {
      enabled: true,
      removeScripts: true,
      escapeTags: true,
    },
  },

  /**
   * BOT DETECTION
   * Identify and block suspicious traffic
   */
  botDetection: {
    enabled: true,

    // User-Agent patterns to block
    blockedUserAgents: [
      /bot/i,
      /crawler/i,
      /spider/i,
      /scraper/i,
      /nikto/i,
      /sqlmap/i,
      /nmap/i,
      /nessus/i,
      /burp/i,
      /zaproxy/i,
    ],

    // Suspicious patterns
    suspiciousPatterns: {
      rapidRequests: { threshold: 10, window: 1000 }, // 10 reqs in 1 second
      pathTraversal: /\.\.[\/\\]/,
      sqlInjection: /union|select|insert|update|delete|drop|exec|execute/i,
      xssAttempt: /script|onerror|onload|onclick|javascript:/i,
    },

    // Challenge options
    challenge: {
      enabled: true,
      type: 'javascript', // 'javascript' or 'captcha'
      timeout: 5000,
    },
  },

  /**
   * AUTHENTICATION SECURITY
   * Secure auth token handling
   */
  authentication: {
    // Session configuration
    session: {
      secure: true,
      httpOnly: true,
      sameSite: 'Strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },

    // Token settings
    token: {
      algorithm: 'HS256',
      expiresIn: '24h',
      refreshExpiresIn: '7d',
    },

    // OAuth2 security
    oauth2: {
      requireHttps: true,
      stateCookieName: 'oauth_state',
      stateCookieMaxAge: 600, // 10 minutes
      validateState: true,
    },

    // Password policy (if applicable)
    passwordPolicy: {
      minLength: 12,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSpecialChars: true,
      maxAge: 90, // days
      historySize: 5,
    },
  },

  /**
   * LOGGING & MONITORING
   * Track security events
   */
  logging: {
    enabled: true,
    level: 'info', // 'error', 'warn', 'info', 'debug'

    // What to log
    logTypes: {
      rateLimitViolations: true,
      authFailures: true,
      suspiciousPatterns: true,
      botDetection: true,
      corsViolations: true,
      invalidRequests: true,
    },

    // Storage
    storage: 'console', // 'console' or 'file'
    file: {
      path: './logs/security.log',
      maxSize: '100M',
      maxFiles: 10,
    },
  },

  /**
   * ENVIRONMENT-SPECIFIC SETTINGS
   */
  environment: process.env.NODE_ENV || 'production',
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',

  /**
   * FEATURE FLAGS
   * Enable/disable security features
   */
  features: {
    rateLimiting: true,
    contentSecurityPolicy: true,
    corsProtection: true,
    botDetection: !process.env.NODE_ENV?.includes('development'),
    requestValidation: true,
    securityHeaders: true,
    inputSanitization: true,
    requestLogging: true,
  },
};
