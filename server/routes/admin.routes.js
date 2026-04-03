const express = require('express');
const { createAuthService } = require('../services/auth.service');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function createAdminRouter({
  mongoose,
  User,
  Restaurant,
  RestaurantMenu,
  Dish,
  Ingredient,
  DietaryFlag,
  Reservation,
  RestaurantClosure,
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

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

  function mapCapacitySlotForAdmin(slot, defaultCapacityPerSlot) {
    const maxGuests = Number(defaultCapacityPerSlot || 0);
    const reservedGuests = Number(slot.reservedGuests || 0);

    return {
      id: String(slot._id),
      slotStart: slot.slotStart,
      slotEnd: slot.slotEnd,
      maxGuests,
      reservedGuests,
      availableGuests: Math.max(maxGuests - reservedGuests, 0),
      isOpen: slot.isOpen !== false,
    };
  }

  function mapClosureForAdmin(closure) {
    return {
      id: String(closure._id),
      restaurantId: String(closure.restaurantId),
      startAt: closure.startAt,
      endAt: closure.endAt,
      reason: closure.reason || '',
      cancelExistingReservations: Boolean(closure.cancelExistingReservations),
      cancelledReservationCount: Number(closure.cancelledReservationCount || 0),
      createdAt: closure.createdAt,
      updatedAt: closure.updatedAt,
      reopenedAt: closure.reopenedAt || null,
    };
  }

  function parseDate(value) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    return parsed;
  }

  function isFullHour(date) {
    return date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0 && date.getUTCMilliseconds() === 0;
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

  function mapDishForAdmin({ dish, ingredientById, usageRestaurantIdSet, managedRestaurantId }) {
    const ingredientIds = Array.isArray(dish.ingredientIds)
      ? dish.ingredientIds.map(id => String(id))
      : [];
    const usageCount = usageRestaurantIdSet instanceof Set ? usageRestaurantIdSet.size : 0;

    return {
      id: String(dish._id),
      name: dish.name,
      description: typeof dish.description === 'string' ? dish.description : '',
      price: Number(dish.price || 0),
      prepTimeMinutes: Number(dish.prepTimeMinutes || 15),
      category: typeof dish.category === 'string' ? dish.category : 'foetel',
      ingredientIds,
      ingredients: ingredientIds
        .map(ingredientId => ingredientById[ingredientId])
        .filter(Boolean),
      usageCount,
      usedByManagedRestaurant: Boolean(managedRestaurantId)
        && usageRestaurantIdSet instanceof Set
        && usageRestaurantIdSet.has(String(managedRestaurantId)),
    };
  }

  async function buildIngredientMetadata() {
    const [ingredients, flags] = await Promise.all([
      Ingredient.find({}).select('_id name flagIds').lean(),
      DietaryFlag.find({}).select('_id key label type').lean(),
    ]);

    const flagById = flags.reduce((acc, flag) => {
      acc[String(flag._id)] = {
        id: String(flag._id),
        key: flag.key,
        label: flag.label,
        type: flag.type,
      };
      return acc;
    }, {});

    const ingredientById = {};
    const ingredientOptions = ingredients
      .map(ingredient => {
        const item = {
          id: String(ingredient._id),
          name: ingredient.name,
          flags: Array.isArray(ingredient.flagIds)
            ? ingredient.flagIds
              .map(flagId => flagById[String(flagId)])
              .filter(Boolean)
            : [],
        };

        ingredientById[item.id] = item;
        return item;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'hu'));

    return {
      ingredientById,
      ingredientOptions,
    };
  }

  async function resolveIngredientObjectIds(rawIngredientIds) {
    if (!Array.isArray(rawIngredientIds)) {
      return null;
    }

    const cleanedIds = [];
    for (const rawId of rawIngredientIds) {
      const nextId = cleanText(rawId, 64);
      if (!isObjectId(nextId)) {
        return null;
      }
      cleanedIds.push(nextId);
    }

    const uniqueIds = Array.from(new Set(cleanedIds));
    if (uniqueIds.length === 0) {
      return [];
    }

    const existingIngredients = await Ingredient.find({
      _id: { $in: uniqueIds },
    }).select('_id').lean();

    if (existingIngredients.length !== uniqueIds.length) {
      return null;
    }

    return uniqueIds.map(id => new mongoose.Types.ObjectId(id));
  }

  async function verifyAdminPassword(userId, rawPassword) {
    const password = typeof rawPassword === 'string' ? rawPassword : '';
    if (!password) {
      return false;
    }

    const currentUser = await User.findById(userId).select('passwordHash').lean();
    if (!currentUser) {
      return false;
    }

    return authService.verifyPassword(password, currentUser.passwordHash);
  }

  async function buildDishUsageByRestaurantMap() {
    const menus = await RestaurantMenu.find({}).select('restaurantId items').lean();
    const usageByDishId = new Map();

    for (const menu of menus) {
      const restaurantId = String(menu.restaurantId);
      for (const dishId of menu.items || []) {
        const key = String(dishId);
        if (!usageByDishId.has(key)) {
          usageByDishId.set(key, new Set());
        }
        usageByDishId.get(key).add(restaurantId);
      }
    }

    return usageByDishId;
  }

  async function findPrimaryManagedMenu(restaurantId) {
    return RestaurantMenu.findOne({ restaurantId }).sort({ createdAt: 1, _id: 1 });
  }

  async function ensureSingleManagedMenu(restaurant) {
    const existingMenu = await findPrimaryManagedMenu(restaurant._id);
    if (existingMenu) {
      return existingMenu;
    }

    return RestaurantMenu.create({
      restaurantId: restaurant._id,
      items: [],
    });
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

        const duplicateByName = await Restaurant.findOne({
          _id: { $ne: restaurant._id },
          name: { $regex: `^${escapeRegExp(nextName)}$`, $options: 'i' },
        }).select('_id').lean();

        if (duplicateByName) {
          return res.status(409).json({ error: 'Már létezik ilyen nevű étterem.' });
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

  router.get('/admin/my-capacity-slots', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const from = parseDate(req.query.from);
      const to = parseDate(req.query.to);

      if (!from || !to || to <= from) {
        return res.status(400).json({ error: 'Érvénytelen from/to időtartomány.' });
      }

      const slots = await CapacitySlot.find({
        restaurantId: req.managedRestaurant._id,
        slotStart: { $gte: from, $lt: to },
      })
        .sort({ slotStart: 1 })
        .lean();

      const defaultCapacityPerSlot = Number(req.managedRestaurant.defaultCapacityPerSlot || 0);

      return res.json({
        items: slots.map(slot => mapCapacitySlotForAdmin(slot, defaultCapacityPerSlot)),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a kapacitás idősávokat.', details: err.message });
    }
  });

  router.post('/admin/my-capacity-slots/bulk', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const start = parseDate(req.body?.startAt);
      const end = parseDate(req.body?.endAt);
      const requestedDefaultCapacityPerSlot = req.body?.defaultCapacityPerSlot;
      const isOpen = req.body?.isOpen === undefined ? true : Boolean(req.body?.isOpen);

      if (!start || !end || end <= start) {
        return res.status(400).json({ error: 'Érvénytelen startAt/endAt időtartomány.' });
      }

      if (!isFullHour(start) || !isFullHour(end)) {
        return res.status(400).json({ error: 'Csak egész órás határok adhatók meg.' });
      }

      let defaultCapacityPerSlot = Number(req.managedRestaurant.defaultCapacityPerSlot || 0);
      if (requestedDefaultCapacityPerSlot !== undefined) {
        const nextCapacity = Number(requestedDefaultCapacityPerSlot);
        if (!Number.isInteger(nextCapacity) || nextCapacity < 0 || nextCapacity > 1000) {
          return res.status(400).json({ error: 'A defaultCapacityPerSlot mező 0 és 1000 közötti egész szám legyen.' });
        }

        req.managedRestaurant.defaultCapacityPerSlot = nextCapacity;
        await req.managedRestaurant.save();
        defaultCapacityPerSlot = nextCapacity;
      }

      const slotStarts = buildHourlySlots(start, end);
      if (slotStarts.length === 0) {
        return res.status(400).json({ error: 'A megadott intervallumban nincs kezelhető idősáv.' });
      }

      const operations = slotStarts.map(slotStart => {
        const slotEnd = new Date(slotStart.getTime());
        slotEnd.setUTCHours(slotEnd.getUTCHours() + 1);

        return {
          updateOne: {
            filter: {
              restaurantId: req.managedRestaurant._id,
              slotStart,
            },
            update: {
              $set: {
                slotEnd,
                maxGuests: defaultCapacityPerSlot,
                isOpen,
              },
              $setOnInsert: {
                reservedGuests: 0,
              },
            },
            upsert: true,
          },
        };
      });

      await CapacitySlot.bulkWrite(operations, { ordered: true });
      return res.json({
        message: 'A kapacitás idősávok sikeresen frissültek.',
        slotCount: slotStarts.length,
        defaultCapacityPerSlot,
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült frissíteni a kapacitás idősávokat.', details: err.message });
    }
  });

  router.get('/admin/my-closures', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const closures = await RestaurantClosure.find({
        restaurantId: req.managedRestaurant._id,
      })
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

      return res.json({ items: closures.map(mapClosureForAdmin) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a zárási időszakokat.', details: err.message });
    }
  });

  router.post('/admin/my-closures', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const start = parseDate(req.body?.startAt);
      const end = parseDate(req.body?.endAt);
      const reason = cleanText(req.body?.reason, 400);
      const cancelExistingReservations = Boolean(req.body?.cancelExistingReservations);

      if (!start || !end || end <= start) {
        return res.status(400).json({ error: 'Érvénytelen startAt/endAt időtartomány.' });
      }

      if (!isFullHour(start) || !isFullHour(end)) {
        return res.status(400).json({ error: 'Csak egész órás határok adhatók meg.' });
      }

      if (reason.length < 5) {
        return res.status(400).json({ error: 'A zárási indoklás kötelező (legalább 5 karakter).' });
      }

      const slotStarts = buildHourlySlots(start, end);
      if (slotStarts.length === 0) {
        return res.status(400).json({ error: 'A megadott intervallumban nincs kezelhető idősáv.' });
      }

      const operations = slotStarts.map(slotStart => {
        const slotEnd = new Date(slotStart.getTime());
        slotEnd.setUTCHours(slotEnd.getUTCHours() + 1);

        return {
          updateOne: {
            filter: {
              restaurantId: req.managedRestaurant._id,
              slotStart,
            },
            update: {
              $set: {
                slotEnd,
                isOpen: false,
              },
              $setOnInsert: {
                maxGuests: Number(req.managedRestaurant.defaultCapacityPerSlot || 0),
                reservedGuests: 0,
              },
            },
            upsert: true,
          },
        };
      });

      await CapacitySlot.bulkWrite(operations, { ordered: true });

      let cancelledReservationCount = 0;
      if (cancelExistingReservations) {
        const overlappingReservations = await Reservation.find({
          restaurantId: req.managedRestaurant._id,
          status: 'active',
          startAt: { $lt: end },
          endAt: { $gt: start },
        });

        for (const reservation of overlappingReservations) {
          const reservationSlotStarts = buildHourlySlots(new Date(reservation.startAt), new Date(reservation.endAt));
          for (const slotStart of reservationSlotStarts) {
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

          reservation.status = 'cancelled';
          reservation.cancelledAt = new Date();
          reservation.cancelReason = `Étterem zárás: ${reason}`.slice(0, 400);
          await reservation.save();
          cancelledReservationCount += 1;
        }
      }

      const createdClosure = await RestaurantClosure.create({
        restaurantId: req.managedRestaurant._id,
        startAt: start,
        endAt: end,
        reason,
        cancelExistingReservations,
        cancelledReservationCount,
        createdByUserId: req.auth.userId,
        createdByRole: 'admin',
      });

      return res.status(201).json({
        item: mapClosureForAdmin(createdClosure.toObject()),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült létrehozni a zárási időszakot.', details: err.message });
    }
  });

  router.post('/admin/my-closures/:closureId/reopen', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const closureId = cleanText(req.params.closureId, 64);
      if (!isObjectId(closureId)) {
        return res.status(400).json({ error: 'Érvénytelen zárás azonosító.' });
      }

      const closure = await RestaurantClosure.findOne({
        _id: closureId,
        restaurantId: req.managedRestaurant._id,
      });

      if (!closure) {
        return res.status(404).json({ error: 'A zárási időszak nem található.' });
      }

      if (closure.reopenedAt) {
        return res.status(400).json({ error: 'A zárási időszak már visszanyitásra került.' });
      }

      const slotStarts = buildHourlySlots(new Date(closure.startAt), new Date(closure.endAt));
      const operations = slotStarts.map(slotStart => {
        const slotEnd = new Date(slotStart.getTime());
        slotEnd.setUTCHours(slotEnd.getUTCHours() + 1);

        return {
          updateOne: {
            filter: {
              restaurantId: req.managedRestaurant._id,
              slotStart,
            },
            update: {
              $set: {
                slotEnd,
                isOpen: true,
              },
              $setOnInsert: {
                maxGuests: Number(req.managedRestaurant.defaultCapacityPerSlot || 0),
                reservedGuests: 0,
              },
            },
            upsert: true,
          },
        };
      });

      await CapacitySlot.bulkWrite(operations, { ordered: true });
      closure.reopenedAt = new Date();
      closure.reopenedByUserId = req.auth.userId;
      await closure.save();

      return res.json({ item: mapClosureForAdmin(closure.toObject()) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült visszanyitni a zárási időszakot.', details: err.message });
    }
  });

  router.get('/admin/ingredient-options', requireAuth, requireRole('admin'), async (req, res) => {
    try {
      const { ingredientOptions } = await buildIngredientMetadata();
      return res.json({ items: ingredientOptions });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni az alapanyag listát.', details: err.message });
    }
  });

  router.get('/admin/my-dishes', requireAuth, requireRole('admin'), async (req, res) => {
    try {
      const managedRestaurant = await findManagedRestaurantByAdminUserId(req.auth.userId);
      const [managedMenu, ingredientMetadata, dishes, usageByDishId] = await Promise.all([
        managedRestaurant ? ensureSingleManagedMenu(managedRestaurant) : Promise.resolve(null),
        buildIngredientMetadata(),
        Dish.find({}).sort({ name: 1 }).lean(),
        buildDishUsageByRestaurantMap(),
      ]);

      const managedDishIdSet = new Set((managedMenu?.items || []).map(item => String(item)));
      const items = dishes
        .map(dish => {
          const dishId = String(dish._id);
          const usageRestaurantIdSet = usageByDishId.get(dishId) || new Set();
          if (managedRestaurant && managedDishIdSet.has(dishId)) {
            usageRestaurantIdSet.add(String(managedRestaurant._id));
          }

          return mapDishForAdmin({
            dish,
            ingredientById: ingredientMetadata.ingredientById,
            usageRestaurantIdSet,
            managedRestaurantId: managedRestaurant ? managedRestaurant._id : null,
          });
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'hu'));

      return res.json({
        items,
        hasManagedRestaurant: Boolean(managedRestaurant),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni az ételeket.', details: err.message });
    }
  });

  router.post('/admin/my-dishes', requireAuth, requireRole('admin'), async (req, res) => {
    try {
      const managedRestaurant = await findManagedRestaurantByAdminUserId(req.auth.userId);
      const managedMenu = managedRestaurant
        ? await ensureSingleManagedMenu(managedRestaurant)
        : null;
      const name = cleanText(req.body?.name, 120);
      const description = cleanText(req.body?.description, 500);
      const category = cleanText(req.body?.category, 40).toLowerCase();
      const price = Number(req.body?.price);
      const prepTimeMinutes = req.body?.prepTimeMinutes === undefined
        ? 15
        : Number(req.body?.prepTimeMinutes);
      const rawIngredientIds = req.body?.ingredientIds;
      const ingredientObjectIds = await resolveIngredientObjectIds(rawIngredientIds);
      const nameKey = name.toLowerCase();

      if (name.length < 2) {
        return res.status(400).json({ error: 'Az étel neve legalább 2 karakter legyen.' });
      }

      if (!Number.isFinite(price) || price < 0 || price > 1000000) {
        return res.status(400).json({ error: 'Az ár 0 és 1000000 közötti szám legyen.' });
      }

      if (!Number.isInteger(prepTimeMinutes) || prepTimeMinutes < 1 || prepTimeMinutes > 720) {
        return res.status(400).json({ error: 'Az elkészítési idő 1 és 720 perc közötti egész szám legyen.' });
      }

      if (!category) {
        return res.status(400).json({ error: 'A kategória megadása kötelező.' });
      }

      if (!ingredientObjectIds) {
        return res.status(400).json({ error: 'Hibás vagy nem létező alapanyag azonosító került beküldésre.' });
      }

      if (ingredientObjectIds.length === 0) {
        return res.status(400).json({ error: 'Legalább egy alapanyagot ki kell választani.' });
      }

      const existingByName = await Dish.findOne({ nameKey }).select('_id').lean();
      if (existingByName) {
        return res.status(409).json({ error: 'Már létezik ilyen nevű étel. Töltsd be és add hozzá a saját éttermedhez.' });
      }

      const createdDish = await Dish.create({
        name,
        nameKey,
        description,
        price,
        prepTimeMinutes,
        category,
        ingredientIds: ingredientObjectIds,
      });

      if (managedMenu) {
        await RestaurantMenu.updateOne(
          { _id: managedMenu._id },
          { $addToSet: { items: createdDish._id } }
        );
      }

      const { ingredientById } = await buildIngredientMetadata();
      const usageRestaurantIdSet = managedRestaurant
        ? new Set([String(managedRestaurant._id)])
        : new Set();

      return res.status(201).json({
        item: mapDishForAdmin({
          dish: createdDish.toObject(),
          ingredientById,
          usageRestaurantIdSet,
          managedRestaurantId: managedRestaurant ? managedRestaurant._id : null,
        }),
        hasManagedRestaurant: Boolean(managedRestaurant),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült létrehozni az ételt.', details: err.message });
    }
  });

  router.post('/admin/my-dishes/:dishId/attach', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const dishId = cleanText(req.params.dishId, 64);
      if (!isObjectId(dishId)) {
        return res.status(400).json({ error: 'Érvénytelen étel azonosító.' });
      }

      const [managedMenu, dish] = await Promise.all([
        ensureSingleManagedMenu(req.managedRestaurant),
        Dish.findById(dishId).lean(),
      ]);

      if (!dish) {
        return res.status(404).json({ error: 'Az étel nem található.' });
      }

      await RestaurantMenu.updateOne(
        { _id: managedMenu._id },
        { $addToSet: { items: new mongoose.Types.ObjectId(dishId) } }
      );

      const [ingredientMetadata, usageByDishId] = await Promise.all([
        buildIngredientMetadata(),
        buildDishUsageByRestaurantMap(),
      ]);

      const usageRestaurantIdSet = usageByDishId.get(String(dish._id)) || new Set();
      usageRestaurantIdSet.add(String(req.managedRestaurant._id));

      return res.json({
        item: mapDishForAdmin({
          dish,
          ingredientById: ingredientMetadata.ingredientById,
          usageRestaurantIdSet,
          managedRestaurantId: req.managedRestaurant._id,
        }),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült az ételt az étteremhez adni.', details: err.message });
    }
  });

  router.put('/admin/my-dishes/:dishId', requireAuth, requireRole('admin'), async (req, res) => {
    try {
      const dishId = cleanText(req.params.dishId, 64);
      if (!isObjectId(dishId)) {
        return res.status(400).json({ error: 'Érvénytelen étel azonosító.' });
      }

      const [managedRestaurant, dish, isPasswordValid] = await Promise.all([
        findManagedRestaurantByAdminUserId(req.auth.userId),
        Dish.findById(dishId),
        verifyAdminPassword(req.auth.userId, req.body?.adminPassword),
      ]);

      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      if (!dish) {
        return res.status(404).json({ error: 'Az étel nem található.' });
      }

      if (req.body?.name !== undefined) {
        const nextName = cleanText(req.body?.name, 120);
        if (nextName.length < 2) {
          return res.status(400).json({ error: 'Az étel neve legalább 2 karakter legyen.' });
        }

        const nextNameKey = nextName.toLowerCase();
        const duplicate = await Dish.findOne({ nameKey: nextNameKey, _id: { $ne: dish._id } }).select('_id').lean();
        if (duplicate) {
          return res.status(409).json({ error: 'Már létezik ilyen nevű étel.' });
        }

        dish.name = nextName;
        dish.nameKey = nextNameKey;
      }

      if (req.body?.description !== undefined) {
        dish.description = cleanText(req.body?.description, 500);
      }

      if (req.body?.category !== undefined) {
        const nextCategory = cleanText(req.body?.category, 40).toLowerCase();
        if (!nextCategory) {
          return res.status(400).json({ error: 'A kategória megadása kötelező.' });
        }
        dish.category = nextCategory;
      }

      if (req.body?.price !== undefined) {
        const nextPrice = Number(req.body?.price);
        if (!Number.isFinite(nextPrice) || nextPrice < 0 || nextPrice > 1000000) {
          return res.status(400).json({ error: 'Az ár 0 és 1000000 közötti szám legyen.' });
        }
        dish.price = nextPrice;
      }

      if (req.body?.prepTimeMinutes !== undefined) {
        const nextPrepTime = Number(req.body?.prepTimeMinutes);
        if (!Number.isInteger(nextPrepTime) || nextPrepTime < 1 || nextPrepTime > 720) {
          return res.status(400).json({ error: 'Az elkészítési idő 1 és 720 perc közötti egész szám legyen.' });
        }
        dish.prepTimeMinutes = nextPrepTime;
      }

      if (req.body?.ingredientIds !== undefined) {
        const ingredientObjectIds = await resolveIngredientObjectIds(req.body?.ingredientIds);
        if (!ingredientObjectIds) {
          return res.status(400).json({ error: 'Hibás vagy nem létező alapanyag azonosító került beküldésre.' });
        }

        if (ingredientObjectIds.length === 0) {
          return res.status(400).json({ error: 'Legalább egy alapanyagot ki kell választani.' });
        }

        dish.ingredientIds = ingredientObjectIds;
      }

      await dish.save();

      const [ingredientMetadata, usageByDishId] = await Promise.all([
        buildIngredientMetadata(),
        buildDishUsageByRestaurantMap(),
      ]);
      const usageRestaurantIdSet = usageByDishId.get(String(dish._id)) || new Set();

      return res.json({
        item: mapDishForAdmin({
          dish: dish.toObject(),
          ingredientById: ingredientMetadata.ingredientById,
          usageRestaurantIdSet,
          managedRestaurantId: managedRestaurant ? managedRestaurant._id : null,
        }),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült frissíteni az ételt.', details: err.message });
    }
  });

  router.delete('/admin/my-dishes/:dishId', requireAuth, requireRole('admin'), requireManagedRestaurant, async (req, res) => {
    try {
      const dishId = cleanText(req.params.dishId, 64);
      if (!isObjectId(dishId)) {
        return res.status(400).json({ error: 'Érvénytelen étel azonosító.' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, req.body?.adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const managedMenu = await ensureSingleManagedMenu(req.managedRestaurant);
      const managedDishIdSet = new Set((managedMenu.items || []).map(item => String(item)));
      if (!managedDishIdSet.has(dishId)) {
        return res.status(404).json({ error: 'Az étel nem szerepel a saját étterem menüjében.' });
      }

      await RestaurantMenu.updateOne(
        { _id: managedMenu._id },
        { $pull: { items: new mongoose.Types.ObjectId(dishId) } }
      );

      return res.status(204).send();
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült eltávolítani az ételt a saját étteremből.', details: err.message });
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
