const jwt = require('jsonwebtoken');

const ALLOWED_ROLES = new Set(['user', 'admin', 'superadmin']);

function getRequiredJwtSecret() {
  const value = process.env.JWT_SECRET;
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Missing required environment variable: JWT_SECRET');
  }

  return value.trim();
}

const JWT_SECRET = getRequiredJwtSecret();

function getBearerToken(req) {
  const authorization = typeof req.headers?.authorization === 'string' ? req.headers.authorization : '';
  if (!authorization.toLowerCase().startsWith('bearer ')) {
    return '';
  }

  return authorization.slice(7).trim();
}

function normalizeRole(role) {
  if (typeof role !== 'string') {
    return 'user';
  }

  const normalized = role.trim().toLowerCase();
  return ALLOWED_ROLES.has(normalized) ? normalized : 'user';
}

function decodeTokenToAuth(token) {
  const payload = jwt.verify(token, JWT_SECRET);
  if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string' || !payload.sub.trim()) {
    return null;
  }

  return {
    userId: payload.sub,
    role: normalizeRole(payload.role),
  };
}

function requireAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Hiányzó vagy érvénytelen hitelesítés.' });
  }

  try {
    const auth = decodeTokenToAuth(token);
    if (!auth) {
      return res.status(401).json({ error: 'Hiányzó vagy érvénytelen hitelesítés.' });
    }

    req.auth = auth;

    return next();
  } catch {
    return res.status(401).json({ error: 'A munkamenet lejárt vagy érvénytelen.' });
  }
}

function attachAuthIfPresent(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return next();
  }

  try {
    const auth = decodeTokenToAuth(token);
    if (!auth) {
      return res.status(401).json({ error: 'Hiányzó vagy érvénytelen hitelesítés.' });
    }

    req.auth = auth;
    return next();
  } catch {
    return res.status(401).json({ error: 'A munkamenet lejárt vagy érvénytelen.' });
  }
}

function requireRole(...allowedRoles) {
  const normalizedAllowedRoles = Array.from(
    new Set(allowedRoles.map(role => normalizeRole(role)).filter(Boolean))
  );

  return function requireRoleMiddleware(req, res, next) {
    if (!req.auth || typeof req.auth.userId !== 'string') {
      return res.status(401).json({ error: 'Hiányzó vagy érvénytelen hitelesítés.' });
    }

    const currentRole = normalizeRole(req.auth.role);
    if (!normalizedAllowedRoles.includes(currentRole)) {
      return res.status(403).json({ error: 'Nincs jogosultság ehhez a művelethez.' });
    }

    return next();
  };
}

const requireAnyStaff = requireRole('admin', 'superadmin');

function rejectStaff(req, res, next) {
  const currentRole = normalizeRole(req.auth?.role);
  if (currentRole === 'admin' || currentRole === 'superadmin') {
    return res.status(403).json({ error: 'A felület szerepköröd számára nem elérhető.' });
  }

  return next();
}

module.exports = {
  requireAuth,
  attachAuthIfPresent,
  requireRole,
  requireAnyStaff,
  rejectStaff,
  normalizeRole,
};
