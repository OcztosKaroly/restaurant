function createBookingController({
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
}) {
  async function upsertCapacitySlotsBulk(req, res) {
    try {
      const { restaurantId } = req.params;
      const { startAt, endAt, maxGuests, isOpen = true } = req.body;
      const start = parseDate(startAt);
      const end = parseDate(endAt);

      if (!start || !end || end <= start) {
        return res.status(400).json({ error: 'Invalid startAt/endAt range.' });
      }

      if (!isFullHour(start) || !isFullHour(end)) {
        return res.status(400).json({ error: 'Slots must use full-hour boundaries.' });
      }

      if (!Number.isInteger(maxGuests) || maxGuests < 0) {
        return res.status(400).json({ error: 'maxGuests must be a non-negative integer.' });
      }

      const upsertResult = await bookingService.upsertCapacitySlotsBulk({
        restaurantId,
        start,
        end,
        maxGuests,
        isOpen,
        buildHourlySlots,
      });

      return res.json({
        message: 'Capacity slots upserted successfully.',
        slotCount: upsertResult.slotCount,
        result: upsertResult.result,
      });
    } catch (err) {
      return res.status(400).json({ error: 'Failed to upsert capacity slots', details: err.message });
    }
  }

  async function listCapacitySlots(req, res) {
    try {
      const { restaurantId } = req.params;
      const from = parseDate(req.query.from);
      const to = parseDate(req.query.to);

      if (!from || !to || to <= from) {
        return res.status(400).json({ error: 'Invalid from/to range.' });
      }

      const slots = await bookingService.listCapacitySlotsInRange({ restaurantId, from, to });
      return res.json(slots);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch capacity slots', details: err.message });
    }
  }

  async function getBookingAvailability(req, res) {
    try {
      // This endpoint returns slot-level availability that already includes policy/window/opening validation.
      const { restaurantId } = req.params;
      const date = parseDateOnly(req.query.date);
      const partySize = Number(req.query.partySize || 2);

      if (!date) {
        return res.status(400).json({ error: 'Invalid date. Expected YYYY-MM-DD.' });
      }

      if (!Number.isInteger(partySize) || partySize < 1) {
        return res.status(400).json({ error: 'partySize must be an integer >= 1.' });
      }

      const today = new Date();
      const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const maxDate = getOneMonthLimitDate();
      const maxDay = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());

      if (date < startOfToday || date > maxDay) {
        return res.status(400).json({
          error: 'Bookings can only be made from today up to one month in advance.',
        });
      }

      const restaurant = await resolveRestaurantFromParam(restaurantId);
      if (!isActiveOrMissing(restaurant)) {
        return res.status(404).json({ error: 'Restaurant not found or inactive.' });
      }

      const openingRule = getRestaurantOpeningRuleForDate(restaurant, date);
      if (!openingRule) {
        return res.json({
          restaurantId,
          restaurantSlug: getRestaurantPublicSlug(restaurant),
          date: req.query.date,
          partySize,
          slotMinutes: restaurant.bookingPolicy?.slotMinutes || 60,
          slots: [],
        });
      }

      const openMinutes = parseClockToMinutes(openingRule.open);
      const closeMinutes = parseClockToMinutes(openingRule.close);
      const slotMinutes = restaurant.bookingPolicy?.slotMinutes || 60;

      if (
        openMinutes === null ||
        closeMinutes === null ||
        closeMinutes <= openMinutes ||
        !Number.isInteger(slotMinutes) ||
        slotMinutes <= 0
      ) {
        return res.status(400).json({ error: 'Invalid opening hours or slot policy.' });
      }

      const slots = [];
      for (let minute = openMinutes; minute + slotMinutes <= closeMinutes; minute += slotMinutes) {
        const slotStart = new Date(
          date.getFullYear(),
          date.getMonth(),
          date.getDate(),
          Math.floor(minute / 60),
          minute % 60,
          0,
          0
        );
        const slotEnd = addMinutes(slotStart, slotMinutes);
        slots.push({ slotStart, slotEnd });
      }

      if (slots.length === 0) {
        return res.json({
          restaurantId,
          restaurantSlug: getRestaurantPublicSlug(restaurant),
          date: req.query.date,
          partySize,
          slotMinutes,
          slots: [],
        });
      }

      const firstSlotStart = slots[0].slotStart;
      const lastSlotEnd = slots[slots.length - 1].slotEnd;
      const capacitySlots = await bookingService.listCapacitySlotsRaw({
        restaurantId,
        from: firstSlotStart,
        to: lastSlotEnd,
      });

      const bySlotStart = capacitySlots.reduce((acc, slot) => {
        acc[String(slot.slotStart.getTime())] = slot;
        return acc;
      }, {});

      const mapped = slots.map(slot => {
        const key = String(slot.slotStart.getTime());
        const existing = bySlotStart[key];

        const maxGuests = existing ? existing.maxGuests : (restaurant.defaultCapacityPerSlot || 0);
        const reservedGuests = existing ? existing.reservedGuests : 0;
        const isOpen = existing ? existing.isOpen : true;
        const availableGuests = Math.max(maxGuests - reservedGuests, 0);

        return {
          slotStart: slot.slotStart,
          slotEnd: slot.slotEnd,
          timeLabel: formatTimeLabel(slot.slotStart),
          maxGuests,
          reservedGuests,
          availableGuests,
          isOpen,
          isAvailable: isOpen && availableGuests >= partySize,
        };
      });

      return res.json({
        restaurantId,
        restaurantSlug: getRestaurantPublicSlug(restaurant),
        date: req.query.date,
        partySize,
        slotMinutes,
        slots: mapped,
      });
    } catch (err) {
      return res.status(500).json({
        error: 'Failed to fetch booking availability',
        details: err.message,
      });
    }
  }

  async function createReservation(req, res) {
    const reservedSlotStarts = [];
    let resolvedRestaurantId = null;
    let validatedPartySize = null;
    try {
      // Reservation write path is intentionally strict: validate first, then atomically reserve each slot.
      const {
        restaurantId,
        restaurantSlug,
        userId = null,
        guestEmail,
        partySize,
        startAt,
        endAt,
        preferences = {},
      } = req.body;

      const start = parseDate(startAt);
      const end = parseDate(endAt);
      const restaurantIdentifier =
        typeof restaurantSlug === 'string' && restaurantSlug.trim()
          ? restaurantSlug.trim()
          : restaurantId;

      if (!restaurantIdentifier || !start || !end || end <= start) {
        return res.status(400).json({ error: 'Missing or invalid reservation time range.' });
      }

      if (!Number.isInteger(partySize) || partySize < 1) {
        return res.status(400).json({ error: 'partySize must be an integer >= 1.' });
      }
      validatedPartySize = partySize;

      if (!isFullHour(start) || !isFullHour(end)) {
        return res.status(400).json({ error: 'Reservation must start and end on full-hour boundaries.' });
      }

      if (!userId) {
        if (typeof guestEmail !== 'string' || !guestEmail.trim()) {
          return res.status(400).json({ error: 'guestEmail is required for non-registered reservations.' });
        }

        if (guestEmail.length > 120 || !EMAIL_PATTERN.test(guestEmail.trim().toLowerCase())) {
          return res.status(400).json({ error: 'Invalid guestEmail format.' });
        }
      }

      const restaurant = await resolveRestaurantFromParam(restaurantIdentifier);
      if (!isActiveOrMissing(restaurant)) {
        return res.status(404).json({ error: 'Restaurant not found or inactive.' });
      }
      resolvedRestaurantId = String(restaurant._id);

      const normalizedPreferences = resolveReservationPreferences(preferences);
      if (!normalizedPreferences.seatingArea) {
        return res.status(400).json({ error: 'Invalid seatingArea preference.' });
      }

      if (!isWithinBookingWindow(start)) {
        return res.status(400).json({
          error: 'Bookings can only be made from now up to one month in advance.',
        });
      }

      if (!isTimeRangeInsideOpeningWindow(restaurant, start, end)) {
        return res.status(400).json({
          error: 'Reservation time must be inside restaurant opening hours.',
        });
      }

      const slotMinutes = restaurant.bookingPolicy?.slotMinutes || 60;
      const reservationDurationMinutes = (end.getTime() - start.getTime()) / (60 * 1000);
      if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) {
        return res.status(400).json({ error: 'Restaurant booking slot policy is invalid.' });
      }

      if (reservationDurationMinutes % slotMinutes !== 0) {
        return res.status(400).json({
          error: 'Reservation duration must align with the restaurant slot length.',
        });
      }

      const slotStarts = buildHourlySlots(start, end);
      if (slotStarts.length === 0) {
        return res.status(400).json({ error: 'Reservation must include at least one slot.' });
      }

      const defaultCapacityPerSlot = Number(restaurant.defaultCapacityPerSlot || 0);

      for (const slotStart of slotStarts) {
        const slotEnd = new Date(slotStart.getTime());
        slotEnd.setUTCHours(slotEnd.getUTCHours() + 1);

        let updated = await bookingService.reserveCapacitySlot({
          restaurantId: restaurant._id,
          slotStart,
          partySize,
        });

        if (!updated) {
          // Try once more after lazy slot creation; if still unavailable, abort and rollback.
          await ensureCapacitySlotExists({
            restaurantId: restaurant._id,
            slotStart,
            slotEnd,
            defaultCapacityPerSlot,
          });

          updated = await bookingService.reserveCapacitySlot({
            restaurantId: restaurant._id,
            slotStart,
            partySize,
          });
        }

        if (!updated) {
          await rollbackCapacity(restaurant._id, reservedSlotStarts, partySize);
          return res.status(409).json({
            error: 'Selected interval is not available for the requested party size.',
            failedSlot: slotStart,
          });
        }

        reservedSlotStarts.push(slotStart);
      }

      const guestReservation = !userId;
      const paymentRequired = guestReservation
        ? restaurant.bookingPolicy.guestPrepaymentRequired
        : restaurant.bookingPolicy.registeredPrepaymentRequired;

      const reservation = await bookingService.createReservation({
        restaurantId: restaurant._id,
        userId,
        guestContact: guestReservation ? { email: guestEmail.trim().toLowerCase() } : null,
        partySize,
        startAt: start,
        endAt: end,
        slotStarts,
        status: paymentRequired ? 'pending_payment' : 'confirmed',
        paymentRequired,
        paymentStatus: paymentRequired ? 'pending' : 'not_required',
        preferences: {
          seatingArea: normalizedPreferences.seatingArea,
          specialOccasion: normalizedPreferences.specialOccasion,
          notes: normalizedPreferences.notes,
        },
      });

      return res.status(201).json(reservation);
    } catch (err) {
      // Roll back any already reserved slots when write flow fails part-way.
      if (reservedSlotStarts.length > 0 && resolvedRestaurantId && Number.isInteger(validatedPartySize)) {
        await rollbackCapacity(resolvedRestaurantId, reservedSlotStarts, validatedPartySize);
      }
      return res.status(400).json({ error: 'Failed to create reservation', details: err.message });
    }
  }

  async function cancelReservation(req, res) {
    try {
      const { reservationId } = req.params;
      const { reason = '' } = req.body;
      const reservation = await bookingService.findReservationById(reservationId);

      if (!reservation) {
        return res.status(404).json({ error: 'Reservation not found.' });
      }

      if (reservation.status === 'cancelled') {
        return res.status(400).json({ error: 'Reservation is already cancelled.' });
      }

      for (const slotStart of reservation.slotStarts) {
        await bookingService.releaseReservationSlot({
          restaurantId: reservation.restaurantId,
          slotStart,
          partySize: reservation.partySize,
        });
      }

      reservation.status = 'cancelled';
      reservation.cancelledAt = new Date();
      reservation.cancelReason = reason;
      await bookingService.saveReservation(reservation);

      return res.json(reservation);
    } catch (err) {
      return res.status(400).json({ error: 'Failed to cancel reservation', details: err.message });
    }
  }

  async function listMyReservations(req, res) {
    try {
      const userId = req.auth?.userId;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ error: 'Érvénytelen felhasználó azonosító.' });
      }

      const reservations = await bookingService.listReservationsForUser({ userId });
      const items = reservations.map((reservation) => {
        const restaurant = reservation.restaurantId && typeof reservation.restaurantId === 'object'
          ? reservation.restaurantId
          : null;

        return {
          id: String(reservation._id),
          restaurant: restaurant
            ? {
              name: restaurant.name || 'Ismeretlen étterem',
              slug: typeof restaurant.slug === 'string' ? restaurant.slug : '',
              location: restaurant.location || null,
            }
            : null,
          partySize: reservation.partySize,
          startAt: reservation.startAt,
          endAt: reservation.endAt,
          status: reservation.status,
          paymentRequired: Boolean(reservation.paymentRequired),
          paymentStatus: reservation.paymentStatus,
          preferences: reservation.preferences || null,
          cancelledAt: reservation.cancelledAt || null,
          cancelReason: typeof reservation.cancelReason === 'string' ? reservation.cancelReason : '',
          createdAt: reservation.createdAt,
        };
      });

      return res.json({ items });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a foglalásokat.', details: err.message });
    }
  }

  return {
    upsertCapacitySlotsBulk,
    listCapacitySlots,
    getBookingAvailability,
    createReservation,
    cancelReservation,
    listMyReservations,
  };
}

module.exports = { createBookingController };
