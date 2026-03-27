import { Component } from '@angular/core';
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
    slug: string;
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
  reservation: ReservationLookupItem | null = null;

  constructor(private readonly formBuilder: FormBuilder) {
    this.form = this.formBuilder.group({
      lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9\-\+\s()]{10,}$/)]],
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
    this.reservation = null;

    try {
      const formValue = this.form.value;
      const query = new URLSearchParams({
        lastName: String(formValue.lastName || '').trim(),
        firstName: String(formValue.firstName || '').trim(),
        email: String(formValue.email || '').trim().toLowerCase(),
        phone: String(formValue.phone || '').trim(),
      });

      let response = await fetch(`http://localhost:3000/api/reservations/active-lookup?${query.toString()}`);
      let payload: unknown = await response.json().catch(() => null);

      if (response.status === 404) {
        this.infoMessage = 'Nincs a megadott adatokkal elmentett foglalás, vagy a foglalás már nem aktív.';
        return;
      }

      if (!response.ok) {
        throw new Error(this.extractApiError(payload) || 'Nem sikerült lekérni az aktív foglalást.');
      }

      if (!this.isLookupResponse(payload)) {
        throw new Error('A szerver válasza hibás formátumú.');
      }

      this.reservation = (payload as { item: ReservationLookupItem }).item;
    } catch (err) {
      this.errorMessage = err instanceof Error ? err.message : 'Nem sikerült lekérni az aktív foglalást.';
    } finally {
      this.isLoading = false;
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

    return new Intl.DateTimeFormat('hu-HU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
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

  private isLookupResponse(payload: unknown): payload is { item: ReservationLookupItem } {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as { item?: ReservationLookupItem };
    return !!candidate.item && typeof candidate.item.id === 'string' && typeof candidate.item.status === 'string';
  }

  private extractApiError(payload: unknown): string {
    if (!payload || typeof payload !== 'object') {
      return '';
    }

    const message = (payload as Record<string, unknown>)['error'];
    return typeof message === 'string' ? message : '';
  }
}
