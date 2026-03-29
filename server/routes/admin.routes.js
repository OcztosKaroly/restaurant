const express = require('express');
const { createAuthService } = require('../services/auth.service');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function createAdminRouter({
  mongoose,
  User,
  Restaurant,
  Reservation,
  CapacitySlot,
  buildHourlySlots,
  cleanText,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
}) {
  const router = express.Router();
  const authService = createAuthService({ User });

  function isObjectId(value) {
    return mongoose.Types.ObjectId.isValid(value);
  }

  function mapRestaurantForAdmin(restaurant) {
    return {
      id: String(restaurant._id),
      name: restaurant.name,
      slug: restaurant.slug,
      location: restaurant.location,
      timezone: restaurant.timezone,
      services: Array.isArray(restaurant.services) ? restaurant.services : [],
      openingHoursWeekly: Array.isArray(restaurant.openingHoursWeekly) ? restaurant.openingHoursWeekly : [],
      defaultCapacityPerSlot: Number(restaurant.defaultCapacityPerSlot || 0),
      bookingPolicy: restaurant.bookingPolicy || {
        slotMinutes: 60,
        guestPrepaymentRequired: false,
        registeredPrepaymentRequired: false,
      },
      isActive: restaurant.isActive !== false,
      updatedAt: restaurant.updatedAt,
    };
  }

  async function findManagedRestaurantByAdminUserId(userId) {
    return Restaurant.findOne({ adminUserIds: userId });
  }

  function maskEmail(value) {
    if (typeof value !== 'string' || !value.includes('@')) {
      return '';
    }

    const [name, domain] = value.split('@');
    if (!name || !domain) {
      return '';
    }

    if (name.length < 3) {
      return `${name[0] || '*'}***@${domain}`;
    }

    return `${name.slice(0, 2)}***@${domain}`;
  }

  function maskPhone(value) {
    if (typeof value !== 'string') {
      return '';
    }

    const digits = value.replace(/\D/g, '');
    if (digits.length < 4) {
      return '***';
    }

    return `***${digits.slice(-3)}`;
  }

  function mapReservationForAdminList(reservation) {
    const contact = reservation.contact || {};
    const firstName = typeof contact.firstName === 'string' ? contact.firstName : '';
    const lastName = typeof contact.lastName === 'string' ? contact.lastName : '';

    return {
      id: String(reservation._id),
      partySize: reservation.partySize,
      startAt: reservation.startAt,
      endAt: reservation.endAt,
      status: reservation.status,
      cancelReason: typeof reservation.cancelReason === 'string' ? reservation.cancelReason : '',
      createdAt: reservation.createdAt,
      contactPreview: {
        displayName: `${lastName} ${firstName ? `${firstName.charAt(0)}.` : ''}`.trim(),
        emailMasked: maskEmail(contact.email),
        phoneMasked: maskPhone(contact.phone),
      },
    };
  }

  function mapReservationAdminDetails(reservation) {
    const contact = reservation.contact || null;

    return {
      id: String(reservation._id),
      restaurantId: String(reservation.restaurantId),
      userId: reservation.userId ? String(reservation.userId) : null,
      partySize: reservation.partySize,
      startAt: reservation.startAt,
      endAt: reservation.endAt,
      status: reservation.status,
      paymentStatus: reservation.paymentStatus,
      reservationFee: Number(reservation.reservationFee || 0),
      preferences: reservation.preferences || null,
      contact,
      cancelledAt: reservation.cancelledAt || null,
      cancelReason: typeof reservation.cancelReason === 'string' ? reservation.cancelReason : '',
      createdAt: reservation.createdAt,
      updatedAt: reservation.updatedAt,
    };
  }

  function normalizeServices(rawServices) {
    if (!Array.isArray(rawServices)) {
      return null;
    }

    const cleaned = rawServices
      .map(item => cleanText(item, 40).toLowerCase())
      .filter(Boolean);

    return Array.from(new Set(cleaned));
  }

  function normalizeOpeningHoursWeekly(rawValue) {
    if (!Array.isArray(rawValue)) {
      return null;
    }

    const normalized = [];
    for (const item of rawValue) {
      if (!item || typeof item !== 'object') {
        return null;
      }

      const day = Number(item.day);
      const open = cleanText(item.open, 5);
      const close = cleanText(item.close, 5);

      if (!Number.isInteger(day) || day < 0 || day > 6) {
        return null;
      }

      if (!CLOCK_PATTERN.test(open) || !CLOCK_PATTERN.test(close)) {
        return null;
      }

      normalized.push({ day, open, close });
    }

    return normalized;
  }

  function normalizeBookingPolicy(rawPolicy) {
    if (!rawPolicy || typeof rawPolicy !== 'object') {
      return null;
    }

    const slotMinutes = Number(rawPolicy.slotMinutes);
    if (!Number.isInteger(slotMinutes) || slotMinutes < 15 || slotMinutes > 240) {
      return null;
    }

    return {
      slotMinutes,
      guestPrepaymentRequired: Boolean(rawPolicy.guestPrepaymentRequired),
      registeredPrepaymentRequired: Boolean(rawPolicy.registeredPrepaymentRequired),
    };
  }

  async function requireManagedRestaurant(req, res, next) {
    try {
      const managedRestaurant = await findManagedRestaurantByAdminUserId(req.auth.userId);
      if (!managedRestaurant) {
        return res.status(403).json({ error: 'Nincs hozzárendelt étterem a fiókhoz.' });
      }

      req.managedRestaurant = managedRestaurant;
      return next();
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült azonosítani a kezelt éttermet.', details: err.message });
    }
  }

  router.get('/admin/my-restaurant', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    return res.json({ item: mapRestaurantForAdmin(req.managedRestaurant) });
  });

  router.put('/admin/my-restaurant', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const restaurant = req.managedRestaurant;
      const body = req.body && typeof req.body === 'object' ? req.body : {};

      if (body.name !== undefined) {
        const nextName = cleanText(body.name, 120);
        if (nextName.length < 2) {
          return res.status(400).json({ error: 'Az étterem neve legalább 2 karakter legyen.' });
        }
        restaurant.name = nextName;
      }

      if (body.location !== undefined) {
        if (!body.location || typeof body.location !== 'object') {
          return res.status(400).json({ error: 'A location mező formátuma hibás.' });
        }

        const city = cleanText(body.location.city, 80);
        const address = cleanText(body.location.address, 140);
        if (!city || !address) {
          return res.status(400).json({ error: 'A város és cím megadása kötelező.' });
        }

        restaurant.location = { city, address };
      }

      if (body.timezone !== undefined) {
        const timezone = cleanText(body.timezone, 60);
        if (!timezone) {
          return res.status(400).json({ error: 'A timezone mező nem lehet üres.' });
        }
        restaurant.timezone = timezone;
      }

      if (body.services !== undefined) {
        const normalizedServices = normalizeServices(body.services);
        if (!normalizedServices) {
          return res.status(400).json({ error: 'A services mező formátuma hibás.' });
        }
        restaurant.services = normalizedServices;
      }

      if (body.openingHoursWeekly !== undefined) {
        const normalizedOpeningHours = normalizeOpeningHoursWeekly(body.openingHoursWeekly);
        if (!normalizedOpeningHours) {
          return res.status(400).json({ error: 'A nyitvatartás formátuma hibás.' });
        }
        restaurant.openingHoursWeekly = normalizedOpeningHours;
      }

      if (body.defaultCapacityPerSlot !== undefined) {
        const nextCapacity = Number(body.defaultCapacityPerSlot);
        if (!Number.isInteger(nextCapacity) || nextCapacity < 0 || nextCapacity > 1000) {
          return res.status(400).json({ error: 'A defaultCapacityPerSlot mező 0 és 1000 közötti egész szám legyen.' });
        }
        restaurant.defaultCapacityPerSlot = nextCapacity;
      }

      if (body.bookingPolicy !== undefined) {
        const normalizedPolicy = normalizeBookingPolicy(body.bookingPolicy);
        if (!normalizedPolicy) {
          return res.status(400).json({ error: 'A bookingPolicy mező formátuma hibás.' });
        }
        restaurant.bookingPolicy = normalizedPolicy;
      }

      if (body.isActive !== undefined) {
        restaurant.isActive = Boolean(body.isActive);
      }

      await restaurant.save();
      return res.json({ item: mapRestaurantForAdmin(restaurant) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült menteni az étterem adatait.', details: err.message });
    }
  });

  router.get('/admin/my-reservations', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const status = cleanText(req.query.status, 40).toLowerCase();
      const fromDate = req.query.from ? new Date(req.query.from) : null;
      const toDate = req.query.to ? new Date(req.query.to) : null;

      const query = {
        restaurantId: req.managedRestaurant._id,
      };

      if (status) {
        query.status = status;
      }

      if (fromDate instanceof Date && !Number.isNaN(fromDate.getTime())) {
        query.startAt = { ...(query.startAt || {}), $gte: fromDate };
      }

      if (toDate instanceof Date && !Number.isNaN(toDate.getTime())) {
        query.startAt = { ...(query.startAt || {}), $lte: toDate };
      }

      const items = await Reservation.find(query)
        .sort({ startAt: 1, createdAt: 1 })
        .lean();

      return res.json({ items: items.map(mapReservationForAdminList) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a foglalásokat.', details: err.message });
    }
  });

  router.get('/admin/my-reservations/:reservationId', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const { reservationId } = req.params;
      if (!isObjectId(reservationId)) {
        return res.status(400).json({ error: 'Érvénytelen foglalás azonosító.' });
      }

      const reservation = await Reservation.findOne({
        _id: reservationId,
        restaurantId: req.managedRestaurant._id,
      }).lean();

      if (!reservation) {
        return res.status(404).json({ error: 'A foglalás nem található.' });
      }

      return res.json({ item: mapReservationAdminDetails(reservation) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a foglalás részleteit.', details: err.message });
    }
  });

  router.post('/admin/my-reservations/:reservationId/cancel', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const { reservationId } = req.params;
      const reason = cleanText(req.body?.reason, 400);

      if (!isObjectId(reservationId)) {
        return res.status(400).json({ error: 'Érvénytelen foglalás azonosító.' });
      }

      if (reason.length < 5) {
        return res.status(400).json({ error: 'A lemondás indoklása kötelező (legalább 5 karakter).' });
      }

      const reservation = await Reservation.findOne({
        _id: reservationId,
        restaurantId: req.managedRestaurant._id,
      });

      if (!reservation) {
        return res.status(404).json({ error: 'A foglalás nem található.' });
      }

      if (reservation.status !== 'active') {
        return res.status(400).json({ error: 'Csak aktív foglalás törölhető.' });
      }

      const slotStarts = buildHourlySlots(new Date(reservation.startAt), new Date(reservation.endAt));
      for (const slotStart of slotStarts) {
        await CapacitySlot.updateOne(
          {
            restaurantId: reservation.restaurantId,
            slotStart,
            reservedGuests: { $gte: reservation.partySize },
          },
          {
            $inc: { reservedGuests: -reservation.partySize },
          }
        );
      }

      reservation.status = 'no_show';
      reservation.cancelledAt = new Date();
      reservation.cancelReason = reason;
      await reservation.save();

      return res.json({
        id: String(reservation._id),
        status: reservation.status,
        cancelledAt: reservation.cancelledAt,
        cancelReason: reservation.cancelReason,
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült törölni a foglalást.', details: err.message });
    }
  });

  router.get('/superadmin/admins', requireAuth, requireRole('superadmin'), async (req, res) => {
    try {
      const admins = await User.find({ role: 'admin' })
        .select('_id firstName lastName email phone role createdAt')
        .lean();

      const adminIds = admins.map(admin => admin._id);
      const restaurants = await Restaurant.find({ adminUserIds: { $in: adminIds } })
        .select('_id name adminUserIds')
        .lean();

      const restaurantByAdminId = {};
      for (const restaurant of restaurants) {
        for (const adminId of restaurant.adminUserIds || []) {
          restaurantByAdminId[String(adminId)] = {
            id: String(restaurant._id),
            name: restaurant.name,
          };
        }
      }

      const items = admins.map(admin => ({
        id: String(admin._id),
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
        managedRestaurant: restaurantByAdminId[String(admin._id)] || null,
        createdAt: admin.createdAt,
      }));

      return res.json({ items });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni az admin listát.', details: err.message });
    }
  });

  router.post('/superadmin/admins', requireAuth, requireRole('superadmin'), async (req, res) => {
    try {
      const firstName = cleanText(req.body?.firstName, 80);
      const lastName = cleanText(req.body?.lastName, 80);
      const email = cleanText(req.body?.email, 120).toLowerCase();
      const phone = cleanText(req.body?.phone, 25);
      const tempPassword = typeof req.body?.tempPassword === 'string' ? req.body.tempPassword : '';
      const restaurantId = cleanText(req.body?.restaurantId, 64);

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

      if (!PASSWORD_PATTERN.test(tempPassword)) {
        return res.status(400).json({
          error: 'Az ideiglenes jelszónak legalább 8 karakteresnek kell lennie, és tartalmaznia kell kisbetűt, nagybetűt, valamint számot.',
        });
      }

      let selectedRestaurant = null;
      if (restaurantId) {
        if (!isObjectId(restaurantId)) {
          return res.status(400).json({ error: 'Érvénytelen étterem azonosító.' });
        }

        selectedRestaurant = await Restaurant.findById(restaurantId);
        if (!selectedRestaurant) {
          return res.status(404).json({ error: 'Az étterem nem található.' });
        }
      }

      const existing = await User.findOne({ email }).lean();
      if (existing) {
        return res.status(409).json({ error: 'Ez az email cím már foglalt.' });
      }

      const passwordHash = await authService.hashPassword(tempPassword);
      const createdAdmin = await User.create({
        firstName,
        lastName,
        email,
        phone,
        passwordHash,
        role: 'admin',
      });

      let assignedRestaurant = null;
      if (selectedRestaurant) {

        await Restaurant.updateMany(
          { adminUserIds: createdAdmin._id },
          { $pull: { adminUserIds: createdAdmin._id } }
        );
        await Restaurant.updateOne(
          { _id: selectedRestaurant._id },
          { $addToSet: { adminUserIds: createdAdmin._id } }
        );

        assignedRestaurant = {
          id: String(selectedRestaurant._id),
          name: selectedRestaurant.name,
        };
      }

      return res.status(201).json({
        admin: {
          id: String(createdAdmin._id),
          firstName: createdAdmin.firstName,
          lastName: createdAdmin.lastName,
          email: createdAdmin.email,
          phone: createdAdmin.phone,
          role: createdAdmin.role,
        },
        assignedRestaurant,
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült létrehozni az admin felhasználót.', details: err.message });
    }
  });

  router.post('/superadmin/admins/:adminId/assign-restaurant', requireAuth, requireRole('superadmin'), async (req, res) => {
    try {
      const adminId = cleanText(req.params.adminId, 64);
      const restaurantId = cleanText(req.body?.restaurantId, 64);

      if (!isObjectId(adminId) || !isObjectId(restaurantId)) {
        return res.status(400).json({ error: 'Érvénytelen admin vagy étterem azonosító.' });
      }

      const [adminUser, restaurant] = await Promise.all([
        User.findById(adminId),
        Restaurant.findById(restaurantId),
      ]);

      if (!adminUser || adminUser.role !== 'admin') {
        return res.status(404).json({ error: 'Admin felhasználó nem található.' });
      }

      if (!restaurant) {
        return res.status(404).json({ error: 'Étterem nem található.' });
      }

      await Restaurant.updateMany(
        { adminUserIds: adminUser._id },
        { $pull: { adminUserIds: adminUser._id } }
      );

      await Restaurant.updateOne(
        { _id: restaurant._id },
        { $addToSet: { adminUserIds: adminUser._id } }
      );

      return res.json({
        admin: {
          id: String(adminUser._id),
          email: adminUser.email,
          role: adminUser.role,
        },
        managedRestaurant: {
          id: String(restaurant._id),
          name: restaurant.name,
        },
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült hozzárendelni az admint az étteremhez.', details: err.message });
    }
  });

  return router;
}

module.exports = {
  createAdminRouter,
};
