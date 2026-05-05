const express = require('express');
const { createBookingService } = require('../services/booking.service');
const { createBookingController } = require('../controllers/booking.controller');
const { createAuthService } = require('../services/auth.service');
const { createReservationLimitMiddleware } = require('../middlewares/reservation-limit.middleware');
const {
  requireAuth,
  attachAuthIfPresent,
  requireRole,
  requireAnyStaff,
  rejectStaff,
} = require('../middlewares/auth.middleware');

function createBookingRouter({
  mongoose,
  User,
  CapacitySlot,
  Reservation,
  parseDate,
  parseDateOnly,
  parseClockToMinutes,
  getOneMonthLimitDate,
  isWithinBookingWindow,
  getRestaurantOpeningRuleForDate,
  isTimeRangeInsideOpeningWindow,
  addMinutes,
  formatLocalDateTime,
  formatTimeLabel,
  ensureCapacitySlotExists,
  isFullHour,
  buildHourlySlots,
  rollbackCapacity,
  resolveRestaurantFromParam,
  resolveReservationPreferences,
  isActiveOrMissing,
  EMAIL_PATTERN,
  PHONE_PATTERN,
}) {
  const router = express.Router();

  async function requireScopedRestaurantAccess(req, res, next) {
    try {
      if (req.auth?.role === 'superadmin') {
        return next();
      }

      const restaurant = await resolveRestaurantFromParam(req.params.restaurantId);
      if (!isActiveOrMissing(restaurant)) {
        return res.status(404).json({ error: 'Étterem nem található.' });
      }

      const adminUser = await User.findById(req.auth?.userId).select('managedRestaurantIds').lean();
      const managedRestaurantIds = Array.isArray(adminUser?.managedRestaurantIds)
        ? adminUser.managedRestaurantIds
        : [];

      if (!managedRestaurantIds.some(id => String(id) === String(restaurant._id))) {
        return res.status(403).json({ error: 'Nincs jogosultság az étterem kezeléséhez.' });
      }

      return next();
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült ellenőrizni a jogosultságot.', details: err.message });
    }
  }

  const authService = createAuthService({ User });

  async function verifyUserPassword(userId, rawPassword) {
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

  const bookingService = createBookingService({ CapacitySlot, Reservation });
  const bookingController = createBookingController({
    mongoose,
    bookingService,
    parseDate,
    parseDateOnly,
    parseClockToMinutes,
    getOneMonthLimitDate,
    isWithinBookingWindow,
    getRestaurantOpeningRuleForDate,
    isTimeRangeInsideOpeningWindow,
    addMinutes,
    formatLocalDateTime,
    formatTimeLabel,
    ensureCapacitySlotExists,
    isFullHour,
    buildHourlySlots,
    rollbackCapacity,
    resolveRestaurantFromParam,
    resolveReservationPreferences,
    isActiveOrMissing,
    EMAIL_PATTERN,
    PHONE_PATTERN,
    verifyUserPassword,
  });

  const reservationLimit = createReservationLimitMiddleware({ Reservation, limit: 3 });

  router.post(
    '/restaurants/:restaurantId/capacity-slots/bulk',
    requireAuth,
    requireAnyStaff,
    requireScopedRestaurantAccess,
    bookingController.upsertCapacitySlotsBulk
  );
  router.get(
    '/restaurants/:restaurantId/capacity-slots',
    requireAuth,
    requireAnyStaff,
    requireScopedRestaurantAccess,
    bookingController.listCapacitySlots
  );
  router.get('/restaurants/:restaurantId/booking-availability', bookingController.getBookingAvailability);
  router.post('/reservations', attachAuthIfPresent, rejectStaff, reservationLimit, bookingController.createReservation);
  router.get('/reservations/active-lookup', attachAuthIfPresent, rejectStaff, bookingController.lookupGuestActiveReservation);
  router.post('/reservations/:reservationId/cancel', requireAuth, requireRole('user'), bookingController.cancelReservation);
  router.get('/my-reservations', requireAuth, requireRole('user'), bookingController.listMyReservations);

  return router;
}

module.exports = { createBookingRouter };
