const DEFAULT_DISH_PAGE_SIZE = 8;
const DEFAULT_RESTAURANT_PAGE_SIZE = 9;
const DEFAULT_MENU_ITEM_PAGE_SIZE = 6;
const { toPublicSlug } = require('../utils/slug.util');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s\-()]{7,25}$/;
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const ALLOWED_SEATING_AREAS = new Set(['indoor', 'outdoor', 'window', 'quiet', 'any']);
const ACTIVE_OR_MISSING_QUERY = { $or: [{ isActive: true }, { isActive: { $exists: false } }] };

function parsePaginationParam(value, fallback, min = 0, max = 100) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return null;
  }

  return parsed;
}

function parseDate(input) {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

function cleanText(value, maxLength = 300) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

function resolveReservationPreferences(rawPreferences) {
  // Normalize and hard-limit free-text fields to keep reservation payload safe and consistent.
  const preferences = rawPreferences && typeof rawPreferences === 'object' ? rawPreferences : {};
  const seatingAreaCandidate = cleanText(preferences.seatingArea || 'any', 32).toLowerCase();
  const seatingArea = ALLOWED_SEATING_AREAS.has(seatingAreaCandidate) ? seatingAreaCandidate : null;

  return {
    seatingArea,
    specialOccasion: cleanText(preferences.specialOccasion, 80),
    notes: cleanText(preferences.notes, 800),
  };
}

function parseDateOnly(input) {
  if (typeof input !== 'string') {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

function parseClockToMinutes(clockValue) {
  if (typeof clockValue !== 'string') {
    return null;
  }

  const match = /^(\d{2}):(\d{2})$/.exec(clockValue.trim());
  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return (hours * 60) + minutes;
}

function getOneMonthLimitDate() {
  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() + 1);
  return maxDate;
}

function isWithinBookingWindow(startAt) {
  // Booking horizon is intentionally limited to now..+1 month on server side (authoritative rule).
  const now = new Date();
  const maxDate = getOneMonthLimitDate();
  return startAt >= now && startAt <= maxDate;
}

function getRestaurantOpeningRuleForDate(restaurant, date) {
  const weekly = Array.isArray(restaurant.openingHoursWeekly) ? restaurant.openingHoursWeekly : [];
  const targetDay = date.getDay();
  return weekly.find(rule => rule.day === targetDay) || null;
}

function isTimeRangeInsideOpeningWindow(restaurant, startAt, endAt) {
  // Opening-hours validation is server-side to prevent client bypass.
  const openingRule = getRestaurantOpeningRuleForDate(restaurant, startAt);
  if (!openingRule) {
    return false;
  }

  if (startAt.getFullYear() !== endAt.getFullYear() ||
      startAt.getMonth() !== endAt.getMonth() ||
      startAt.getDate() !== endAt.getDate()) {
    return false;
  }

  const openMinutes = parseClockToMinutes(openingRule.open);
  const closeMinutes = parseClockToMinutes(openingRule.close);
  if (openMinutes === null || closeMinutes === null || closeMinutes <= openMinutes) {
    return false;
  }

  const startMinutes = (startAt.getHours() * 60) + startAt.getMinutes();
  const endMinutes = (endAt.getHours() * 60) + endAt.getMinutes();

  return startMinutes >= openMinutes && endMinutes <= closeMinutes;
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + (minutes * 60 * 1000));
}

function formatTimeLabel(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function isFullHour(date) {
  return date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0 && date.getUTCMilliseconds() === 0;
}

function buildHourlySlots(startAt, endAt) {
  const slots = [];
  const current = new Date(startAt.getTime());
  while (current < endAt) {
    slots.push(new Date(current.getTime()));
    current.setUTCHours(current.getUTCHours() + 1);
  }
  return slots;
}

function createRestaurantPublicHelpers({ Restaurant, mongoose }) {
  function isActiveOrMissing(record) {
    return Boolean(record) && record.isActive !== false;
  }

  function getRestaurantPublicSlug(restaurant) {
    if (restaurant && typeof restaurant.slug === 'string' && restaurant.slug.trim()) {
      return restaurant.slug.trim().toLowerCase();
    }

    const fromName = toPublicSlug(restaurant?.name);
    if (fromName) {
      return fromName;
    }

    return restaurant && restaurant._id ? String(restaurant._id) : '';
  }

  function mapRestaurantToPublicDto(restaurant) {
    return {
      name: restaurant.name,
      slug: getRestaurantPublicSlug(restaurant),
      location: restaurant.location,
      timezone: restaurant.timezone,
      services: Array.isArray(restaurant.services) ? restaurant.services : [],
      openingHoursWeekly: Array.isArray(restaurant.openingHoursWeekly) ? restaurant.openingHoursWeekly : [],
      defaultCapacityPerSlot: restaurant.defaultCapacityPerSlot,
      bookingPolicy: restaurant.bookingPolicy,
      isActive: restaurant.isActive,
    };
  }

  async function findRestaurantByPublicIdentifier(identifier) {
    if (typeof identifier !== 'string' || !identifier.trim()) {
      return null;
    }

    const normalized = identifier.trim().toLowerCase();

    const bySlug = await Restaurant.findOne({
      ...ACTIVE_OR_MISSING_QUERY,
      slug: normalized,
    });
    if (bySlug) {
      return bySlug;
    }

    const candidates = await Restaurant.find(ACTIVE_OR_MISSING_QUERY);
    return candidates.find(candidate => {
      const asObject = typeof candidate.toObject === 'function' ? candidate.toObject() : candidate;
      return getRestaurantPublicSlug(asObject) === normalized;
    }) || null;
  }

  async function resolveRestaurantFromParam(paramValue) {
    if (typeof paramValue !== 'string' || !paramValue.trim()) {
      return null;
    }

    const raw = paramValue.trim();
    if (mongoose.Types.ObjectId.isValid(raw)) {
      const byId = await Restaurant.findById(raw);
      if (isActiveOrMissing(byId)) {
        return byId;
      }
    }

    return findRestaurantByPublicIdentifier(raw);
  }

  return {
    isActiveOrMissing,
    getRestaurantPublicSlug,
    mapRestaurantToPublicDto,
    findRestaurantByPublicIdentifier,
    resolveRestaurantFromParam,
  };
}

function createCapacityHelpers({ CapacitySlot }) {
  async function ensureCapacitySlotExists({ restaurantId, slotStart, slotEnd, defaultCapacityPerSlot }) {
    // Lazy-create capacity slots from restaurant defaults so admins do not need full pre-generation.
    await CapacitySlot.updateOne(
      { restaurantId, slotStart },
      {
        $setOnInsert: {
          slotEnd,
          maxGuests: Math.max(defaultCapacityPerSlot, 0),
          reservedGuests: 0,
          isOpen: true,
        },
      },
      { upsert: true }
    );
  }

  async function rollbackCapacity(restaurantId, slotStarts, partySize) {
    // Best-effort rollback used when reservation creation fails after partial slot increments.
    for (const slotStart of slotStarts) {
      await CapacitySlot.updateOne(
        {
          restaurantId,
          slotStart,
        },
        {
          $inc: { reservedGuests: -partySize },
        }
      );
    }
  }

  return {
    ensureCapacitySlotExists,
    rollbackCapacity,
  };
}

module.exports = {
  DEFAULT_DISH_PAGE_SIZE,
  DEFAULT_RESTAURANT_PAGE_SIZE,
  DEFAULT_MENU_ITEM_PAGE_SIZE,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PASSWORD_PATTERN,
  ACTIVE_OR_MISSING_QUERY,
  parsePaginationParam,
  parseDate,
  cleanText,
  resolveReservationPreferences,
  parseDateOnly,
  parseClockToMinutes,
  getOneMonthLimitDate,
  isWithinBookingWindow,
  getRestaurantOpeningRuleForDate,
  isTimeRangeInsideOpeningWindow,
  addMinutes,
  formatTimeLabel,
  isFullHour,
  buildHourlySlots,
  createRestaurantPublicHelpers,
  createCapacityHelpers,
};
