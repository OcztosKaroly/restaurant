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

function createLoginRateLimitMiddleware() {
  const maxAttempts = Number.parseInt(process.env.LOGIN_RATE_LIMIT_MAX_ATTEMPTS || '10', 10);
  const windowMs = Number.parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || String(15 * 60 * 1000), 10);
  const blockMs = Number.parseInt(process.env.LOGIN_RATE_LIMIT_BLOCK_MS || String(15 * 60 * 1000), 10);
  const staleEntryMs = Number.parseInt(
    process.env.LOGIN_RATE_LIMIT_STALE_ENTRY_MS || String(Math.max(windowMs, blockMs) * 2),
    10
  );
  const cleanupEveryRequests = Number.parseInt(process.env.LOGIN_RATE_LIMIT_CLEANUP_EVERY || '100', 10);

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
        error: 'Túl sok bejelentkezési kísérlet erről az IP címről. Próbáld meg később.',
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
        error: 'Túl sok bejelentkezési kísérlet erről az IP címről. Próbáld meg később.',
      });
    }

    attemptsByIp.set(ip, current);
    return next();
  };
}

module.exports = {
  createLoginRateLimitMiddleware,
};
