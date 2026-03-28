import { Injectable } from '@angular/core';
import { MatDateFormats, NativeDateAdapter } from '@angular/material/core';

export const HU_YMD_DATE_FORMATS: MatDateFormats = {
  parse: {
    dateInput: 'input',
    timeInput: 'HH:mm',
  },
  display: {
    dateInput: 'input',
    monthLabel: 'shortMonth',
    monthYearLabel: { year: 'numeric', month: 'long' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
    timeInput: 'HH:mm',
    timeOptionLabel: 'HH:mm',
  },
};

@Injectable()
export class HuYmdDateAdapter extends NativeDateAdapter {
  override getFirstDayOfWeek(): number {
    return 1;
  }

  override parse(value: unknown): Date | null {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) {
        return null;
      }

      const normalized = trimmed.replace(/\./g, '-');
      const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (match) {
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const parsed = new Date(year, month - 1, day);
        if (
          parsed.getFullYear() === year &&
          parsed.getMonth() === month - 1 &&
          parsed.getDate() === day
        ) {
          return parsed;
        }
        return null;
      }
    }

    const fallback = new Date(String(value || ''));
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }

  override format(date: Date, displayFormat: Object): string {
    if (displayFormat === 'input') {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    return super.format(date, displayFormat);
  }
}
