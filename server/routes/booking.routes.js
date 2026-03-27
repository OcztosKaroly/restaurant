const express = require('express');
const { createBookingService } = require('../services/booking.service');
const { createBookingController } = require('../controllers/booking.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

function createBookingRouter({
  mongoose,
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
  formatTimeLabel,
  ensureCapacitySlotExists,
  isFullHour,
  buildHourlySlots,
  rollbackCapacity,
  resolveRestaurantFromParam,
  resolveReservationPreferences,
  isActiveOrMissing,
  getRestaurantPublicSlug,
  EMAIL_PATTERN,
  PHONE_PATTERN,
}) {
  const router = express.Router();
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
    formatTimeLabel,
    ensureCapacitySlotExists,
    isFullHour,
    buildHourlySlots,
    rollbackCapacity,
    resolveRestaurantFromParam,
    resolveReservationPreferences,
    isActiveOrMissing,
    getRestaurantPublicSlug,
    EMAIL_PATTERN,
    PHONE_PATTERN,
  });

  router.post('/restaurants/:restaurantId/capacity-slots/bulk', bookingController.upsertCapacitySlotsBulk);
  router.get('/restaurants/:restaurantId/capacity-slots', bookingController.listCapacitySlots);
  router.get('/restaurants/:restaurantId/booking-availability', bookingController.getBookingAvailability);
  router.post('/reservations', bookingController.createReservation);
  router.get('/guest-reservations/active-lookup', bookingController.lookupGuestActiveReservation);
  router.get('/reservations/guest-active-lookup', bookingController.lookupGuestActiveReservation);
  router.post('/reservations/:reservationId/cancel', bookingController.cancelReservation);
  router.get('/my-reservations', requireAuth, bookingController.listMyReservations);

  return router;
}

module.exports = { createBookingRouter };
