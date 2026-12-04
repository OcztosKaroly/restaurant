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
}) {
  const BOOKING_SLOT_MINUTES = 60;

  function serializeDateTime(value) {
    return formatLocalDateTime(value);
  }

  function mapReservationToPublicDto(reservation) {
    return {
      id: String(reservation._id),
      restaurantId: String(reservation.restaurantId),
      userId: reservation.userId || null,
      guestContact: null,
      contactSnapshot: reservation.contact || null,
      partySize: reservation.partySize,
      startAt: serializeDateTime(reservation.startAt),
      endAt: serializeDateTime(reservation.endAt),
      status: reservation.status,
      preferences: reservation.preferences || null,
      cancelledAt: reservation.cancelledAt ? serializeDateTime(reservation.cancelledAt) : null,
      cancelReason: typeof reservation.cancelReason === 'string' ? reservation.cancelReason : '',
      createdAt: serializeDateTime(reservation.createdAt),
      updatedAt: serializeDateTime(reservation.updatedAt),
    };
  }

  function mapReservationToListItem(reservation) {
    const restaurant = reservation.restaurantId && typeof reservation.restaurantId === 'object'
      ? reservation.restaurantId
      : null;

    return {
      id: String(reservation._id),
      restaurant: restaurant
        ? {
          id: String(restaurant._id),
          name: restaurant.name || 'Ismeretlen étterem',
          location: restaurant.location || null,
        }
        : null,
      partySize: reservation.partySize,
      startAt: serializeDateTime(reservation.startAt),
      endAt: serializeDateTime(reservation.endAt),
      status: reservation.status,
      contactSnapshot: reservation.contact || null,
      preferences: reservation.preferences || null,
      cancelledAt: reservation.cancelledAt ? serializeDateTime(reservation.cancelledAt) : null,
      cancelReason: typeof reservation.cancelReason === 'string' ? reservation.cancelReason : '',
      createdAt: serializeDateTime(reservation.createdAt),
    };
  }

  function isReservationClosed(reservation) {
    return reservation.status === 'cancelled' || reservation.status === 'completed' || reservation.status === 'no_show';
  }

  async function upsertCapacitySlotsBulk(req, res) {
    try {
      const { restaurantId } = req.params;
      const { startAt, endAt, isOpen = true } = req.body;
      const start = parseDate(startAt);
      const end = parseDate(endAt);

      if (!start || !end || end <= start) {
        return res.status(400).json({ error: 'Invalid startAt/endAt range.' });
      }

      if (!isFullHour(start) || !isFullHour(end)) {
        return res.status(400).json({ error: 'Slots must use full-hour boundaries.' });
      }

      const restaurant = await resolveRestaurantFromParam(restaurantId);
      if (!isActiveOrMissing(restaurant)) {
        return res.status(404).json({ error: 'Restaurant not found or inactive.' });
      }

      const maxGuests = Number(restaurant.defaultCapacityPerSlot || 0);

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
      return res.json(slots.map(slot => ({
        ...slot,
        slotStart: serializeDateTime(slot.slotStart),
        slotEnd: serializeDateTime(slot.slotEnd),
      })));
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
          restaurantId: String(restaurant._id),
          date: req.query.date,
          partySize,
          slotMinutes: BOOKING_SLOT_MINUTES,
          slots: [],
        });
      }

      const openMinutes = parseClockToMinutes(openingRule.open);
      const closeMinutes = parseClockToMinutes(openingRule.close);
      const effectiveCloseMinutes = openingRule.close === '00:00' ? 24 * 60 : closeMinutes;
      const slotMinutes = BOOKING_SLOT_MINUTES;

      if (
        openMinutes === null ||
        closeMinutes === null ||
        effectiveCloseMinutes <= openMinutes
      ) {
        return res.status(400).json({ error: 'Invalid opening hours or slot policy.' });
      }

      const slots = [];
      for (let minute = openMinutes; minute + slotMinutes <= effectiveCloseMinutes; minute += slotMinutes) {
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
          restaurantId: String(restaurant._id),
          date: req.query.date,
          partySize,
          slotMinutes,
          slots: [],
        });
      }

      const firstSlotStart = slots[0].slotStart;
      const lastSlotEnd = slots[slots.length - 1].slotEnd;
      const capacitySlots = await bookingService.listCapacitySlotsRaw({
        restaurantId: restaurant._id,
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

        const maxGuests = existing
          ? Number(existing.maxGuests || 0)
          : Number(restaurant.defaultCapacityPerSlot || 0);
        const reservedGuests = existing ? Number(existing.reservedGuests || 0) : 0;
        const isOpen = existing ? existing.isOpen !== false : true;
        const availableGuests = Math.max(maxGuests - reservedGuests, 0);

        return {
          slotStart: serializeDateTime(slot.slotStart),
          slotEnd: serializeDateTime(slot.slotEnd),
          timeLabel: formatTimeLabel(slot.slotStart),
          maxGuests,
          reservedGuests,
          availableGuests,
          isOpen,
          isAvailable: isOpen && availableGuests >= partySize,
        };
      });

      return res.json({
        restaurantId: String(restaurant._id),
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
        customerLastName,
        customerFirstName,
        customerEmail,
        customerPhone,
        partySize,
        startAt,
        endAt,
        preferences = {},
      } = req.body;

      const start = parseDate(startAt);
      const end = parseDate(endAt);
      const restaurantIdentifier = typeof restaurantId === 'string' ? restaurantId.trim() : '';

      if (!restaurantIdentifier || !start || !end || end <= start) {
        return res.status(400).json({ error: 'Missing or invalid reservation time range.' });
      }

      const authenticatedUserId =
        req.auth?.role === 'user' && mongoose.Types.ObjectId.isValid(req.auth?.userId)
          ? req.auth.userId
          : null;

      if (!Number.isInteger(partySize) || partySize < 1) {
        return res.status(400).json({ error: 'partySize must be an integer >= 1.' });
      }
      validatedPartySize = partySize;

      const normalizedCustomerLastName = typeof customerLastName === 'string' ? customerLastName.trim() : '';
      const normalizedCustomerFirstName = typeof customerFirstName === 'string' ? customerFirstName.trim() : '';
      const normalizedCustomerEmail = typeof customerEmail === 'string'
        ? customerEmail.trim().toLowerCase()
        : '';
      const normalizedCustomerPhone = typeof customerPhone === 'string' ? customerPhone.trim() : '';

      if (normalizedCustomerLastName.length < 2 || normalizedCustomerLastName.length > 60) {
        return res.status(400).json({ error: 'customerLastName must be between 2 and 60 characters.' });
      }

      if (normalizedCustomerFirstName.length < 2 || normalizedCustomerFirstName.length > 60) {
        return res.status(400).json({ error: 'customerFirstName must be between 2 and 60 characters.' });
      }

      if (!EMAIL_PATTERN.test(normalizedCustomerEmail)) {
        return res.status(400).json({ error: 'Invalid customerEmail format.' });
      }

      if (!PHONE_PATTERN.test(normalizedCustomerPhone)) {
        return res.status(400).json({ error: 'Invalid customerPhone format.' });
      }

      if (!isFullHour(start) || !isFullHour(end)) {
        return res.status(400).json({ error: 'Reservation must start and end on full-hour boundaries.' });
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

      const slotMinutes = BOOKING_SLOT_MINUTES;
      const reservationDurationMinutes = (end.getTime() - start.getTime()) / (60 * 1000);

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
            failedSlot: serializeDateTime(slotStart),
          });
        }

        reservedSlotStarts.push(slotStart);
      }

      const reservation = await bookingService.createReservation({
        restaurantId: restaurant._id,
        userId: authenticatedUserId,
        contact: {
          lastName: normalizedCustomerLastName,
          firstName: normalizedCustomerFirstName,
          email: normalizedCustomerEmail,
          phone: normalizedCustomerPhone,
        },
        partySize,
        startAt: start,
        endAt: end,
        status: 'active',
        preferences: {
          seatingArea: normalizedPreferences.seatingArea,
          specialOccasion: normalizedPreferences.specialOccasion,
          notes: normalizedPreferences.notes,
        },
      });

      return res.status(201).json(mapReservationToPublicDto(reservation));
    } catch (err) {
      // Roll back any already reserved slots when write flow fails part-way.
      if (reservedSlotStarts.length > 0 && resolvedRestaurantId && Number.isInteger(validatedPartySize)) {
        await rollbackCapacity(resolvedRestaurantId, reservedSlotStarts, validatedPartySize);
      }
      res.locals.observabilityOutcome = 'error';
      return res.status(400).json({ error: 'Failed to create reservation', details: err.message });
    }
  }

  async function cancelReservation(req, res) {
    try {
      const { reservationId } = req.params;
      const { reason = '' } = req.body;
      const providedPassword = typeof req.body?.password === 'string' ? req.body.password : '';
      const currentUserId = req.auth?.userId;
      const reservation = await bookingService.findReservationById(reservationId);

      if (!reservation) {
        return res.status(404).json({ error: 'Reservation not found.' });
      }

      if (!currentUserId || !reservation.userId || String(reservation.userId) !== String(currentUserId)) {
        return res.status(403).json({ error: 'Nincs jogosultság ehhez a foglaláshoz.' });
      }

      // Require account password to confirm cancellation
      if (typeof verifyUserPassword === 'function') {
        if (!providedPassword) {
          return res.status(400).json({ error: 'A jelszó megadása kötelező a visszamondáshoz.' });
        }

        const isPasswordValid = await verifyUserPassword(currentUserId, providedPassword);
        if (!isPasswordValid) {
          return res.status(401).json({ error: 'Hibás jelszó.' });
        }
      }

      if (reservation.status !== 'active') {
        return res.status(400).json({ error: 'Csak aktív foglalás mondható le.' });
      }

      const releaseSlotStarts = buildHourlySlots(new Date(reservation.startAt), new Date(reservation.endAt));
      for (const slotStart of releaseSlotStarts) {
        await bookingService.releaseReservationSlot({
          restaurantId: reservation.restaurantId,
          slotStart,
          partySize: reservation.partySize,
        });
      }

      reservation.status = 'cancelled';
      reservation.cancelledAt = new Date();
      reservation.cancelReason = typeof reason === 'string' ? reason.trim().slice(0, 400) : '';
      await bookingService.saveReservation(reservation);

      return res.json(mapReservationToPublicDto(reservation));
    } catch (err) {
      res.locals.observabilityOutcome = 'error';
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
      const items = reservations.map(mapReservationToListItem);

      return res.json({ items });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a foglalásokat.', details: err.message });
    }
  }

  async function lookupGuestActiveReservation(req, res) {
    try {
      const lastName = typeof req.query.lastName === 'string' ? req.query.lastName.trim() : '';
      const firstName = typeof req.query.firstName === 'string' ? req.query.firstName.trim() : '';
      const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
      const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';

      if (lastName.length < 2 || lastName.length > 60) {
        return res.status(400).json({ error: 'customerLastName must be between 2 and 60 characters.' });
      }

      if (firstName.length < 2 || firstName.length > 60) {
        return res.status(400).json({ error: 'customerFirstName must be between 2 and 60 characters.' });
      }

      if (!EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ error: 'Invalid customerEmail format.' });
      }

      if (!PHONE_PATTERN.test(phone)) {
        return res.status(400).json({ error: 'Invalid customerPhone format.' });
      }

      const reservations = await bookingService.findGuestReservations({
        lastName,
        firstName,
        email,
        phone,
      });

      if (!Array.isArray(reservations) || reservations.length === 0) {
        return res.status(404).json({
          error: 'Nincs a megadott adatokhoz tartozó foglalás.',
        });
      }

      return res.json({ items: reservations.map(mapReservationToListItem) });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült lekérni az aktív foglalást.', details: err.message });
    }
  }

  return {
    upsertCapacitySlotsBulk,
    listCapacitySlots,
    getBookingAvailability,
    createReservation,
    cancelReservation,
    listMyReservations,
    lookupGuestActiveReservation,
  };
}

module.exports = { createBookingController };
