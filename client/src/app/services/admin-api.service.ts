import { Injectable } from '@angular/core';
import { ApiAuthService } from './api-auth.service';

export type AdminReservationStatus = 'active' | 'cancelled' | 'completed' | 'no_show';

export interface AdminRestaurant {
  id: string;
  name: string;
  slug?: string;
  location: {
    city: string;
    address: string;
  };
  timezone: string;
  services: string[];
  openingHoursWeekly: Array<{
    day: number;
    open: string;
    close: string;
  }>;
  defaultCapacityPerSlot: number;
  bookingPolicy: {
    slotMinutes: number;
    guestPrepaymentRequired: boolean;
    registeredPrepaymentRequired: boolean;
  };
  isActive: boolean;
  updatedAt?: string;
}

export interface AdminReservationListItem {
  id: string;
  partySize: number;
  startAt: string;
  endAt: string;
  status: AdminReservationStatus;
  cancelReason: string;
  createdAt: string;
  contactPreview: {
    displayName: string;
    emailMasked: string;
    phoneMasked: string;
  };
}

export interface AdminReservationDetails {
  id: string;
  restaurantId: string;
  userId: string | null;
  partySize: number;
  startAt: string;
  endAt: string;
  status: AdminReservationStatus;
  paymentStatus: string;
  reservationFee: number;
  preferences: {
    seatingArea?: string;
    specialOccasion?: string;
    notes?: string;
  } | null;
  contact: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  } | null;
  cancelledAt: string | null;
  cancelReason: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReservationFilter {
  status?: 'all' | AdminReservationStatus;
  from?: string;
  to?: string;
}

export interface AdminDietaryFlagOption {
  id: string;
  key: string;
  label: string;
  type: 'allergy' | 'sensitivity';
}

export interface AdminIngredientOption {
  id: string;
  name: string;
  flags: AdminDietaryFlagOption[];
}

export interface AdminMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  prepTimeMinutes: number;
  category: string;
  isAvailable: boolean;
  ingredientIds: string[];
  ingredients: AdminIngredientOption[];
}

export interface AdminMenu {
  id: string;
  restaurantId: string;
  name: string;
  isActive: boolean;
  items: AdminMenuItem[];
  updatedAt?: string;
}

export interface AdminCapacitySlot {
  id: string;
  slotStart: string;
  slotEnd: string;
  maxGuests: number;
  reservedGuests: number;
  availableGuests: number;
  isOpen: boolean;
}

export interface AdminClosure {
  id: string;
  restaurantId: string;
  startAt: string;
  endAt: string;
  reason: string;
  cancelExistingReservations: boolean;
  cancelledReservationCount: number;
  createdAt: string;
  updatedAt: string;
  reopenedAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  constructor(private readonly apiAuthService: ApiAuthService) {}

  async getMyRestaurant(): Promise<AdminRestaurant> {
    const response = await this.apiAuthService.requestJson<{ item: AdminRestaurant }>('/admin/my-restaurant', {
      method: 'GET',
    });

    return response.item;
  }

  async updateMyRestaurant(payload: Partial<AdminRestaurant>): Promise<AdminRestaurant> {
    const response = await this.apiAuthService.requestJson<{ item: AdminRestaurant }>('/admin/my-restaurant', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    return response.item;
  }

  async listMyReservations(filters: AdminReservationFilter = {}): Promise<AdminReservationListItem[]> {
    const params = new URLSearchParams();

    if (filters.status && filters.status !== 'all') {
      params.set('status', filters.status);
    }

    if (filters.from) {
      params.set('from', filters.from);
    }

    if (filters.to) {
      params.set('to', filters.to);
    }

    const query = params.toString();
    const response = await this.apiAuthService.requestJson<{ items?: AdminReservationListItem[] }>(
      `/admin/my-reservations${query ? `?${query}` : ''}`,
      { method: 'GET' }
    );

    return Array.isArray(response.items) ? response.items : [];
  }

  async getReservationDetails(reservationId: string): Promise<AdminReservationDetails> {
    const response = await this.apiAuthService.requestJson<{ item: AdminReservationDetails }>(
      `/admin/my-reservations/${encodeURIComponent(reservationId)}`,
      { method: 'GET' }
    );

    return response.item;
  }

  async cancelReservation(reservationId: string, reason: string): Promise<void> {
    await this.apiAuthService.requestJson<{ id: string }>(
      `/admin/my-reservations/${encodeURIComponent(reservationId)}/cancel`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason }),
      }
    );
  }

  async listMyMenus(): Promise<AdminMenu[]> {
    const response = await this.apiAuthService.requestJson<{ items?: AdminMenu[] }>('/admin/my-menus', {
      method: 'GET',
    });

    return Array.isArray(response.items) ? response.items : [];
  }

  async createMenu(payload: { name: string; isActive: boolean }): Promise<AdminMenu> {
    const response = await this.apiAuthService.requestJson<{ item: AdminMenu }>('/admin/my-menus', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    return response.item;
  }

  async updateMenu(menuId: string, payload: { name?: string; isActive?: boolean }): Promise<AdminMenu> {
    const response = await this.apiAuthService.requestJson<{ item: AdminMenu }>(
      `/admin/my-menus/${encodeURIComponent(menuId)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    return response.item;
  }

  async deleteMenu(menuId: string): Promise<void> {
    await this.apiAuthService.requestJson<unknown>(`/admin/my-menus/${encodeURIComponent(menuId)}`, {
      method: 'DELETE',
    });
  }

  async listIngredientOptions(): Promise<AdminIngredientOption[]> {
    const response = await this.apiAuthService.requestJson<{ items?: AdminIngredientOption[] }>('/admin/ingredient-options', {
      method: 'GET',
    });

    return Array.isArray(response.items) ? response.items : [];
  }

  async createMenuItem(
    menuId: string,
    payload: {
      name: string;
      description: string;
      price: number;
      prepTimeMinutes: number;
      category: string;
      isAvailable: boolean;
      ingredientIds: string[];
    }
  ): Promise<AdminMenuItem> {
    const response = await this.apiAuthService.requestJson<{ item: AdminMenuItem }>(
      `/admin/my-menus/${encodeURIComponent(menuId)}/items`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    return response.item;
  }

  async updateMenuItem(
    menuId: string,
    itemId: string,
    payload: {
      name?: string;
      description?: string;
      price?: number;
      prepTimeMinutes?: number;
      category?: string;
      isAvailable?: boolean;
      ingredientIds?: string[];
    }
  ): Promise<AdminMenuItem> {
    const response = await this.apiAuthService.requestJson<{ item: AdminMenuItem }>(
      `/admin/my-menus/${encodeURIComponent(menuId)}/items/${encodeURIComponent(itemId)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    return response.item;
  }

  async deleteMenuItem(menuId: string, itemId: string): Promise<void> {
    await this.apiAuthService.requestJson<unknown>(
      `/admin/my-menus/${encodeURIComponent(menuId)}/items/${encodeURIComponent(itemId)}`,
      {
        method: 'DELETE',
      }
    );
  }

  async listMyCapacitySlots(from: string, to: string): Promise<AdminCapacitySlot[]> {
    const params = new URLSearchParams({ from, to });
    const response = await this.apiAuthService.requestJson<{ items?: AdminCapacitySlot[] }>(
      `/admin/my-capacity-slots?${params.toString()}`,
      { method: 'GET' }
    );

    return Array.isArray(response.items) ? response.items : [];
  }

  async upsertMyCapacitySlotsBulk(payload: {
    startAt: string;
    endAt: string;
    defaultCapacityPerSlot: number;
    isOpen: boolean;
  }): Promise<void> {
    await this.apiAuthService.requestJson<{ slotCount: number }>('/admin/my-capacity-slots/bulk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async listMyClosures(): Promise<AdminClosure[]> {
    const response = await this.apiAuthService.requestJson<{ items?: AdminClosure[] }>('/admin/my-closures', {
      method: 'GET',
    });

    return Array.isArray(response.items) ? response.items : [];
  }

  async createMyClosure(payload: {
    startAt: string;
    endAt: string;
    reason: string;
    cancelExistingReservations: boolean;
  }): Promise<AdminClosure> {
    const response = await this.apiAuthService.requestJson<{ item: AdminClosure }>('/admin/my-closures', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    return response.item;
  }

  async reopenMyClosure(closureId: string): Promise<AdminClosure> {
    const response = await this.apiAuthService.requestJson<{ item: AdminClosure }>(
      `/admin/my-closures/${encodeURIComponent(closureId)}/reopen`,
      {
        method: 'POST',
      }
    );

    return response.item;
  }
}
