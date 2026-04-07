function createAuthController({
  mongoose,
  User,
  Reservation,
  authService,
  cleanText,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
}) {
  async function register(req, res) {
    try {
      const firstName = cleanText(req.body?.firstName, 80);
      const lastName = cleanText(req.body?.lastName, 80);
      const email = cleanText(req.body?.email, 120).toLowerCase();
      const phone = cleanText(req.body?.phone, 25);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (firstName.length < 2) {
        return res.status(400).json({ error: 'A keresztnév legalább 2 karakter legyen.' });
      }

      if (lastName.length < 2) {
        return res.status(400).json({ error: 'A vezetéknév legalább 2 karakter legyen.' });
      }

      if (!EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ error: 'Érvénytelen email cím.' });
      }

      if (!PHONE_PATTERN.test(phone)) {
        return res.status(400).json({ error: 'Érvénytelen telefonszám.' });
      }

      if (!PASSWORD_PATTERN.test(password)) {
        return res.status(400).json({
          error: 'A jelszónak legalább 8 karakteresnek kell lennie, és tartalmaznia kell kisbetűt, nagybetűt, valamint számot.',
        });
      }

      const existingEmail = await User.exists({ email });
      if (existingEmail) {
        return res.status(409).json({ error: 'Ez az email cím már foglalt.' });
      }

      const passwordHash = await authService.hashPassword(password);

      const user = await User.create({
        firstName,
        lastName,
        email,
        phone,
        passwordHash,
        role: 'user',
        allergyFlagIds: [],
        sensitivityFlagIds: [],
        preferences: {
          favoriteRestaurantIds: [],
          favoriteFoodNotes: '',
        },
      });

      return res.status(201).json({
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({ error: 'Ez az email cím már foglalt.' });
      }

      return res.status(500).json({ error: 'A regisztráció nem sikerült.', details: err.message });
    }
  }

  async function login(req, res) {
    try {
      const email = cleanText(req.body?.email, 120).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const rememberMe = Boolean(req.body?.rememberMe);

      if (!EMAIL_PATTERN.test(email) || !password) {
        return res.status(400).json({ error: 'Érvénytelen bejelentkezési adatok.' });
      }

      const user = await User.findOne({ email });
      if (!user) {
        return res.status(401).json({ error: 'Hibás email vagy jelszó.' });
      }

      const isPasswordValid = await authService.verifyPassword(password, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás email vagy jelszó.' });
      }

      const session = await authService.issueAuthSession({
        req,
        res,
        userDoc: user,
        isPersistent: rememberMe,
      });

      if (typeof req.clearLoginRateLimitAttempts === 'function') {
        req.clearLoginRateLimitAttempts();
      }

      return res.json(session);
    } catch (err) {
      return res.status(500).json({ error: 'A bejelentkezés nem sikerült.', details: err.message });
    }
  }

  async function refresh(req, res) {
    try {
      const providedRefreshToken = typeof req.cookies?.[process.env.REFRESH_COOKIE_NAME || 'restaurant_rt'] === 'string'
        ? req.cookies[process.env.REFRESH_COOKIE_NAME || 'restaurant_rt']
        : '';

      if (!providedRefreshToken) {
        return res.status(204).end();
      }

      const user = await authService.findUserByRefreshToken(providedRefreshToken, true);

      if (!user) {
        authService.clearRefreshCookie(res, req);
        return res.status(204).end();
      }

      const session = authService.issueAccessSession(user);

      return res.json(session);
    } catch (err) {
      return res.status(500).json({ error: 'A munkamenet frissítése nem sikerült.', details: err.message });
    }
  }

  async function logout(req, res) {
    try {
      const providedRefreshToken = typeof req.cookies?.[process.env.REFRESH_COOKIE_NAME || 'restaurant_rt'] === 'string'
        ? req.cookies[process.env.REFRESH_COOKIE_NAME || 'restaurant_rt']
        : '';

      if (providedRefreshToken) {
        const user = await authService.findUserByRefreshToken(providedRefreshToken, false);
        if (user) {
          user.refreshTokenHash = null;
          user.refreshTokenExpiresAt = null;
          user.refreshTokenPersistent = false;
          await user.save();
        }
      }

      authService.clearRefreshCookie(res, req);
      return res.json({ loggedOut: true });
    } catch (err) {
      return res.status(500).json({ error: 'A kijelentkezés nem sikerült.', details: err.message });
    }
  }

  async function updateProfile(req, res) {
    try {
      const userId = req.auth?.userId;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ error: 'Érvénytelen felhasználó azonosító.' });
      }

      const firstName = cleanText(req.body?.firstName, 80);
      const lastName = cleanText(req.body?.lastName, 80);
      const phone = cleanText(req.body?.phone, 25);
      const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (firstName.length < 2) {
        return res.status(400).json({ error: 'A keresztnév legalább 2 karakter legyen.' });
      }

      if (lastName.length < 2) {
        return res.status(400).json({ error: 'A vezetéknév legalább 2 karakter legyen.' });
      }

      if (!PHONE_PATTERN.test(phone)) {
        return res.status(400).json({ error: 'Érvénytelen telefonszám.' });
      }

      if (!currentPassword) {
        return res.status(400).json({ error: 'A jelenlegi jelszó megadása kötelező.' });
      }

      if (newPassword && !PASSWORD_PATTERN.test(newPassword)) {
        return res.status(400).json({
          error: 'Az új jelszónak legalább 8 karakteresnek kell lennie, és tartalmaznia kell kisbetűt, nagybetűt, valamint számot.',
        });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'Felhasználó nem található.' });
      }

      const providedEmail = cleanText(req.body?.email, 120).toLowerCase();
      if (providedEmail && providedEmail !== user.email) {
        return res.status(400).json({ error: 'Az email cím módosítása jelenleg nem engedélyezett.' });
      }

      const isPasswordValid = await authService.verifyPassword(currentPassword, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'A megadott jelszó hibás.' });
      }

      if (newPassword && newPassword === currentPassword) {
        return res.status(400).json({ error: 'Az új jelszó nem lehet azonos a jelenlegi jelszóval.' });
      }

      user.firstName = firstName;
      user.lastName = lastName;
      user.phone = phone;

      if (newPassword) {
        user.passwordHash = await authService.hashPassword(newPassword);
      }

      await user.save();

      return res.json({
        user: authService.mapUserToAuthDto(user),
      });
    } catch (err) {
      return res.status(500).json({ error: 'A profil mentése nem sikerült.', details: err.message });
    }
  }

  async function deleteProfile(req, res) {
    try {
      const userId = req.auth?.userId;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ error: 'Érvénytelen felhasználó azonosító.' });
      }

      const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      if (!currentPassword) {
        return res.status(400).json({ error: 'A fiók törléséhez add meg a jelenlegi jelszavad.' });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'Felhasználó nem található.' });
      }

      const isPasswordValid = await authService.verifyPassword(currentPassword, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'A megadott jelszó hibás.' });
      }

      await User.deleteOne({ _id: user._id });
      await Reservation.updateMany(
        { userId: user._id, status: { $nin: ['cancelled', 'completed'] } },
        {
          $set: {
            status: 'cancelled',
            cancelledAt: new Date(),
            cancelReason: 'Felhasználói fiók törlése',
          },
        }
      );

      return res.json({ deleted: true });
    } catch (err) {
      return res.status(500).json({ error: 'A fiók törlése nem sikerült.', details: err.message });
    }
  }

  return {
    register,
    login,
    refresh,
    logout,
    updateProfile,
    deleteProfile,
  };
}

module.exports = {
  createAuthController,
};
