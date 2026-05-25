export default async function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (
    path.match(/\.(css|js|webp|png|jpg|jpeg|svg|ico|json|xml|woff2?)$/) ||
    path.startsWith('/assets/') ||
    path === '/favicon.ico'
  ) {
    return;
  }

  const ip = getClientIP(request);
  const endpointType = getEndpointType(path);
  const config = RATE_LIMITS[endpointType] || RATE_LIMITS.global;

  if (isRateLimited(ip, endpointType, config.limit, config.window)) {
    console.warn(`[RATE_LIMIT] IP ${ip} exceeded ${endpointType} limit at ${new Date().toISOString()}`);

    return new Response(
      JSON.stringify({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Maximum ${config.limit} requests per ${config.window} seconds.`,
        retryAfter: config.window,
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(config.window),
          'X-RateLimit-Limit': String(config.limit),
          'X-RateLimit-Window': String(config.window),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  return;
}

const RATE_LIMITS = {
  global: { limit: 300, window: 60 },
  api: { limit: 100, window: 60 },
  auth: { limit: 20, window: 60 },
  webhook: { limit: 50, window: 60 },
  static: { limit: 1000, window: 60 },
  contact: { limit: 10, window: 300 },
};

const rateLimitStore = new Map();

function getRateLimitData(ip) {
  if (!rateLimitStore.has(ip)) {
    rateLimitStore.set(ip, {});
  }
  return rateLimitStore.get(ip);
}

function isRateLimited(ip, endpoint, limit, window) {
  const data = getRateLimitData(ip);
  const now = Date.now();
  const key = endpoint;

  if (!data[key]) {
    data[key] = { count: 0, reset: now + window * 1000 };
  }

  const record = data[key];

  if (now > record.reset) {
    record.count = 0;
    record.reset = now + window * 1000;
  }

  if (record.count >= limit) {
    return true;
  }

  record.count++;
  return false;
}

function getClientIP(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }
  return 'unknown';
}

function getEndpointType(path) {
  if (path.startsWith('/api/auth')) return 'auth';
  if (path.startsWith('/api/') && path.includes('webhook')) return 'webhook';
  if (path.startsWith('/api/') && path.includes('save-data')) return 'contact';
  if (path.startsWith('/api/')) return 'api';
  if (path.endsWith('.html')) return 'global';
  return 'global';
}
