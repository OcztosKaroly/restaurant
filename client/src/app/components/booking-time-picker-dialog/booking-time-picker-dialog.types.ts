export interface BookingAvailabilitySlot {
  slotStart: string;
  slotEnd: string;
  timeLabel: string;
  maxGuests: number;
  reservedGuests: number;
  availableGuests: number;
  isOpen: boolean;
  isAvailable: boolean;
}

export interface BookingAvailabilityResponse {
  restaurantSlug: string;
  date: string;
  partySize: number;
  slotMinutes: number;
  slots: BookingAvailabilitySlot[];
}

export type HourlyBarColorClass = 'closed' | 'full' | 'limited' | 'free';

export interface HourlyBarItem {
  label: string;
  availableGuests: number;
  colorClass: HourlyBarColorClass;
}

export interface ToOption {
  label: string;
  iso: string;
}

export interface BookingTimePickerDialogData {
  restaurantSlug: string;
  restaurantName: string;
  initialDate: Date | null;
  initialPartySize: number;
  maxPartySize: number;
}

export interface BookingTimePickerDialogResult {
  date: Date;
  partySize: number;
  startAt: string;
  endAt: string;
  startLabel: string;
  endLabel: string;
}
