function resolveClientIp(req) {
  const forwardedFor = typeof req.headers['x-forwarded-for'] === 'string'
    ? req.headers['x-forwarded-for']
    : '';

  if (forwardedFor) {
    const firstHop = forwardedFor.split(',')[0].trim();
    if (firstHop) {
      return firstHop;
    }
  }

  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function getNumericEnvOrDefault(envName, defaultValue) {
  const raw = process.env[envName];
  if (typeof raw !== 'string' || !raw.trim()) {
    return defaultValue;
  }

  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : defaultValue;
}

function createLoginRateLimitMiddleware(options = {}) {
  const {
    maxAttemptsEnv = 'LOGIN_RATE_LIMIT_MAX_ATTEMPTS',
    windowMsEnv = 'LOGIN_RATE_LIMIT_WINDOW_MS',
    blockMsEnv = 'LOGIN_RATE_LIMIT_BLOCK_MS',
    staleEntryMsEnv = 'LOGIN_RATE_LIMIT_STALE_ENTRY_MS',
    cleanupEveryRequestsEnv = 'LOGIN_RATE_LIMIT_CLEANUP_EVERY',
    defaultMaxAttempts = 10,
    defaultWindowMs = 15 * 60 * 1000,
    defaultBlockMs = 15 * 60 * 1000,
    defaultStaleEntryMs = Math.max(defaultWindowMs, defaultBlockMs) * 2,
    defaultCleanupEveryRequests = 100,
    errorMessage = 'Túl sok bejelentkezési kísérlet erről az IP címről. Próbáld meg később.',
  } = options;

  const maxAttempts = getNumericEnvOrDefault(maxAttemptsEnv, defaultMaxAttempts);
  const windowMs = getNumericEnvOrDefault(windowMsEnv, defaultWindowMs);
  const blockMs = getNumericEnvOrDefault(blockMsEnv, defaultBlockMs);
  const staleEntryMs = getNumericEnvOrDefault(staleEntryMsEnv, defaultStaleEntryMs);
  const cleanupEveryRequests = getNumericEnvOrDefault(cleanupEveryRequestsEnv, defaultCleanupEveryRequests);

  const attemptsByIp = new Map();
  let requestCounter = 0;

  function cleanupStaleEntries(now) {
    for (const [entryIp, entry] of attemptsByIp.entries()) {
      const isBlockExpired = entry.blockedUntil <= now;
      const isStale = (now - entry.lastSeenAt) > staleEntryMs;
      if (isBlockExpired && isStale) {
        attemptsByIp.delete(entryIp);
      }
    }
  }

  return function loginRateLimitMiddleware(req, res, next) {
    const ip = resolveClientIp(req);
    const now = Date.now();

    req.clearLoginRateLimitAttempts = () => {
      attemptsByIp.delete(ip);
    };

    requestCounter += 1;
    if (requestCounter >= cleanupEveryRequests) {
      cleanupStaleEntries(now);
      requestCounter = 0;
    }

    const current = attemptsByIp.get(ip) || {
      count: 0,
      windowStart: now,
      blockedUntil: 0,
      lastSeenAt: now,
    };

    if (current.blockedUntil > now) {
      const retryAfterSeconds = Math.ceil((current.blockedUntil - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: errorMessage,
      });
    }

    if ((now - current.windowStart) > windowMs) {
      current.count = 0;
      current.windowStart = now;
    }

    current.count += 1;
    current.lastSeenAt = now;

    if (current.count > maxAttempts) {
      current.blockedUntil = now + blockMs;
      attemptsByIp.set(ip, current);

      const retryAfterSeconds = Math.ceil(blockMs / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: errorMessage,
      });
    }

    attemptsByIp.set(ip, current);
    return next();
  };
}

module.exports = {
  createLoginRateLimitMiddleware,
};
