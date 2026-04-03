import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import {
  AdminApiService,
  AdminReservationListItem,
  AdminReservationStatus,
} from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

const HU_YYYY_MM_DD_DATE_FORMATS = {
  parse: {
    dateInput: 'YYYY.MM.DD',
  },
  display: {
    dateInput: 'YYYY.MM.DD',
    monthYearLabel: 'YYYY. MMM',
    dateA11yLabel: 'YYYY.MM.DD',
    monthYearA11yLabel: 'YYYY. MMMM',
  },
};

type StatusFilter = 'all' | AdminReservationStatus;

@Component({
  selector: 'app-admin-reservations',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'hu-HU' },
    { provide: MAT_DATE_FORMATS, useValue: HU_YYYY_MM_DD_DATE_FORMATS },
  ],
  templateUrl: './admin-reservations.component.html',
  styleUrl: './admin-reservations.component.scss',
})
export class AdminReservationsComponent {
  reservations: AdminReservationListItem[] = [];
  isLoading = false;
  errorMessage = '';

  statusFilter: StatusFilter = 'all';
  fromDate: Date | null = null;
  toDate: Date | null = null;

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadReservations();
  }

  async loadReservations() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      this.reservations = await this.adminApiService.listMyReservations({
        status: this.statusFilter,
        from: this.dateToYmd(this.fromDate),
        to: this.dateToYmd(this.toDate),
      });
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni a foglalásokat.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  resetFilters() {
    this.statusFilter = 'all';
    this.fromDate = null;
    this.toDate = null;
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

  getActiveReservations(): AdminReservationListItem[] {
    return this.reservations
      .filter(item => item.status === 'active')
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }

  getClosedReservations(): AdminReservationListItem[] {
    return this.reservations
      .filter(item => item.status !== 'active')
      .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());
  }

  private dateToYmd(value: Date | null): string {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      return '';
    }

    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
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
