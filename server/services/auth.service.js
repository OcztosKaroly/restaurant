const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const BCRYPT_SALT_ROUNDS = 12;
const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const REFRESH_COOKIE_NAME = process.env.REFRESH_COOKIE_NAME || 'restaurant_rt';
const REFRESH_TOKEN_BYTES = 64;
const REFRESH_PERSISTENT_TTL_MS = Number(process.env.REFRESH_PERSISTENT_TTL_MS || (30 * 24 * 60 * 60 * 1000));
const REFRESH_SESSION_TTL_MS = Number(process.env.REFRESH_SESSION_TTL_MS || (12 * 60 * 60 * 1000));
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

function getRequiredSecret(name) {
  const value = process.env[name];
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value.trim();
}

function createAuthService({ User }) {
  const jwtSecret = getRequiredSecret('JWT_SECRET');
  const refreshTokenPepper = getRequiredSecret('REFRESH_TOKEN_PEPPER');

  async function hashPassword(plainPassword) {
    return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
  }

  async function verifyPassword(plainPassword, passwordHash) {
    if (typeof passwordHash !== 'string' || !BCRYPT_HASH_PATTERN.test(passwordHash)) {
      return false;
    }

    return bcrypt.compare(plainPassword, passwordHash);
  }

  function createAccessToken(user) {
    return jwt.sign(
      {
        sub: String(user._id),
        role: user.role,
        email: user.email,
      },
      jwtSecret,
      { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
    );
  }

  function createRefreshToken() {
    return crypto.randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
  }

  async function hashRefreshToken(token) {
    return bcrypt.hash(`${refreshTokenPepper}:${token}`, BCRYPT_SALT_ROUNDS);
  }

  async function verifyRefreshToken(token, refreshTokenHash) {
    if (typeof refreshTokenHash !== 'string' || !BCRYPT_HASH_PATTERN.test(refreshTokenHash)) {
      return false;
    }

    return bcrypt.compare(`${refreshTokenPepper}:${token}`, refreshTokenHash);
  }

  function getRefreshTtlMs(isPersistent) {
    return isPersistent ? REFRESH_PERSISTENT_TTL_MS : REFRESH_SESSION_TTL_MS;
  }

  function getSecureCookieFlag(req) {
    if (req.secure) {
      return true;
    }

    const forwardedProto = typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto']
      : '';
    return forwardedProto.split(',').map(item => item.trim().toLowerCase()).includes('https');
  }

  function getRefreshCookieOptions(req, isPersistent) {
    const options = {
      httpOnly: true,
      sameSite: 'lax',
      secure: getSecureCookieFlag(req),
      path: '/api/auth',
    };

    if (isPersistent) {
      options.maxAge = getRefreshTtlMs(true);
    }

    return options;
  }

  function clearRefreshCookie(res, req) {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: getSecureCookieFlag(req),
      path: '/api/auth',
    });
  }

  function mapUserToAuthDto(user) {
    return {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };
  }

  async function persistRefreshTokenForUser(userDoc, refreshToken, isPersistent) {
    const expiresAt = new Date(Date.now() + getRefreshTtlMs(isPersistent));
    userDoc.refreshTokenHash = await hashRefreshToken(refreshToken);
    userDoc.refreshTokenExpiresAt = expiresAt;
    userDoc.refreshTokenPersistent = Boolean(isPersistent);
    await userDoc.save();
  }

  async function findUserByRefreshToken(refreshToken, requireNotExpired = true) {
    if (typeof refreshToken !== 'string' || !refreshToken) {
      return null;
    }

    const query = requireNotExpired
      ? { refreshTokenExpiresAt: { $gt: new Date() } }
      : {};

    const candidates = await User.find({
      ...query,
      refreshTokenHash: { $type: 'string', $ne: '' },
    });

    for (const candidate of candidates) {
      const isMatching = await verifyRefreshToken(refreshToken, candidate.refreshTokenHash);
      if (isMatching) {
        return candidate;
      }
    }

    return null;
  }

  async function issueAuthSession({ req, res, userDoc, isPersistent }) {
    const refreshToken = createRefreshToken();
    await persistRefreshTokenForUser(userDoc, refreshToken, isPersistent);

    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      getRefreshCookieOptions(req, isPersistent)
    );

    return {
      token: createAccessToken(userDoc),
      user: mapUserToAuthDto(userDoc),
    };
  }

  function issueAccessSession(userDoc) {
    return {
      token: createAccessToken(userDoc),
      user: mapUserToAuthDto(userDoc),
    };
  }

  return {
    hashPassword,
    verifyPassword,
    issueAuthSession,
    issueAccessSession,
    findUserByRefreshToken,
    clearRefreshCookie,
    mapUserToAuthDto,
  };
}

module.exports = {
  createAuthService,
};
