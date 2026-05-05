import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatNativeDateModule } from '@angular/material/core';
import { AuthService } from '../../../services/auth.service';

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

type ReservationStatus = 'active' | 'cancelled' | 'completed' | 'no_show';
type StatusFilter = 'all' | 'active' | 'closed';
type ClosureReasonFilter = 'all' | 'completed' | 'cancelled' | 'restaurant_cancelled';

type ReservationListItem = {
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
  status: ReservationStatus;
  preferences: {
    seatingArea?: string;
    specialOccasion?: string;
    notes?: string;
  } | null;
  cancelledAt: string | null;
  cancelReason: string;
  createdAt: string;
};

@Component({
  selector: 'app-my-reservations',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'hu-HU' },
    { provide: MAT_DATE_FORMATS, useValue: HU_YYYY_MM_DD_DATE_FORMATS },
  ],
  templateUrl: './my-reservations.component.html',
  styleUrl: './my-reservations.component.scss',
})
export class MyReservationsComponent {
  reservations: ReservationListItem[] = [];
  isLoading = false;
  errorMessage = '';

  searchTerm = '';
  statusFilter: StatusFilter = 'all';
  closureReasonFilter: ClosureReasonFilter = 'all';
  fromDate: Date | null = null;
  toDate: Date | null = null;

  private readonly expandedReservationIds = new Set<string>();
  passwordByReservationId: Record<string, string> = {};
  showPasswordByReservationId: Record<string, boolean> = {};
  cancelLoadingByReservationId: Record<string, boolean> = {};

  constructor(
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  async ngOnInit() {
    await this.loadReservations();
  }

  async loadReservations() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const response = await this.fetchWithAuthRetry('http://localhost:3000/api/my-reservations', {
        method: 'GET',
      });

      const body = await response.json().catch(() => null) as {
        items?: ReservationListItem[];
        error?: string;
      } | null;

      await new Promise((resolve) => setTimeout(resolve, 500)); 

      if (!response.ok) {
        this.errorMessage =
          (body && typeof body.error === 'string' && body.error) ||
          'Nem sikerült betölteni a foglalásokat.';
        return;
      }

      this.reservations = Array.isArray(body?.items) ? body.items : [];
    } catch {
      this.errorMessage = 'Hálózati hiba történt, kérlek próbáld újra később.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  resetFilters() {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.closureReasonFilter = 'all';
    this.fromDate = null;
    this.toDate = null;
  }

  toggleExpanded(reservationId: string) {
    if (this.expandedReservationIds.has(reservationId)) {
      this.expandedReservationIds.delete(reservationId);
      return;
    }

    this.expandedReservationIds.add(reservationId);
  }

  isExpanded(reservationId: string): boolean {
    return this.expandedReservationIds.has(reservationId);
  }

  getActiveReservations(): ReservationListItem[] {
    return this.getFilteredReservations()
      .filter((item) => !this.isReservationClosed(item))
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }

  getClosedReservations(): ReservationListItem[] {
    return this.getFilteredReservations()
      .filter((item) => this.isReservationClosed(item))
      .sort((a, b) => new Date(b.endAt).getTime() - new Date(a.endAt).getTime());
  }

  getStatusLabel(status: ReservationStatus): string {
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

  getClosureReasonLabel(item: ReservationListItem): string {
    const reasonCode = this.getClosureReasonCode(item);
    if (reasonCode === 'completed') {
      return 'Teljesítve';
    }
    if (reasonCode === 'cancelled') {
      return 'Visszamondva';
    }
    if (reasonCode === 'restaurant_cancelled') {
      return 'Törölve az étterem által';
    }

    return 'Lezárult';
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

  formatDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  getPasswordFieldType(itemId: string): 'text' | 'password' {
    return this.showPasswordByReservationId[itemId] ? 'text' : 'password';
  }

  togglePasswordVisibility(itemId: string) {
    this.showPasswordByReservationId[itemId] = !this.showPasswordByReservationId[itemId];
  }

  async cancelReservation(item: ReservationListItem) {
    this.errorMessage = '';

    const password = (this.passwordByReservationId[item.id] || '').trim();
    if (!password) {
      this.errorMessage = 'A jelszó megadása kötelező a visszamondáshoz.';
      return;
    }

    this.cancelLoadingByReservationId[item.id] = true;

    try {
      const reason = '';
      const response = await this.fetchWithAuthRetry(`http://localhost:3000/api/reservations/${encodeURIComponent(item.id)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, password }),
      });

      const body = await response.json().catch(() => null);
      if (!response.ok) {
        this.errorMessage = (body && body.error) || 'Nem sikerült visszamondani a foglalást.';
        return;
      }

      // Refresh list to reflect cancellation
      await this.loadReservations();
      delete this.passwordByReservationId[item.id];
      delete this.showPasswordByReservationId[item.id];
    } catch (err) {
      this.errorMessage = 'Hálózati hiba történt, kérlek próbáld újra később.';
    } finally {
      delete this.cancelLoadingByReservationId[item.id];
      this.cdr.detectChanges();
    }
  }

  isCancelLoading(itemId: string): boolean {
    return this.cancelLoadingByReservationId[itemId] === true;
  }

  private getFilteredReservations(): ReservationListItem[] {
    const normalizedSearch = this.searchTerm.trim().toLowerCase();

    return this.reservations.filter((item) => {
      if (normalizedSearch) {
        const searchableText = [
          item.restaurant?.name || '',
          item.restaurant?.location?.city || '',
          item.restaurant?.location?.address || '',
          this.getStatusLabel(item.status),
        ]
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(normalizedSearch)) {
          return false;
        }
      }

      const isClosed = this.isReservationClosed(item);
      if (this.statusFilter === 'active' && isClosed) {
        return false;
      }
      if (this.statusFilter === 'closed' && !isClosed) {
        return false;
      }

      const normalizedFromDate = this.dateToYmd(this.fromDate);
      if (normalizedFromDate && this.formatDate(item.startAt) < normalizedFromDate) {
        return false;
      }

      const normalizedToDate = this.dateToYmd(this.toDate);
      if (normalizedToDate && this.formatDate(item.startAt) > normalizedToDate) {
        return false;
      }

      if (this.closureReasonFilter !== 'all') {
        const closureReason = this.getClosureReasonCode(item);
        if (closureReason !== this.closureReasonFilter) {
          return false;
        }
      }

      return true;
    });
  }

  private getClosureReasonCode(item: ReservationListItem): 'completed' | 'cancelled' | 'restaurant_cancelled' | 'none' {
    if (item.status === 'cancelled') {
      return 'cancelled';
    }

    if (item.status === 'completed') {
      return 'completed';
    }

    if (item.status === 'no_show') {
      return 'restaurant_cancelled';
    }

    if (this.isReservationClosed(item)) {
      return 'completed';
    }

    return 'none';
  }

  private isReservationClosed(item: ReservationListItem): boolean {
    if (item.status === 'cancelled' || item.status === 'completed' || item.status === 'no_show') {
      return true;
    }

    const endAtMillis = new Date(item.endAt).getTime();
    if (!Number.isNaN(endAtMillis) && endAtMillis < Date.now()) {
      return true;
    }

    return false;
  }

  private dateToYmd(value: Date | null): string {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      return '';
    }

    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }

  private async fetchWithAuthRetry(
    url: string,
    init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> }
  ): Promise<Response> {
    const createRequest = () => fetch(url, {
      ...init,
      headers: {
        ...(init.headers || {}),
        ...this.authService.getAuthorizationHeader(),
      },
    });

    const firstResponse = await createRequest();
    if (firstResponse.status !== 401) {
      return firstResponse;
    }

    const refreshed = await this.authService.refreshSession();
    if (!refreshed) {
      return firstResponse;
    }

    return createRequest();
  }
}
