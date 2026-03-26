const jwt = require('jsonwebtoken');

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

function requireAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Hiányzó vagy érvénytelen hitelesítés.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string') {
      return res.status(401).json({ error: 'Hiányzó vagy érvénytelen hitelesítés.' });
    }

    req.auth = {
      userId: payload.sub,
      role: typeof payload.role === 'string' ? payload.role : 'user',
    };

    return next();
  } catch {
    return res.status(401).json({ error: 'A munkamenet lejárt vagy érvénytelen.' });
  }
}

module.exports = {
  requireAuth,
};
