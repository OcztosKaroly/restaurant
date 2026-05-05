import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

interface ReservationLookupItem {
  id: string;
  restaurant: {
    name: string;
    id: string;
    location: {
      city?: string;
      address?: string;
    } | null;
  } | null;
  partySize: number;
  startAt: string;
  endAt: string;
  status: 'active' | 'cancelled' | 'completed' | 'no_show';
  preferences: {
    seatingArea?: string;
    specialOccasion?: string;
    notes?: string;
  } | null;
  cancelledAt: string | null;
  cancelReason: string;
  createdAt: string;
}

@Component({
  selector: 'app-reservation-lookup',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './reservation-lookup.component.html',
  styleUrl: './reservation-lookup.component.scss',
})
export class ReservationLookupComponent {
  readonly form: FormGroup;

  submitted = false;
  isLoading = false;
  errorMessage = '';
  infoMessage = '';
  reservations: ReservationLookupItem[] = [];

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly cdr: ChangeDetectorRef,
  ) {
    this.form = this.formBuilder.group({
      lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s\-()]{7,25}$/)]],
    });

    this.form.valueChanges.subscribe(() => {
      if (!this.isLoading) {
        this.reservations = [];
      }
      this.errorMessage = '';
      this.infoMessage = '';
    });
  }

  async onSubmit() {
    this.submitted = true;
    this.errorMessage = '';
    this.infoMessage = '';

    if (this.form.invalid) {
      return;
    }

    this.isLoading = true;
    this.reservations = [];

    try {
      const formValue = this.form.value;
      const query = new URLSearchParams({
        lastName: String(formValue.lastName || '').trim(),
        firstName: String(formValue.firstName || '').trim(),
        email: String(formValue.email || '').trim().toLowerCase(),
        phone: String(formValue.phone || '').trim(),
      });

      const response = await fetch(`http://localhost:3000/api/reservations/active-lookup?${query.toString()}`);
      const payload: unknown = await response.json().catch(() => null);

      await new Promise((resolve) => setTimeout(resolve, 500));

      if (response.status === 404) {
        const apiError = this.extractApiError(payload);
        if (this.isReservationNotFoundError(apiError)) {
          this.infoMessage = 'Nincs a megadott adatokkal elmentett foglalás.';
          return;
        }

        throw new Error(apiError || 'A foglalás keresése jelenleg nem elérhető. Próbáld újra később.');
      }

      if (!response.ok) {
        throw new Error(this.extractApiError(payload) || 'Nem sikerült lekérni az aktív foglalást.');
      }

      if (!this.isLookupResponse(payload)) {
        throw new Error('A szerver válasza hibás formátumú.');
      }

      this.reservations = (payload as { items: ReservationLookupItem[] }).items;
    } catch (err) {
      this.errorMessage = err instanceof Error ? err.message : 'Nem sikerült lekérni az aktív foglalást.';
    } finally {
      this.isLoading = false;
      // Native fetch completion can happen outside Angular zone in some runtimes.
      this.cdr.detectChanges();
    }
  }

  getEmailErrorMessage(): string {
    const control = this.form.get('email');
    if (control?.hasError('required')) return 'Az email cím kötelező.';
    return control?.hasError('email') ? 'Érvénytelen email cím.' : '';
  }

  getLastNameErrorMessage(): string {
    const control = this.form.get('lastName');
    if (control?.hasError('required')) return 'A vezetéknév megadása kötelező.';
    if (control?.hasError('minlength')) return 'A vezetéknév legalább 2 karakter legyen.';
    return control?.hasError('maxlength') ? 'A vezetéknév legfeljebb 60 karakter lehet.' : '';
  }

  getFirstNameErrorMessage(): string {
    const control = this.form.get('firstName');
    if (control?.hasError('required')) return 'A keresztnév megadása kötelező.';
    if (control?.hasError('minlength')) return 'A keresztnév legalább 2 karakter legyen.';
    return control?.hasError('maxlength') ? 'A keresztnév legfeljebb 60 karakter lehet.' : '';
  }

  getPhoneErrorMessage(): string {
    const control = this.form.get('phone');
    if (control?.hasError('required')) return 'A telefonszám kötelező.';
    return control?.hasError('pattern') ? 'Érvénytelen telefonszám.' : '';
  }

  formatDateTime(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return '-';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}. ${month}. ${day}. ${hour}:${minute}`;
  }

  getSeatingAreaLabel(value: string | undefined): string {
    switch (value) {
      case 'indoor':
        return 'Beltéri';
      case 'outdoor':
        return 'Kültéri';
      case 'window':
        return 'Ablak mellett';
      case 'quiet':
        return 'Csendes rész';
      case 'any':
        return 'Bármilyen';
      default:
        return 'Nincs megadva';
    }
  }

  getVisibleActiveReservations(): ReservationLookupItem[] {
    return this.reservations
      .filter((item) => this.isActiveWithinDeadline(item))
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }

  getVisibleDeletedReservations(): ReservationLookupItem[] {
    return this.reservations
      .filter((item) => this.isDeletedReservation(item))
      .sort((a, b) => new Date(b.endAt).getTime() - new Date(a.endAt).getTime());
  }

  getStatusLabel(status: ReservationLookupItem['status']): string {
    switch (status) {
      case 'active':
        return 'Aktív';
      case 'cancelled':
      case 'no_show':
        return 'Törölt';
      case 'completed':
        return 'Lezárt';
      default:
        return status;
    }
  }

  isDeletedReservation(item: ReservationLookupItem): boolean {
    return item.status === 'cancelled' || item.status === 'no_show';
  }

  private isActiveWithinDeadline(item: ReservationLookupItem): boolean {
    return item.status === 'active' && !this.isExpired(item);
  }

  private isExpired(item: ReservationLookupItem): boolean {
    const endAtMillis = new Date(item.endAt).getTime();
    if (Number.isNaN(endAtMillis)) {
      return false;
    }

    return endAtMillis <= Date.now();
  }

  private isLookupResponse(payload: unknown): payload is { items: ReservationLookupItem[] } {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as { items?: ReservationLookupItem[] };
    if (!Array.isArray(candidate.items)) {
      return false;
    }

    return candidate.items.every(
      (item) => item && typeof item.id === 'string' && typeof item.status === 'string'
    );
  }

  private extractApiError(payload: unknown): string {
    if (!payload || typeof payload !== 'object') {
      return '';
    }

    const message = (payload as Record<string, unknown>)['error'];
    return typeof message === 'string' ? message : '';
  }

  private isReservationNotFoundError(message: string): boolean {
    const normalized = message.trim().toLowerCase();
    return normalized.includes('nincs a megadott adatokhoz tartozó foglalás');
  }
}
