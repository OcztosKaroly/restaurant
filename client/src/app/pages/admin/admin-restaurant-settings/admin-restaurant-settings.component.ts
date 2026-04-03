import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { AdminApiService, AdminRestaurant } from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

interface OpeningHourRow {
  day: number;
  label: string;
  enabled: boolean;
  open: string;
  close: string;
}

const DAY_LABELS = ['Vasárnap', 'Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat'];
const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

@Component({
  selector: 'app-admin-restaurant-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './admin-restaurant-settings.component.html',
  styleUrl: './admin-restaurant-settings.component.scss',
})
export class AdminRestaurantSettingsComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly settingsForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    address: ['', [Validators.required, Validators.minLength(5)]],
    timezone: ['Europe/Budapest', [Validators.required]],
    servicesText: [''],
    defaultCapacityPerSlot: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
    slotMinutes: [60, [Validators.required, Validators.min(15), Validators.max(240)]],
    guestPrepaymentRequired: [false],
    registeredPrepaymentRequired: [false],
    isActive: [true],
  });

  openingHoursRows: OpeningHourRow[] = this.createDefaultOpeningHoursRows();
  isLoading = false;
  isSaving = false;
  loadError = '';
  submitError = '';
  submitSuccess = '';

  private loadedRestaurant: AdminRestaurant | null = null;

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadRestaurant();
  }

  async loadRestaurant() {
    this.isLoading = true;
    this.loadError = '';
    this.submitError = '';
    this.submitSuccess = '';

    try {
      const restaurant = await this.adminApiService.getMyRestaurant();
      this.loadedRestaurant = restaurant;
      this.patchUiFromRestaurant(restaurant);
    } catch (err) {
      this.loadError = this.resolveErrorMessage(err, 'Nem sikerült betölteni az étterem adatait.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  resetToLoaded() {
    if (!this.loadedRestaurant) {
      return;
    }

    this.submitError = '';
    this.submitSuccess = '';
    this.patchUiFromRestaurant(this.loadedRestaurant);
  }

  async onSave() {
    if (this.isSaving) {
      return;
    }

    this.submitError = '';
    this.submitSuccess = '';

    if (this.settingsForm.invalid) {
      this.settingsForm.markAllAsTouched();
      this.submitError = 'Ellenőrizd a kötelező mezőket.';
      return;
    }

    const openingHoursValidationError = this.validateOpeningHoursRows();
    if (openingHoursValidationError) {
      this.submitError = openingHoursValidationError;
      return;
    }

    const formValue = this.settingsForm.getRawValue();
    const services = formValue.servicesText
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);

    const payload: Partial<AdminRestaurant> = {
      name: formValue.name.trim(),
      location: {
        city: formValue.city.trim(),
        address: formValue.address.trim(),
      },
      timezone: formValue.timezone.trim(),
      services,
      openingHoursWeekly: this.openingHoursRows
        .filter(row => row.enabled)
        .map(row => ({
          day: row.day,
          open: row.open,
          close: row.close,
        })),
      defaultCapacityPerSlot: formValue.defaultCapacityPerSlot,
      bookingPolicy: {
        slotMinutes: formValue.slotMinutes,
        guestPrepaymentRequired: formValue.guestPrepaymentRequired,
        registeredPrepaymentRequired: formValue.registeredPrepaymentRequired,
      },
      isActive: formValue.isActive,
    };

    this.isSaving = true;
    this.cdr.markForCheck();

    try {
      const updated = await this.adminApiService.updateMyRestaurant(payload);
      this.loadedRestaurant = updated;
      this.patchUiFromRestaurant(updated);
      this.submitSuccess = 'Az étterem beállításai sikeresen mentve.';
    } catch (err) {
      this.submitError = this.resolveErrorMessage(err, 'Nem sikerült menteni az étterem beállításait.');
    } finally {
      this.isSaving = false;
      this.cdr.markForCheck();
    }
  }

  private patchUiFromRestaurant(restaurant: AdminRestaurant) {
    this.settingsForm.patchValue({
      name: restaurant.name || '',
      city: restaurant.location?.city || '',
      address: restaurant.location?.address || '',
      timezone: restaurant.timezone || 'Europe/Budapest',
      servicesText: Array.isArray(restaurant.services) ? restaurant.services.join(', ') : '',
      defaultCapacityPerSlot: Number(restaurant.defaultCapacityPerSlot || 0),
      slotMinutes: Number(restaurant.bookingPolicy?.slotMinutes || 60),
      guestPrepaymentRequired: Boolean(restaurant.bookingPolicy?.guestPrepaymentRequired),
      registeredPrepaymentRequired: Boolean(restaurant.bookingPolicy?.registeredPrepaymentRequired),
      isActive: restaurant.isActive !== false,
    });

    this.openingHoursRows = this.createRowsFromOpeningHours(restaurant.openingHoursWeekly || []);
  }

  private createDefaultOpeningHoursRows(): OpeningHourRow[] {
    return DAY_LABELS.map((label, day) => ({
      day,
      label,
      enabled: false,
      open: '09:00',
      close: '22:00',
    }));
  }

  private createRowsFromOpeningHours(
    openingHours: Array<{
      day: number;
      open: string;
      close: string;
    }>
  ): OpeningHourRow[] {
    const byDay = new Map<number, { open: string; close: string }>();

    for (const slot of openingHours) {
      if (!slot || !Number.isInteger(slot.day) || slot.day < 0 || slot.day > 6) {
        continue;
      }

      byDay.set(slot.day, {
        open: slot.open,
        close: slot.close,
      });
    }

    return DAY_LABELS.map((label, day) => {
      const slot = byDay.get(day);
      return {
        day,
        label,
        enabled: Boolean(slot),
        open: slot?.open || '09:00',
        close: slot?.close || '22:00',
      };
    });
  }

  private validateOpeningHoursRows(): string {
    for (const row of this.openingHoursRows) {
      if (!row.enabled) {
        continue;
      }

      if (!CLOCK_PATTERN.test(row.open) || !CLOCK_PATTERN.test(row.close)) {
        return `${row.label}: az időformátum legyen ÓÓ:PP.`;
      }

      if (this.clockToMinutes(row.close) <= this.clockToMinutes(row.open)) {
        return `${row.label}: a zárás időpontja legyen későbbi, mint a nyitás.`;
      }
    }

    return '';
  }

  private clockToMinutes(value: string): number {
    const [hours, minutes] = value.split(':').map(part => Number(part));
    return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof ApiRequestError && error.message) {
      return error.message;
    }

    if (error instanceof Error && error.message) {
      return error.message;
    }

    return fallback;
  }
}
