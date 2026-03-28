import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
  MatNativeDateModule,
} from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { HU_YMD_DATE_FORMATS, HuYmdDateAdapter } from './booking-time-picker-dialog.date-adapter';
import {
  buildHourBar,
  buildMaxBookingDate,
  buildMinBookingDate,
  buildToOptions,
  extractIsoClock,
  getBookingDateRangeMessage,
  normalizeToBookingDateRange,
  parseDateValue,
  serializeDateForApi,
} from './booking-time-picker-dialog.helpers';
import {
  BookingAvailabilityResponse,
  BookingAvailabilitySlot,
  BookingTimePickerDialogData,
  BookingTimePickerDialogResult,
  HourlyBarItem,
  ToOption,
} from './booking-time-picker-dialog.types';

@Component({
  selector: 'app-booking-time-picker-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'hu-HU' },
    { provide: DateAdapter, useClass: HuYmdDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: HU_YMD_DATE_FORMATS },
  ],
  templateUrl: './booking-time-picker-dialog.component.html',
  styleUrl: './booking-time-picker-dialog.component.scss',
})
export class BookingTimePickerDialogComponent implements OnInit {
  readonly guestCounts: number[];
  readonly pickerForm;
  readonly minBookingDate: Date;
  readonly maxBookingDate: Date;

  availabilitySlots: BookingAvailabilitySlot[] = [];
  startOptions: BookingAvailabilitySlot[] = [];
  hourBar: HourlyBarItem[] = [];
  toOptions: ToOption[] = [];

  isLoading = false;
  loadError = '';
  intervalError = '';
  private pendingResetTo = false;
  private availabilityRequestId = 0;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly dialogRef: MatDialogRef<BookingTimePickerDialogComponent, BookingTimePickerDialogResult>,
    private readonly cdr: ChangeDetectorRef,
    @Inject(MAT_DIALOG_DATA) public readonly data: BookingTimePickerDialogData
  ) {
    this.minBookingDate = buildMinBookingDate();
    this.maxBookingDate = buildMaxBookingDate();
    this.guestCounts = Array.from({ length: this.data.maxPartySize }, (_, idx) => idx + 1);
    const initialPartySize = Number.isInteger(this.data.initialPartySize) && this.data.initialPartySize > 0
      ? this.data.initialPartySize
      : 1;
    const initialDate = normalizeToBookingDateRange(this.data.initialDate, this.minBookingDate, this.maxBookingDate);
    this.pickerForm = this.formBuilder.group({
      date: [initialDate, [Validators.required]],
      partySize: [
        initialPartySize,
        [Validators.required, Validators.min(1), Validators.max(this.data.maxPartySize)],
      ],
      from: ['', [Validators.required]],
      to: ['', [Validators.required]],
    });
    this.hourBar = buildHourBar([], initialPartySize);

    this.setupFormSubscriptions();
  }

  private setupFormSubscriptions() {
    this.pickerForm.get('date')?.valueChanges.subscribe(() => {
      this.resetIntervalSelection();
      this.scheduleAvailabilityReload();
    });

    this.pickerForm.get('partySize')?.valueChanges.subscribe(() => {
      this.resetIntervalSelection();
      this.scheduleAvailabilityReload();
    });

    this.pickerForm.get('from')?.valueChanges.subscribe(() => {
      queueMicrotask(() => {
        this.updateToOptions();
      });
    });
  }

  private resetIntervalSelection() {
    this.pickerForm.patchValue({ from: '', to: '' }, { emitEvent: false });
  }

  private scheduleAvailabilityReload() {
    queueMicrotask(() => {
      void this.loadAvailability();
    });
  }

  ngOnInit() {
    // Start initial loading in the next macrotask to avoid dev-mode expression-changed checks.
    setTimeout(() => {
      void this.loadAvailability();
    }, 0);
  }

  close() {
    this.dialogRef.close();
  }

  async loadAvailability() {
    const dateValue = this.pickerForm.get('date')?.value;
    const selectedDate = parseDateValue(dateValue);
    const partySize = Number(this.pickerForm.get('partySize')?.value);
    const normalizedPartySize = Number.isInteger(partySize) && partySize > 0 ? partySize : 1;
    const requestId = ++this.availabilityRequestId;

    this.beginAvailabilityLoad();

    if (!Number.isInteger(partySize) || partySize < 1) {
      this.applyUnavailableAvailability(normalizedPartySize);
      this.finishAvailabilityLoad();
      return;
    }

    const dateRangeMessage = getBookingDateRangeMessage(selectedDate, this.maxBookingDate);
    if (dateRangeMessage) {
      this.applyUnavailableAvailability(normalizedPartySize, dateRangeMessage);
      this.finishAvailabilityLoad();
      return;
    }

    const date = serializeDateForApi(selectedDate);

    try {
      const availability = await this.fetchAvailability(date, partySize);

      if (requestId !== this.availabilityRequestId) {
        return;
      }

      this.applyLoadedAvailability(availability.slots, partySize);
      this.finishAvailabilityLoad(true);
    } catch (error) {
      if (requestId !== this.availabilityRequestId) {
        return;
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Nem sikerült betölteni a napi idősávokat.';

      this.applyUnavailableAvailability(normalizedPartySize, errorMessage);
      this.finishAvailabilityLoad(true);
    }
  }

  private beginAvailabilityLoad() {
    this.isLoading = true;
    this.loadError = '';
    this.intervalError = '';
    this.toOptions = [];
  }

  private finishAvailabilityLoad(shouldDetectChanges = false) {
    this.isLoading = false;
    if (shouldDetectChanges) {
      this.cdr.detectChanges();
    }
  }

  private applyUnavailableAvailability(partySize: number, loadError = '') {
    this.availabilitySlots = [];
    this.startOptions = [];
    this.hourBar = buildHourBar([], partySize);
    this.loadError = loadError;
  }

  private applyLoadedAvailability(slots: BookingAvailabilitySlot[], partySize: number) {
    this.availabilitySlots = slots;
    this.refreshStartOptions(partySize);
    this.hourBar = buildHourBar(this.availabilitySlots, partySize);
    this.updateToOptions();
  }

  private async fetchAvailability(date: string, partySize: number): Promise<BookingAvailabilityResponse> {
    const response = await fetch(
      `http://localhost:3000/api/restaurants/${encodeURIComponent(this.data.restaurantSlug)}/booking-availability?date=${encodeURIComponent(date)}&partySize=${partySize}`
    );

    if (!response.ok) {
      throw new Error('Nem sikerült betölteni a napi idősávokat.');
    }

    const payload: unknown = await response.json();
    if (!this.isBookingAvailabilityResponse(payload)) {
      throw new Error('Hibás idősáv adat érkezett.');
    }

    return payload as BookingAvailabilityResponse;
  }

  private refreshStartOptions(partySize: number) {
    this.startOptions = this.availabilitySlots.filter(slot => slot.isOpen && slot.availableGuests >= partySize);
  }

  confirmSelection() {
    this.intervalError = '';

    if (this.pickerForm.invalid) {
      this.intervalError = 'Válassz dátumot, létszámot és intervallumot.';
      return;
    }

    const startIso = this.pickerForm.get('from')?.value;
    const endIso = this.pickerForm.get('to')?.value;

    if (typeof startIso !== 'string' || typeof endIso !== 'string') {
      this.intervalError = 'Érvénytelen időpont kiválasztás.';
      return;
    }

    const startDate = new Date(startIso);
    const endDate = new Date(endIso);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      this.intervalError = 'A befejezés időpontja legyen késobb a kezdésnél.';
      return;
    }

    const selectedDateValue = this.pickerForm.get('date')?.value;
    const selectedDate = parseDateValue(selectedDateValue);
    const dateRangeMessage = getBookingDateRangeMessage(selectedDate, this.maxBookingDate);
    if (dateRangeMessage) {
      this.intervalError = dateRangeMessage;
      return;
    }

    if (!selectedDate) {
      this.intervalError = 'Érvénytelen dátum. Válassz holnaptól.';
      return;
    }

    const partySize = Number(this.pickerForm.get('partySize')?.value);
    this.dialogRef.close({
      date: selectedDate,
      partySize,
      startAt: startIso,
      endAt: endIso,
      startLabel: extractIsoClock(startIso),
      endLabel: extractIsoClock(endIso),
    });
  }

  private updateToOptions() {
    queueMicrotask(() => {
      const partySize = Number(this.pickerForm.get('partySize')?.value);
      const normalizedPartySize = Number.isInteger(partySize) && partySize > 0 ? partySize : 1;
      const newOptions = buildToOptions(
        this.availabilitySlots,
        this.pickerForm.get('from')?.value,
        normalizedPartySize
      );

      this.toOptions = newOptions;

      const selectedTo = this.pickerForm.get('to')?.value;
      const hasCurrentTo = newOptions.some(option => option.iso === selectedTo);
      if (!hasCurrentTo) {
        this.deferResetToIfNeeded();
      }
    });
  }

  private deferResetToIfNeeded() {
    const selectedTo = this.pickerForm.get('to')?.value;
    if (!selectedTo) {
      return;
    }

    if (this.pendingResetTo) {
      return;
    }

    this.pendingResetTo = true;
    queueMicrotask(() => {
      this.pendingResetTo = false;
      this.pickerForm.patchValue({ to: '' }, { emitEvent: false });
    });
  }

  private isBookingAvailabilityResponse(payload: unknown): payload is BookingAvailabilityResponse {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as Partial<BookingAvailabilityResponse>;
    return (
      typeof candidate.restaurantSlug === 'string' &&
      typeof candidate.date === 'string' &&
      typeof candidate.partySize === 'number' &&
      typeof candidate.slotMinutes === 'number' &&
      Array.isArray(candidate.slots)
    );
  }
}
