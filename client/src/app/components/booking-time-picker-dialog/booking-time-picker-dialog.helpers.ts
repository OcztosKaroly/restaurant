import {
  BookingAvailabilitySlot,
  HourlyBarItem,
  ToOption,
} from './booking-time-picker-dialog.types';

export function parseDateValue(value: unknown): Date | null {
  const parsed = value instanceof Date ? new Date(value) : new Date(String(value || ''));
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

export function serializeDateForApi(value: unknown): string {
  const date = parseDateValue(value);
  if (!date) {
    return '';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildMinBookingDate(): Date {
  const minDate = new Date();
  minDate.setHours(0, 0, 0, 0);
  minDate.setDate(minDate.getDate() + 1);
  return minDate;
}

export function buildMaxBookingDate(): Date {
  const maxDate = new Date();
  maxDate.setHours(0, 0, 0, 0);
  maxDate.setMonth(maxDate.getMonth() + 1);
  return maxDate;
}

export function normalizeToBookingDateRange(value: unknown, minDate: Date, maxDate: Date): Date {
  const parsed = parseDateValue(value);
  if (!parsed || isBeforeMinimumBookingDate(parsed, minDate)) {
    return new Date(minDate.getTime());
  }

  if (isAfterMaximumBookingDate(parsed, maxDate)) {
    return new Date(maxDate.getTime());
  }

  return parsed;
}

export function isBeforeMinimumBookingDate(date: Date, minDate: Date): boolean {
  return date.getTime() < minDate.getTime();
}

export function isAfterMaximumBookingDate(date: Date, maxDate: Date): boolean {
  return date.getTime() > maxDate.getTime();
}

export function getBookingDateRangeMessage(date: Date | null, maxDate: Date): string {
  if (!date) {
    return 'Érvénytelen dátum. Válassz holnaptól.';
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (date.getTime() === today.getTime()) {
    return 'A mai napra már nem lehet foglalni. Válassz holnaptól.';
  }

  if (date.getTime() < today.getTime()) {
    return 'Korábbi napra nem lehet foglalni. Válassz holnaptól.';
  }

  if (isAfterMaximumBookingDate(date, maxDate)) {
    return 'Legfeljebb 1 hónappal előre lehet foglalni.';
  }

  return '';
}

export function extractIsoClock(isoLike: string): string {
  const match = isoLike.match(/T(\d{2}:\d{2})/);
  if (match?.[1]) {
    return match[1];
  }

  const fallback = new Date(isoLike);
  if (Number.isNaN(fallback.getTime())) {
    return '';
  }

  return `${String(fallback.getUTCHours()).padStart(2, '0')}:${String(fallback.getUTCMinutes()).padStart(2, '0')}`;
}

export function buildHourBar(slots: BookingAvailabilitySlot[], partySize: number): HourlyBarItem[] {
  const byLabel = new Map(slots.map(slot => [slot.timeLabel, slot]));
  const result: HourlyBarItem[] = [];

  for (let hour = 0; hour <= 23; hour += 1) {
    const label = `${String(hour).padStart(2, '0')}:00`;
    const slot = byLabel.get(label);

    if (!slot || !slot.isOpen) {
      result.push({ label, availableGuests: 0, colorClass: 'closed' });
      continue;
    }

    if (slot.availableGuests <= 0) {
      result.push({ label, availableGuests: 0, colorClass: 'full' });
      continue;
    }

    if (slot.availableGuests < partySize) {
      result.push({ label, availableGuests: slot.availableGuests, colorClass: 'limited' });
      continue;
    }

    result.push({ label, availableGuests: slot.availableGuests, colorClass: 'free' });
  }

  return result;
}

export function buildToOptions(
  availabilitySlots: BookingAvailabilitySlot[],
  fromIso: unknown,
  partySize: number
): ToOption[] {
  if (typeof fromIso !== 'string' || !fromIso) {
    return [];
  }

  const fromIndex = availabilitySlots.findIndex(slot => slot.slotStart === fromIso);
  if (fromIndex < 0) {
    return [];
  }

  const newOptions: ToOption[] = [];
  for (let index = fromIndex; index < availabilitySlots.length; index += 1) {
    const slot = availabilitySlots[index];
    if (!slot.isOpen || slot.availableGuests < partySize) {
      break;
    }

    newOptions.push({
      label: extractIsoClock(slot.slotEnd),
      iso: slot.slotEnd,
    });
  }

  return newOptions;
}
