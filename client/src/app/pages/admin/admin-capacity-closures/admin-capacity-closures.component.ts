import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdminApiService, AdminCapacitySlot, AdminClosure } from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

@Component({
  selector: 'app-admin-capacity-closures',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './admin-capacity-closures.component.html',
  styleUrl: './admin-capacity-closures.component.scss',
})
export class AdminCapacityClosuresComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly capacityForm = this.formBuilder.nonNullable.group({
    startAt: ['', [Validators.required]],
    endAt: ['', [Validators.required]],
    defaultCapacityPerSlot: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
    isOpen: [true],
  });

  readonly closureForm = this.formBuilder.nonNullable.group({
    startAt: ['', [Validators.required]],
    endAt: ['', [Validators.required]],
    reason: ['', [Validators.required, Validators.minLength(5)]],
    cancelExistingReservations: [false],
  });

  readonly rangeForm = this.formBuilder.nonNullable.group({
    from: ['', [Validators.required]],
    to: ['', [Validators.required]],
  });

  capacitySlots: AdminCapacitySlot[] = [];
  closures: AdminClosure[] = [];
  currentDefaultCapacityPerSlot = 0;

  isLoading = false;
  isSubmittingCapacity = false;
  isSubmittingClosure = false;
  actionInProgressByClosureId: Record<string, boolean> = {};
  errorMessage = '';
  successMessage = '';

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {
    const { startAtLocal, endAtLocal, tomorrowEndAtLocal } = this.getDefaultDateTimeValues();

    this.capacityForm.patchValue({
      startAt: startAtLocal,
      endAt: endAtLocal,
      defaultCapacityPerSlot: 0,
      isOpen: true,
    });

    this.closureForm.patchValue({
      startAt: startAtLocal,
      endAt: endAtLocal,
      reason: '',
      cancelExistingReservations: false,
    });

    this.rangeForm.patchValue({
      from: startAtLocal,
      to: tomorrowEndAtLocal,
    });
  }

  async ngOnInit() {
    await this.loadPageData();
  }

  async loadPageData() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      await Promise.all([
        this.loadRestaurantCapacity(),
        this.loadCapacitySlots(),
        this.loadClosures(),
      ]);
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni az oldal adatait.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  async loadCapacitySlots() {
    const range = this.rangeForm.getRawValue();
    if (!range.from || !range.to) {
      this.capacitySlots = [];
      return;
    }

    const fromIso = this.toIso(range.from);
    const toIso = this.toIso(range.to);
    if (!fromIso || !toIso) {
      this.capacitySlots = [];
      return;
    }

    this.capacitySlots = await this.adminApiService.listMyCapacitySlots(fromIso, toIso);
  }

  async loadClosures() {
    this.closures = await this.adminApiService.listMyClosures();
  }

  async loadRestaurantCapacity() {
    const restaurant = await this.adminApiService.getMyRestaurant();
    this.currentDefaultCapacityPerSlot = Number(restaurant.defaultCapacityPerSlot || 0);

    this.capacityForm.patchValue({
      defaultCapacityPerSlot: this.currentDefaultCapacityPerSlot,
    });
  }

  async applyCapacityBulk() {
    if (this.isSubmittingCapacity) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.capacityForm.invalid) {
      this.capacityForm.markAllAsTouched();
      return;
    }

    const formValue = this.capacityForm.getRawValue();
    const startAt = this.toIso(formValue.startAt);
    const endAt = this.toIso(formValue.endAt);

    if (!startAt || !endAt) {
      this.errorMessage = 'Érvénytelen időpont formátum.';
      return;
    }

    this.isSubmittingCapacity = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.upsertMyCapacitySlotsBulk({
        startAt,
        endAt,
        defaultCapacityPerSlot: Number(formValue.defaultCapacityPerSlot),
        isOpen: formValue.isOpen,
      });

      this.currentDefaultCapacityPerSlot = Number(formValue.defaultCapacityPerSlot);
      this.successMessage = 'A kapacitás idősávok frissítése sikeres.';
      await this.loadCapacitySlots();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült frissíteni a kapacitás idősávokat.');
    } finally {
      this.isSubmittingCapacity = false;
      this.cdr.markForCheck();
    }
  }

  async createClosure() {
    if (this.isSubmittingClosure) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.closureForm.invalid) {
      this.closureForm.markAllAsTouched();
      return;
    }

    const formValue = this.closureForm.getRawValue();
    const startAt = this.toIso(formValue.startAt);
    const endAt = this.toIso(formValue.endAt);

    if (!startAt || !endAt) {
      this.errorMessage = 'Érvénytelen időpont formátum.';
      return;
    }

    this.isSubmittingClosure = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.createMyClosure({
        startAt,
        endAt,
        reason: formValue.reason.trim(),
        cancelExistingReservations: formValue.cancelExistingReservations,
      });

      this.successMessage = 'A zárási időszak létrejött.';
      await Promise.all([this.loadClosures(), this.loadCapacitySlots()]);
      this.closureForm.patchValue({ reason: '', cancelExistingReservations: false });
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült létrehozni a zárási időszakot.');
    } finally {
      this.isSubmittingClosure = false;
      this.cdr.markForCheck();
    }
  }

  async reopenClosure(closure: AdminClosure) {
    if (closure.reopenedAt || this.actionInProgressByClosureId[closure.id]) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.actionInProgressByClosureId[closure.id] = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.reopenMyClosure(closure.id);
      this.successMessage = 'A zárási időszak visszanyitva.';
      await Promise.all([this.loadClosures(), this.loadCapacitySlots()]);
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült visszanyitni a zárási időszakot.');
    } finally {
      this.actionInProgressByClosureId[closure.id] = false;
      this.cdr.markForCheck();
    }
  }

  formatDateTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '-';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}.${month}.${day} ${hour}:${minute}`;
  }

  private toIso(value: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      return '';
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return '';
    }

    return parsed.toISOString();
  }

  private getDefaultDateTimeValues(): {
    startAtLocal: string;
    endAtLocal: string;
    tomorrowEndAtLocal: string;
  } {
    const now = new Date();
    now.setMinutes(0, 0, 0);

    const startAt = new Date(now.getTime() + (1 * 60 * 60 * 1000));
    const endAt = new Date(now.getTime() + (3 * 60 * 60 * 1000));
    const tomorrowEnd = new Date(now.getTime() + (24 * 60 * 60 * 1000));

    return {
      startAtLocal: this.toLocalDateTimeInputValue(startAt),
      endAtLocal: this.toLocalDateTimeInputValue(endAt),
      tomorrowEndAtLocal: this.toLocalDateTimeInputValue(tomorrowEnd),
    };
  }

  private toLocalDateTimeInputValue(date: Date): string {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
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
