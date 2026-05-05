function createReservationLimitMiddleware({ Reservation, limit = 3 }) {
  return async function reservationLimitMiddleware(req, res, next) {
    try {
      const rawEmail = typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim().toLowerCase() : '';
      if (!rawEmail) {
        return next();
      }

      // Count only active reservations that have not yet ended
      const now = new Date();
      const count = await Reservation.countDocuments({
        'contact.email': rawEmail,
        status: 'active',
        endAt: { $gt: now },
      });

      if (count >= limit) {
        return res.status(429).json({ error: `Legfeljebb ${limit} aktív foglalás engedélyezett ugyanazzal az emaillel. Próbáld újra később, vagy mondd vissza egy másik foglalásodat.` });
      }

      return next();
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült ellenőrizni a foglalásszámlálót.', details: err.message });
    }
  };
}

module.exports = { createReservationLimitMiddleware };
