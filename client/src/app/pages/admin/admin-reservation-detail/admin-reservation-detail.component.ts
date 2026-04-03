import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  AdminApiService,
  AdminReservationDetails,
  AdminReservationStatus,
} from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

@Component({
  selector: 'app-admin-reservation-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './admin-reservation-detail.component.html',
  styleUrl: './admin-reservation-detail.component.scss',
})
export class AdminReservationDetailComponent {
  private readonly formBuilder = inject(FormBuilder);

  reservation: AdminReservationDetails | null = null;
  isLoading = false;
  isCancelling = false;
  errorMessage = '';
  successMessage = '';
  revealContact = false;

  readonly cancelForm = this.formBuilder.nonNullable.group({
    reason: ['', [Validators.required, Validators.minLength(5)]],
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly adminApiService: AdminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadReservation();
  }

  async loadReservation() {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const reservationId = this.route.snapshot.paramMap.get('id');
    if (!reservationId) {
      this.errorMessage = 'Hiányzó foglalás azonosító.';
      this.isLoading = false;
      return;
    }

    try {
      this.reservation = await this.adminApiService.getReservationDetails(reservationId);
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni a foglalás részleteit.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  toggleContact() {
    this.revealContact = !this.revealContact;
  }

  async cancelReservation() {
    if (this.isCancelling || !this.reservation || this.reservation.status !== 'active') {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.cancelForm.invalid) {
      this.cancelForm.markAllAsTouched();
      return;
    }

    this.isCancelling = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.cancelReservation(this.reservation.id, this.cancelForm.controls.reason.value.trim());
      this.successMessage = 'A foglalás sikeresen törölve.';
      await this.loadReservation();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült törölni a foglalást.');
    } finally {
      this.isCancelling = false;
      this.cdr.markForCheck();
    }
  }

  getStatusLabel(status: AdminReservationStatus): string {
    switch (status) {
      case 'active':
        return 'Aktív';
      case 'cancelled':
        return 'Visszamondva';
      case 'completed':
        return 'Teljesítve';
      case 'no_show':
        return 'Törölve az étterem által';
      default:
        return status;
    }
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
    return `${year}.${month}.${day} ${hour}:${minute}`;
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
