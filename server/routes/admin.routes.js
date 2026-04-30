const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { createAuthService } = require('../services/auth.service');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const ALLOWED_RESTAURANT_SERVICES = new Set(['dine-in', 'takeaway', 'delivery', 'drive-thru', 'catering']);

function createAdminRouter({
  mongoose,
  User,
  Restaurant,
  RestaurantMenu,
  Dish,
  Ingredient,
  DietaryFlag,
  Reservation,
  CapacitySlot,
  buildHourlySlots,
  formatLocalDateTime,
  cleanText,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
}) {
  const router = express.Router();
  const authService = createAuthService({ User });

  // prepare upload directories and multer
  const uploadsRoot = path.join(__dirname, '..', 'uploads');
  const ensureDir = (p) => { try { fs.mkdirSync(p, { recursive: true }); } catch (e) {} };
  ensureDir(uploadsRoot);
  const dishUploads = path.join(uploadsRoot, 'dishes');
  const restaurantUploads = path.join(uploadsRoot, 'restaurants');
  ensureDir(dishUploads);
  ensureDir(restaurantUploads);

  const imageFileFilter = (req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|webp)$/i;
    if (!allowed.test(file.originalname)) {
      return cb(new Error('Csak JPG/PNG/WEBP képfájlok engedélyezettek.'));
    }
    return cb(null, true);
  };

  const storageFor = (dest) => multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const name = `${Date.now()}-${Math.random().toString(36).slice(2,8)}${ext}`;
      cb(null, name);
    }
  });

  const uploadDishImage = multer({ storage: storageFor(dishUploads), fileFilter: imageFileFilter, limits: { fileSize: 3 * 1024 * 1024 } });
  const uploadRestaurantImage = multer({ storage: storageFor(restaurantUploads), fileFilter: imageFileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

  function safeUnlinkLocal(relativeUrl) {
    try {
      if (!relativeUrl) return;
      // expect format like /uploads/dishes/filename
      const cleaned = String(relativeUrl).replace(/^\//, '');
      const full = path.join(__dirname, '..', cleaned);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } catch (e) {}
  }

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
      imageUrl: typeof restaurant.imageUrl === 'string' ? restaurant.imageUrl : '',
      slug: restaurant.slug,
      location: restaurant.location,
      services: Array.isArray(restaurant.services) ? restaurant.services : [],
      openingHoursWeekly: Array.isArray(restaurant.openingHoursWeekly) ? restaurant.openingHoursWeekly : [],
      defaultCapacityPerSlot: Number(restaurant.defaultCapacityPerSlot || 0),
      isActive: restaurant.isActive !== false,
      updatedAt: restaurant.updatedAt,
    };
  }

  function mapRestaurantOption(restaurant) {
    return {
      id: String(restaurant._id),
      name: restaurant.name,
      isActive: restaurant.isActive !== false,
      location: restaurant.location || null,
    };
  }

  function mapAssignedAdminOption(admin) {
    return {
      id: String(admin._id),
      firstName: typeof admin.firstName === 'string' ? admin.firstName : '',
      lastName: typeof admin.lastName === 'string' ? admin.lastName : '',
      email: typeof admin.email === 'string' ? admin.email : '',
      phone: typeof admin.phone === 'string' ? admin.phone : '',
    };
  }

  async function findManagedRestaurantIdsByAdminUserId(userId) {
    const adminUser = await User.findById(userId).select('managedRestaurantIds').lean();
    return Array.isArray(adminUser?.managedRestaurantIds)
      ? adminUser.managedRestaurantIds
      : [];
  }

  function readRequestedRestaurantId(req) {
    const queryRestaurantId = cleanText(req.query?.restaurantId, 64);
    if (queryRestaurantId) {
      return queryRestaurantId;
    }

    return cleanText(req.body?.restaurantId, 64);
  }

  async function resolveManagedRestaurantForStaff(auth, requestedRestaurantId = '', options = {}) {
    const {
      allowAdminWithoutRestaurant = false,
    } = options || {};
    const role = auth?.role;

    if (role === 'superadmin') {
      if (!requestedRestaurantId) {
        return { restaurant: null, managedRestaurantIds: [] };
      }

      if (!isObjectId(requestedRestaurantId)) {
        return { errorStatus: 400, errorMessage: 'Érvénytelen étterem azonosító.' };
      }

      const restaurant = await Restaurant.findById(requestedRestaurantId);
      if (!restaurant) {
        return { errorStatus: 404, errorMessage: 'Étterem nem található.' };
      }

      return { restaurant, managedRestaurantIds: [] };
    }

    const managedRestaurantIds = await findManagedRestaurantIdsByAdminUserId(auth?.userId);
    if (managedRestaurantIds.length === 0) {
      if (allowAdminWithoutRestaurant) {
        if (requestedRestaurantId) {
          return { errorStatus: 403, errorMessage: 'Nincs jogosultság a kiválasztott étteremhez.' };
        }

        return { restaurant: null, managedRestaurantIds: [] };
      }

      return { errorStatus: 403, errorMessage: 'Nincs hozzárendelt étterem a fiókhoz.' };
    }

    const resolvedRestaurantId = requestedRestaurantId || String(managedRestaurantIds[0]);

    if (!isObjectId(resolvedRestaurantId)) {
      return { errorStatus: 400, errorMessage: 'Érvénytelen étterem azonosító.' };
    }

    const hasAccess = managedRestaurantIds.some(id => String(id) === String(resolvedRestaurantId));
    if (!hasAccess) {
      return { errorStatus: 403, errorMessage: 'Nincs jogosultság a kiválasztott étteremhez.' };
    }

    const restaurant = await Restaurant.findById(resolvedRestaurantId);
    if (!restaurant) {
      return { errorStatus: 404, errorMessage: 'Étterem nem található.' };
    }

    return {
      restaurant,
      managedRestaurantIds,
    };
  }

  function sendResolvedRestaurantError(res, resolution) {
    return res.status(resolution.errorStatus || 500).json({
      error: resolution.errorMessage || 'Nem sikerült meghatározni a kezelt éttermet.',
    });
  }

  function requireManagedRestaurant({ requireSelectionForSuperadmin = true } = {}) {
    return async function requireManagedRestaurantMiddleware(req, res, next) {
      try {
        const requestedRestaurantId = readRequestedRestaurantId(req);
        const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId);

        if (resolution.errorMessage) {
          return sendResolvedRestaurantError(res, resolution);
        }

        if (!resolution.restaurant && req.auth?.role === 'superadmin' && requireSelectionForSuperadmin) {
          return res.status(400).json({ error: 'Válassz éttermet a művelethez.' });
        }

        req.managedRestaurant = resolution.restaurant;
        return next();
      } catch (err) {
        return res.status(500).json({ error: 'Nem sikerült azonosítani a kezelt éttermet.', details: err.message });
      }
    };
  }

  function mapReservationForAdminList(reservation) {
    return {
      id: String(reservation._id),
      partySize: reservation.partySize,
      startAt: formatLocalDateTime(reservation.startAt),
      endAt: formatLocalDateTime(reservation.endAt),
      status: reservation.status,
      paymentStatus: reservation.paymentStatus || 'pending',
      reservationFee: Number(reservation.reservationFee || 0),
      cancelReason: typeof reservation.cancelReason === 'string' ? reservation.cancelReason : '',
      createdAt: formatLocalDateTime(reservation.createdAt),
    };
  }

  function mapCapacitySlotForAdmin(slot, defaultCapacityPerSlot) {
    const maxGuests = Number(
      slot && typeof slot.maxGuests === 'number'
        ? slot.maxGuests
        : defaultCapacityPerSlot || 0
    );
    const reservedGuests = Number(slot.reservedGuests || 0);

    return {
      id: String(slot._id),
      slotStart: formatLocalDateTime(slot.slotStart),
      slotEnd: formatLocalDateTime(slot.slotEnd),
      maxGuests,
      reservedGuests,
      availableGuests: Math.max(maxGuests - reservedGuests, 0),
      isOpen: slot.isOpen !== false,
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
    return {
      id: String(reservation._id),
      restaurantId: String(reservation.restaurantId),
      userId: reservation.userId ? String(reservation.userId) : null,
      partySize: reservation.partySize,
      startAt: formatLocalDateTime(reservation.startAt),
      endAt: formatLocalDateTime(reservation.endAt),
      status: reservation.status,
      paymentStatus: reservation.paymentStatus,
      reservationFee: Number(reservation.reservationFee || 0),
      preferences: reservation.preferences || null,
      contact: null,
      cancelledAt: reservation.cancelledAt ? formatLocalDateTime(reservation.cancelledAt) : null,
      cancelReason: typeof reservation.cancelReason === 'string' ? reservation.cancelReason : '',
      createdAt: formatLocalDateTime(reservation.createdAt),
      updatedAt: formatLocalDateTime(reservation.updatedAt),
    };
  }

  function mapDishForAdmin({ dish, ingredientById, usageRestaurantIdSet, managedRestaurantId }) {
    const ingredientIds = Array.isArray(dish.ingredientIds)
      ? dish.ingredientIds.map(id => String(id))
      : [];
    const usageCount = usageRestaurantIdSet instanceof Set ? usageRestaurantIdSet.size : 0;

    return {
      id: String(dish._id),
      imageUrl: typeof dish.imageUrl === 'string' ? dish.imageUrl : '',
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

    if (cleaned.some(service => !ALLOWED_RESTAURANT_SERVICES.has(service))) {
      return null;
    }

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

      if (!open.endsWith(':00') || !close.endsWith(':00')) {
        return null;
      }

      const openMinutes = Number(open.slice(0, 2)) * 60;
      const closeMinutes = Number(close.slice(0, 2)) * 60;
      const effectiveCloseMinutes = close === '00:00' ? 24 * 60 : closeMinutes;
      if (effectiveCloseMinutes <= openMinutes) {
        return null;
      }

      normalized.push({ day, open, close });
    }

    return normalized;
  }

  router.get('/admin/restaurant-options', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      if (req.auth?.role === 'superadmin') {
        const restaurants = await Restaurant.find({}).sort({ name: 1 }).lean();
        return res.json({ items: restaurants.map(mapRestaurantOption) });
      }

      const managedRestaurantIds = await findManagedRestaurantIdsByAdminUserId(req.auth.userId);
      if (managedRestaurantIds.length === 0) {
        return res.json({ items: [] });
      }

      const restaurants = await Restaurant.find({ _id: { $in: managedRestaurantIds } })
        .sort({ name: 1 })
        .lean();

      return res.json({ items: restaurants.map(mapRestaurantOption) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni az étterem opciókat.', details: err.message });
    }
  });

  router.get('/admin/my-restaurant', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), async (req, res) => {
    return res.json({ item: mapRestaurantForAdmin(req.managedRestaurant) });
  });

  router.get('/admin/my-restaurant/admins', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), async (req, res) => {
    try {
      const restaurantObjectId = new mongoose.Types.ObjectId(req.managedRestaurant._id);
      const admins = await User.find({
        role: 'admin',
        managedRestaurantIds: restaurantObjectId,
      })
        .select('_id firstName lastName email phone')
        .sort({ email: 1 })
        .lean();

      return res.json({ items: admins.map(mapAssignedAdminOption) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a hozzárendelt adminokat.', details: err.message });
    }
  });

  router.put('/admin/my-restaurant', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), async (req, res) => {
    try {
      const restaurant = req.managedRestaurant;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const hasEditableField = [
        'name',
        'location',
        'services',
        'openingHoursWeekly',
        'defaultCapacityPerSlot',
        'isActive',
      ].some(fieldName => body[fieldName] !== undefined);

      if (!hasEditableField) {
        return res.status(400).json({ error: 'Nincs menthető adat a kérésben.' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, body.adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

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

      if (body.isActive !== undefined) {
        restaurant.isActive = Boolean(body.isActive);
      }

      await restaurant.save();
      return res.json({ item: mapRestaurantForAdmin(restaurant) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült menteni az étterem adatait.', details: err.message });
    }
  });

  router.get('/admin/my-reservations', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const requestedRestaurantId = readRequestedRestaurantId(req);
      const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId);

      if (resolution.errorMessage) {
        return sendResolvedRestaurantError(res, resolution);
      }

      const managedRestaurant = resolution.restaurant;
      const status = cleanText(req.query.status, 40).toLowerCase();
      const paymentStatus = cleanText(req.query.paymentStatus, 40).toLowerCase();
      const fromRaw = cleanText(req.query.from, 32);
      const toRaw = cleanText(req.query.to, 32);
      const fromDate = fromRaw ? new Date(fromRaw) : null;
      const toDate = toRaw ? new Date(toRaw) : null;

      if (status && !['active', 'cancelled', 'completed', 'no_show'].includes(status)) {
        return res.status(400).json({ error: 'Érvénytelen státusz szűrő.' });
      }

      if (paymentStatus && !['pending', 'paid', 'refunded'].includes(paymentStatus)) {
        return res.status(400).json({ error: 'Érvénytelen fizetési státusz szűrő.' });
      }

      const query = {};

      if (managedRestaurant) {
        query.restaurantId = managedRestaurant._id;
      }

      if (!managedRestaurant && req.auth?.role === 'superadmin') {
        query.status = 'active';
        query.$or = [
          { endAt: { $gt: new Date() } },
          { paymentStatus: { $ne: 'paid' } },
        ];
      }

      if (status) {
        query.status = status;
      }

      if (paymentStatus) {
        query.paymentStatus = paymentStatus;
      }

      if (fromDate instanceof Date && !Number.isNaN(fromDate.getTime())) {
        query.startAt = { ...(query.startAt || {}), $gte: fromDate };
      }

      if (toDate instanceof Date && !Number.isNaN(toDate.getTime())) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(toRaw)) {
          toDate.setHours(23, 59, 59, 999);
        }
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

  router.post('/admin/my-reservations/:reservationId/confirm-view', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const requestedRestaurantId = readRequestedRestaurantId(req);
      const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId);

      if (resolution.errorMessage) {
        return sendResolvedRestaurantError(res, resolution);
      }

      if (!isObjectId(reservationId)) {
        return res.status(400).json({ error: 'Érvénytelen foglalás azonosító.' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, req.body?.adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const query = { _id: reservationId };
      if (resolution.restaurant) {
        query.restaurantId = resolution.restaurant._id;
      }

      const reservation = await Reservation.findOne(query).select('_id').lean();

      if (!reservation) {
        return res.status(404).json({ error: 'A foglalás nem található.' });
      }

      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült hitelesíteni a megtekintést.', details: err.message });
    }
  });

  router.post('/admin/my-reservations/:reservationId/reveal-contact', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const requestedRestaurantId = readRequestedRestaurantId(req);
      const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId);

      if (resolution.errorMessage) {
        return sendResolvedRestaurantError(res, resolution);
      }
      const field = cleanText(req.body?.field, 16).toLowerCase();

      if (!isObjectId(reservationId)) {
        return res.status(400).json({ error: 'Érvénytelen foglalás azonosító.' });
      }

      if (!['name', 'email', 'phone'].includes(field)) {
        return res.status(400).json({ error: 'Érvénytelen kapcsolati mező.' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, req.body?.adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const query = { _id: reservationId };
      if (resolution.restaurant) {
        query.restaurantId = resolution.restaurant._id;
      }

      const reservation = await Reservation.findOne(query).lean();

      if (!reservation) {
        return res.status(404).json({ error: 'A foglalás nem található.' });
      }

      const contact = reservation.contact || {};
      let value = '';

      if (field === 'name') {
        const lastName = typeof contact.lastName === 'string' ? contact.lastName : '';
        const firstName = typeof contact.firstName === 'string' ? contact.firstName : '';
        value = `${lastName} ${firstName}`.trim();
      }

      if (field === 'email') {
        value = typeof contact.email === 'string' ? contact.email : '';
      }

      if (field === 'phone') {
        value = typeof contact.phone === 'string' ? contact.phone : '';
      }

      return res.json({ field, value });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a kapcsolati mezőt.', details: err.message });
    }
  });

  router.get('/admin/my-reservations/:reservationId', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const requestedRestaurantId = readRequestedRestaurantId(req);
      const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId);

      if (resolution.errorMessage) {
        return sendResolvedRestaurantError(res, resolution);
      }
      if (!isObjectId(reservationId)) {
        return res.status(400).json({ error: 'Érvénytelen foglalás azonosító.' });
      }

      const query = { _id: reservationId };
      if (resolution.restaurant) {
        query.restaurantId = resolution.restaurant._id;
      }

      const reservation = await Reservation.findOne(query).lean();

      if (!reservation) {
        return res.status(404).json({ error: 'A foglalás nem található.' });
      }

      return res.json({ item: mapReservationAdminDetails(reservation) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a foglalás részleteit.', details: err.message });
    }
  });

  router.post('/admin/my-reservations/:reservationId/cancel', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const requestedRestaurantId = readRequestedRestaurantId(req);
      const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId);

      if (resolution.errorMessage) {
        return sendResolvedRestaurantError(res, resolution);
      }
      const reason = cleanText(req.body?.reason, 400);

      if (!isObjectId(reservationId)) {
        return res.status(400).json({ error: 'Érvénytelen foglalás azonosító.' });
      }

      if (reason.length < 5) {
        return res.status(400).json({ error: 'A lemondás indoklása kötelező (legalább 5 karakter).' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, req.body?.adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const query = { _id: reservationId };
      if (resolution.restaurant) {
        query.restaurantId = resolution.restaurant._id;
      }

      const reservation = await Reservation.findOne(query);

      if (!reservation) {
        return res.status(404).json({ error: 'A foglalás nem található.' });
      }

      if (reservation.status !== 'active') {
        return res.status(400).json({ error: 'Csak aktív foglalás törölhető.' });
      }

      if (new Date(reservation.startAt).getTime() <= Date.now()) {
        return res.status(400).json({ error: 'A foglalás kezdete után ezen a felületen már nem mondható vissza.' });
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
        cancelledAt: formatLocalDateTime(reservation.cancelledAt),
        cancelReason: reservation.cancelReason,
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült törölni a foglalást.', details: err.message });
    }
  });

  router.get('/admin/my-capacity-slots', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), async (req, res) => {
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

  router.post('/admin/my-capacity-slots/bulk', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), async (req, res) => {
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

  router.get('/admin/ingredient-options', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const { ingredientOptions } = await buildIngredientMetadata();
      return res.json({ items: ingredientOptions });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni az alapanyag listát.', details: err.message });
    }
  });

  router.get('/admin/my-dishes', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const requestedRestaurantId = readRequestedRestaurantId(req);
      const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId, {
        allowAdminWithoutRestaurant: true,
      });

      if (resolution.errorMessage) {
        return sendResolvedRestaurantError(res, resolution);
      }

      const managedRestaurant = resolution.restaurant;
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

  router.post('/admin/my-dishes', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const requestedRestaurantId = readRequestedRestaurantId(req);
      const resolution = await resolveManagedRestaurantForStaff(req.auth, requestedRestaurantId, {
        allowAdminWithoutRestaurant: true,
      });

      if (resolution.errorMessage) {
        return sendResolvedRestaurantError(res, resolution);
      }

      const managedRestaurant = resolution.restaurant;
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

  router.post('/admin/my-dishes/:dishId/attach', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), async (req, res) => {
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

  // Upload image for a dish (only admins/superadmins with managed restaurant)
  router.post('/admin/my-dishes/:dishId/image', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), uploadDishImage.single('image'), async (req, res) => {
    try {
      const dishId = cleanText(req.params.dishId, 64);
      if (!isObjectId(dishId)) {
        return res.status(400).json({ error: 'Érvénytelen étel azonosító.' });
      }

      const dish = await Dish.findById(dishId);
      if (!dish) {
        return res.status(404).json({ error: 'Az étel nem található.' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'Nincs kiválasztott fájl.' });
      }

      // remove previous file if exists
      if (dish.imageUrl) {
        safeUnlinkLocal(dish.imageUrl);
      }

      dish.imageUrl = `/uploads/dishes/${req.file.filename}`;
      await dish.save();

      return res.json({ imageUrl: dish.imageUrl });
    } catch (err) {
      const message = err && err.message ? err.message : 'Nem sikerült feltölteni a képet.';
      return res.status(500).json({ error: 'Nem sikerült feltölteni a képet.', details: message });
    }
  });

  router.put('/admin/my-dishes/:dishId', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const dishId = cleanText(req.params.dishId, 64);
      if (!isObjectId(dishId)) {
        return res.status(400).json({ error: 'Érvénytelen étel azonosító.' });
      }

      const [managedRestaurant, dish, isPasswordValid] = await Promise.all([
        resolveManagedRestaurantForStaff(req.auth, readRequestedRestaurantId(req), {
          allowAdminWithoutRestaurant: true,
        }).then(resolution => {
          if (resolution.errorMessage) {
            const error = new Error(resolution.errorMessage);
            error.statusCode = resolution.errorStatus || 500;
            throw error;
          }
          return resolution.restaurant;
        }),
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
      if (err && Number.isInteger(err.statusCode)) {
        return res.status(err.statusCode).json({ error: err.message || 'Nem sikerült frissíteni az ételt.' });
      }

      return res.status(500).json({ error: 'Nem sikerült frissíteni az ételt.', details: err.message });
    }
  });

  router.delete('/admin/my-dishes/:dishId/permanent', requireAuth, requireRole('admin', 'superadmin'), async (req, res) => {
    try {
      const dishId = cleanText(req.params.dishId, 64);
      if (!isObjectId(dishId)) {
        return res.status(400).json({ error: 'Érvénytelen étel azonosító.' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, req.body?.adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const existingDish = await Dish.findById(dishId).select('_id imageUrl').lean();
      if (!existingDish) {
        return res.status(404).json({ error: 'Az étel nem található.' });
      }

      const dishObjectId = new mongoose.Types.ObjectId(dishId);
      const [menuUpdateResult] = await Promise.all([
        RestaurantMenu.updateMany(
          { items: dishObjectId },
          { $pull: { items: dishObjectId } }
        ),
        Dish.deleteOne({ _id: dishObjectId }),
      ]);

      // remove image file if any
      if (existingDish.imageUrl) {
        safeUnlinkLocal(existingDish.imageUrl);
      }

      return res.json({
        removedFromRestaurantCount: Number(menuUpdateResult.modifiedCount || 0),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült véglegesen törölni az ételt.', details: err.message });
    }
  });

  router.delete('/admin/my-dishes/:dishId', requireAuth, requireRole('admin', 'superadmin'), requireManagedRestaurant(), async (req, res) => {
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
      const admins = await User.find({ role: { $in: ['admin', 'superadmin'] } })
        .sort({ email: 1, createdAt: 1 })
        .select('_id firstName lastName email phone role createdAt managedRestaurantIds')
        .lean();

      const managedRestaurantIds = Array.from(
        new Set(
          admins
            .flatMap(admin => Array.isArray(admin.managedRestaurantIds) ? admin.managedRestaurantIds : [])
            .map(value => String(value))
        )
      ).map(id => new mongoose.Types.ObjectId(id));

      const restaurants = await Restaurant.find({ _id: { $in: managedRestaurantIds } })
        .select('_id name')
        .lean();

      const restaurantById = {};
      for (const restaurant of restaurants) {
        restaurantById[String(restaurant._id)] = {
          id: String(restaurant._id),
          name: restaurant.name,
        };
      }

      const items = admins.map(admin => ({
        id: String(admin._id),
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
        managedRestaurant: Array.isArray(admin.managedRestaurantIds) && admin.managedRestaurantIds.length > 0
          ? restaurantById[String(admin.managedRestaurantIds[0])] || null
          : null,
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
      const confirmEmail = cleanText(req.body?.confirmEmail, 120).toLowerCase();
      const phone = cleanText(req.body?.phone, 25);
      const tempPassword = typeof req.body?.tempPassword === 'string' ? req.body.tempPassword : '';
      const confirmTempPassword = typeof req.body?.confirmTempPassword === 'string' ? req.body.confirmTempPassword : '';
      const adminPassword = typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';
      const restaurantId = cleanText(req.body?.restaurantId, 64);

      const trimmedFirstName = firstName || '';
      const trimmedLastName = lastName || '';
      const trimmedPhone = phone || '';

      if (!EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ error: 'Érvénytelen email cím.' });
      }

      if (!confirmEmail || confirmEmail !== email) {
        return res.status(400).json({ error: 'Az email cím és a megerősítés nem egyezik.' });
      }

      if (!trimmedFirstName && firstName) {
        return res.status(400).json({ error: 'A keresztnév legalább 2 karakter legyen.' });
      }

      if (trimmedFirstName && trimmedFirstName.length < 2) {
        return res.status(400).json({ error: 'A keresztnév legalább 2 karakter legyen.' });
      }

      if (trimmedLastName && trimmedLastName.length < 2) {
        return res.status(400).json({ error: 'A vezetéknév legalább 2 karakter legyen.' });
      }

      if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
        return res.status(400).json({ error: 'Érvénytelen telefonszám.' });
      }

      if (!PASSWORD_PATTERN.test(tempPassword)) {
        return res.status(400).json({
          error: 'Az ideiglenes jelszónak legalább 8 karakteresnek kell lennie, és tartalmaznia kell kisbetűt, nagybetűt, valamint számot.',
        });
      }

      if (tempPassword !== confirmTempPassword) {
        return res.status(400).json({ error: 'Az ideiglenes jelszó és a megerősítés nem egyezik.' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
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
        firstName: trimmedFirstName || undefined,
        lastName: trimmedLastName || undefined,
        email,
        phone: trimmedPhone || undefined,
        passwordHash,
        role: 'admin',
        managedRestaurantIds: selectedRestaurant ? [selectedRestaurant._id] : [],
        allergyFlagIds: undefined,
        sensitivityFlagIds: undefined,
        preferences: undefined,
      });

      const assignedRestaurant = selectedRestaurant
        ? {
          id: String(selectedRestaurant._id),
          name: selectedRestaurant.name,
        }
        : null;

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

  router.put('/superadmin/admins/:adminId', requireAuth, requireRole('superadmin'), async (req, res) => {
    try {
      const adminId = cleanText(req.params.adminId, 64);
      if (!isObjectId(adminId)) {
        return res.status(400).json({ error: 'Érvénytelen admin azonosító.' });
      }

      const adminPassword = typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';
      const isPasswordValid = await verifyAdminPassword(req.auth.userId, adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const [adminUser, selectedRestaurant] = await Promise.all([
        User.findById(adminId),
        cleanText(req.body?.restaurantId, 64) ? Restaurant.findById(cleanText(req.body?.restaurantId, 64)) : Promise.resolve(null),
      ]);

      if (!adminUser || (adminUser.role !== 'admin' && adminUser.role !== 'superadmin')) {
        return res.status(404).json({ error: 'Admin felhasználó nem található.' });
      }

      const email = cleanText(req.body?.email, 120).toLowerCase();
      const confirmEmail = cleanText(req.body?.confirmEmail, 120).toLowerCase();
      if (!EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ error: 'Érvénytelen email cím.' });
      }

      if (confirmEmail !== email) {
        return res.status(400).json({ error: 'Az email cím és a megerősítés nem egyezik.' });
      }

      const firstName = cleanText(req.body?.firstName, 80);
      const lastName = cleanText(req.body?.lastName, 80);
      const phone = cleanText(req.body?.phone, 25);

      if (phone && !PHONE_PATTERN.test(phone)) {
        return res.status(400).json({ error: 'Érvénytelen telefonszám.' });
      }

      const duplicate = await User.findOne({ email, _id: { $ne: adminUser._id } }).select('_id').lean();
      if (duplicate) {
        return res.status(409).json({ error: 'Ez az email cím már foglalt.' });
      }

      adminUser.firstName = firstName || undefined;
      adminUser.lastName = lastName || undefined;
      adminUser.email = email;
      adminUser.phone = phone || undefined;

      if (adminUser.role === 'admin') {
        adminUser.managedRestaurantIds = selectedRestaurant ? [selectedRestaurant._id] : [];
      } else {
        adminUser.managedRestaurantIds = [];
      }

      await adminUser.save();

      return res.json({
        admin: {
          id: String(adminUser._id),
          firstName: adminUser.firstName,
          lastName: adminUser.lastName,
          email: adminUser.email,
          phone: adminUser.phone,
          role: adminUser.role,
        },
        managedRestaurant: selectedRestaurant && adminUser.role === 'admin'
          ? {
            id: String(selectedRestaurant._id),
            name: selectedRestaurant.name,
          }
          : null,
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült frissíteni az admin felhasználót.', details: err.message });
    }
  });

  router.delete('/superadmin/admins/:adminId', requireAuth, requireRole('superadmin'), async (req, res) => {
    try {
      const adminId = cleanText(req.params.adminId, 64);
      if (!isObjectId(adminId)) {
        return res.status(400).json({ error: 'Érvénytelen admin azonosító.' });
      }

      const adminPassword = typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';
      const isPasswordValid = await verifyAdminPassword(req.auth.userId, adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      if (String(req.auth.userId) === String(adminId)) {
        return res.status(400).json({ error: 'A saját fiók nem törölhető.' });
      }

      const targetAdmin = await User.findById(adminId).select('_id role').lean();
      if (!targetAdmin || (targetAdmin.role !== 'admin' && targetAdmin.role !== 'superadmin')) {
        return res.status(404).json({ error: 'Admin felhasználó nem található.' });
      }

      if (targetAdmin.role === 'superadmin') {
        const superadminCount = await User.countDocuments({ role: 'superadmin' });
        if (superadminCount <= 1) {
          return res.status(400).json({ error: 'Az utolsó szuperadmin nem törölhető.' });
        }
      }

      await User.deleteOne({ _id: targetAdmin._id });

      return res.status(204).send();
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült törölni az admin felhasználót.', details: err.message });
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

      adminUser.managedRestaurantIds = [restaurant._id];
      await adminUser.save();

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

  router.post('/superadmin/restaurants', requireAuth, requireRole('superadmin'), async (req, res) => {
    try {
      const adminPassword = typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';
      const isPasswordValid = await verifyAdminPassword(req.auth.userId, adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const name = cleanText(req.body?.name, 120);
      const city = cleanText(req.body?.location?.city, 80);
      const address = cleanText(req.body?.location?.address, 140);
      const services = req.body?.services === undefined ? [] : normalizeServices(req.body?.services);
      const openingHoursWeekly = req.body?.openingHoursWeekly === undefined
        ? []
        : normalizeOpeningHoursWeekly(req.body?.openingHoursWeekly);
      const defaultCapacityPerSlot = Number(req.body?.defaultCapacityPerSlot);
      const isActive = req.body?.isActive === undefined ? true : Boolean(req.body?.isActive);

      if (name.length < 2) {
        return res.status(400).json({ error: 'Az étterem neve legalább 2 karakter legyen.' });
      }

      if (!city || !address) {
        return res.status(400).json({ error: 'A város és cím megadása kötelező.' });
      }

      if (!services) {
        return res.status(400).json({ error: 'A services mező formátuma hibás.' });
      }

      if (!openingHoursWeekly) {
        return res.status(400).json({ error: 'A nyitvatartás formátuma hibás.' });
      }

      if (!Number.isInteger(defaultCapacityPerSlot) || defaultCapacityPerSlot < 0 || defaultCapacityPerSlot > 1000) {
        return res.status(400).json({ error: 'A defaultCapacityPerSlot mező 0 és 1000 közötti egész szám legyen.' });
      }

      const duplicateByName = await Restaurant.findOne({
        name: { $regex: `^${escapeRegExp(name)}$`, $options: 'i' },
      }).select('_id').lean();

      if (duplicateByName) {
        return res.status(409).json({ error: 'Már létezik ilyen nevű étterem.' });
      }

      const createdRestaurant = await Restaurant.create({
        name,
        location: { city, address },
        services,
        openingHoursWeekly,
        defaultCapacityPerSlot,
        isActive,
      });

      await ensureSingleManagedMenu(createdRestaurant);

      return res.status(201).json({
        item: mapRestaurantForAdmin(createdRestaurant),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült létrehozni az éttermet.', details: err.message });
    }
  });

  // Upload image for a restaurant (superadmin or assigned admin via requireManagedRestaurant not used here)
  router.post('/superadmin/restaurants/:restaurantId/image', requireAuth, requireRole('superadmin'), uploadRestaurantImage.single('image'), async (req, res) => {
    try {
      const restaurantId = cleanText(req.params.restaurantId, 64);
      if (!isObjectId(restaurantId)) {
        return res.status(400).json({ error: 'Érvénytelen étterem azonosító.' });
      }

      const restaurant = await Restaurant.findById(restaurantId);
      if (!restaurant) {
        return res.status(404).json({ error: 'Étterem nem található.' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'Nincs kiválasztott fájl.' });
      }

      if (restaurant.imageUrl) {
        safeUnlinkLocal(restaurant.imageUrl);
      }

      restaurant.imageUrl = `/uploads/restaurants/${req.file.filename}`;
      await restaurant.save();

      return res.json({ imageUrl: restaurant.imageUrl });
    } catch (err) {
      const message = err && err.message ? err.message : 'Nem sikerült feltölteni a képet.';
      return res.status(500).json({ error: 'Nem sikerült feltölteni a képet.', details: message });
    }
  });

  router.delete('/superadmin/restaurants/:restaurantId', requireAuth, requireRole('superadmin'), async (req, res) => {
    try {
      const restaurantId = cleanText(req.params.restaurantId, 64);
      if (!isObjectId(restaurantId)) {
        return res.status(400).json({ error: 'Érvénytelen étterem azonosító.' });
      }

      const isPasswordValid = await verifyAdminPassword(req.auth.userId, req.body?.adminPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Hibás admin jelszó.' });
      }

      const restaurantObjectId = new mongoose.Types.ObjectId(restaurantId);
      const restaurant = await Restaurant.findById(restaurantObjectId).select('_id name imageUrl').lean();
      if (!restaurant) {
        return res.status(404).json({ error: 'Étterem nem található.' });
      }

      const [reservationDeleteResult, capacityDeleteResult, menuDeleteResult, userAssignmentUpdateResult] = await Promise.all([
        Reservation.deleteMany({ restaurantId: restaurantObjectId }),
        CapacitySlot.deleteMany({ restaurantId: restaurantObjectId }),
        RestaurantMenu.deleteMany({ restaurantId: restaurantObjectId }),
        User.updateMany(
          { managedRestaurantIds: restaurantObjectId },
          { $pull: { managedRestaurantIds: restaurantObjectId } }
        ),
      ]);

      await User.updateMany(
        { 'preferences.favoriteRestaurantIds': restaurantObjectId },
        { $pull: { 'preferences.favoriteRestaurantIds': restaurantObjectId } }
      );

      await Restaurant.deleteOne({ _id: restaurantObjectId });

      // remove restaurant image if present
      if (restaurant.imageUrl) {
        safeUnlinkLocal(restaurant.imageUrl);
      }

      return res.json({
        deletedRestaurant: {
          id: String(restaurant._id),
          name: restaurant.name,
        },
        deletedReservations: Number(reservationDeleteResult.deletedCount || 0),
        deletedCapacitySlots: Number(capacityDeleteResult.deletedCount || 0),
        deletedMenus: Number(menuDeleteResult.deletedCount || 0),
        updatedAdmins: Number(userAssignmentUpdateResult.modifiedCount || 0),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült törölni az éttermet.', details: err.message });
    }
  });

  return router;
}

module.exports = {
  createAdminRouter,
};
