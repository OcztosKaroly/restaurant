const DEFAULT_DISH_PAGE_SIZE = 8;
const DEFAULT_RESTAURANT_PAGE_SIZE = 9;
const DEFAULT_MENU_ITEM_PAGE_SIZE = 6;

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
  const targetDay = (date.getDay() + 6) % 7;
  return weekly.find(rule => rule.day === targetDay) || null;
}

function isTimeRangeInsideOpeningWindow(restaurant, startAt, endAt) {
  // Opening-hours validation is server-side to prevent client bypass.
  const openingRule = getRestaurantOpeningRuleForDate(restaurant, startAt);
  if (!openingRule) {
    return false;
  }

  const openMinutes = parseClockToMinutes(openingRule.open);
  const closeMinutes = parseClockToMinutes(openingRule.close);
  const effectiveCloseMinutes = openingRule.close === '00:00' ? 24 * 60 : closeMinutes;
  if (openMinutes === null || closeMinutes === null || effectiveCloseMinutes <= openMinutes) {
    return false;
  }

  const startDayStart = new Date(startAt.getFullYear(), startAt.getMonth(), startAt.getDate());
  const endDayStart = new Date(endAt.getFullYear(), endAt.getMonth(), endAt.getDate());
  const dayDiff = Math.round((endDayStart.getTime() - startDayStart.getTime()) / (24 * 60 * 60 * 1000));
  if (dayDiff < 0 || dayDiff > 1) {
    return false;
  }

  if (dayDiff === 1 && effectiveCloseMinutes < 24 * 60) {
    return false;
  }

  const startMinutes = (startAt.getHours() * 60) + startAt.getMinutes();
  const endMinutes = (dayDiff * 24 * 60) + (endAt.getHours() * 60) + endAt.getMinutes();

  return startMinutes >= openMinutes && endMinutes <= effectiveCloseMinutes;
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + (minutes * 60 * 1000));
}

function formatLocalDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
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

  function mapRestaurantToPublicDto(restaurant) {
    let imageUrl = typeof restaurant.imageUrl === 'string' ? restaurant.imageUrl : '';
    
    // Convert relative image paths to absolute URLs for client-side loading
    if (imageUrl && imageUrl.startsWith('/')) {
      imageUrl = `http://localhost:3000${imageUrl}`;
    }
    
    return {
      id: String(restaurant._id),
      name: restaurant.name,
      location: restaurant.location,
      imageUrl,
      services: Array.isArray(restaurant.services) ? restaurant.services : [],
      openingHoursWeekly: Array.isArray(restaurant.openingHoursWeekly) ? restaurant.openingHoursWeekly : [],
      defaultCapacityPerSlot: restaurant.defaultCapacityPerSlot,
      isActive: restaurant.isActive,
    };
  }

  async function resolveRestaurantFromParam(paramValue) {
    if (typeof paramValue !== 'string' || !paramValue.trim()) {
      return null;
    }

    const raw = paramValue.trim();
    if (!mongoose.Types.ObjectId.isValid(raw)) {
      return null;
    }

    const byId = await Restaurant.findById(raw);
    return isActiveOrMissing(byId) ? byId : null;
  }

  return {
    isActiveOrMissing,
    mapRestaurantToPublicDto,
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
  formatLocalDateTime,
  formatTimeLabel,
  isFullHour,
  buildHourlySlots,
  createRestaurantPublicHelpers,
  createCapacityHelpers,
};
