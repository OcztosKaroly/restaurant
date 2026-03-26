import { Component } from '@angular/core';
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
import { AuthService } from '../../services/auth.service';

type ReservationStatus = 'pending_payment' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';
type StatusFilter = 'all' | 'active' | 'closed';
type ClosureReasonFilter = 'all' | 'completed' | 'cancelled' | 'restaurant_cancelled';

type ReservationListItem = {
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
  status: ReservationStatus;
  paymentRequired: boolean;
  paymentStatus: string;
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
  ],
  templateUrl: './my-reservations.component.html',
  styleUrl: './my-reservations.component.scss',
})
export class MyReservationsComponent {
  reservations: ReservationListItem[] = [];
  isLoading = false;
  errorMessage = '';
  placeholderNotice = '';

  searchTerm = '';
  statusFilter: StatusFilter = 'all';
  closureReasonFilter: ClosureReasonFilter = 'all';
  fromDate = '';
  toDate = '';

  private readonly expandedReservationIds = new Set<string>();

  constructor(private readonly authService: AuthService) {}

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
    }
  }

  resetFilters() {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.closureReasonFilter = 'all';
    this.fromDate = '';
    this.toDate = '';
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
      case 'pending_payment':
        return 'Fizetésre vár';
      case 'confirmed':
        return 'Megerősítve';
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

    return new Intl.DateTimeFormat('hu-HU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  formatDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  triggerCancelPlaceholder(item: ReservationListItem) {
    this.placeholderNotice = `A(z) ${item.restaurant?.name || 'választott étterem'} foglalás visszamondása hamarosan elérhető lesz ezen az oldalon.`;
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

      if (this.fromDate && this.formatDate(item.startAt) < this.fromDate) {
        return false;
      }

      if (this.toDate && this.formatDate(item.startAt) > this.toDate) {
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
