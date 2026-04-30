import { Injectable } from '@angular/core';
import { ApiAuthService, resolveBackendAssetUrl } from './api-auth.service';

export type AdminReservationStatus = 'active' | 'cancelled' | 'completed' | 'no_show';

export interface AdminRestaurant {
  id: string;
  name: string;
  slug?: string;
  imageUrl?: string;
  location: {
    city: string;
    address: string;
  };
  services: string[];
  openingHoursWeekly: Array<{
    day: number;
    open: string;
    close: string;
  }>;
  defaultCapacityPerSlot: number;
  isActive: boolean;
  updatedAt?: string;
}

export interface StaffRestaurantOption {
  id: string;
  name: string;
  isActive: boolean;
  location?: {
    city?: string;
    address?: string;
  } | null;
}

export interface UpdateMyRestaurantPayload {
  adminPassword: string;
  name?: string;
  location?: {
    city: string;
    address: string;
  };
  services?: string[];
  openingHoursWeekly?: Array<{
    day: number;
    open: string;
    close: string;
  }>;
  defaultCapacityPerSlot?: number;
  isActive?: boolean;
}

export interface CreateSuperadminRestaurantPayload {
  name: string;
  location: {
    city: string;
    address: string;
  };
  services?: string[];
  openingHoursWeekly?: Array<{
    day: number;
    open: string;
    close: string;
  }>;
  defaultCapacityPerSlot: number;
  isActive?: boolean;
  adminPassword: string;
}

export interface AdminRestaurantAssignedAdmin {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface AdminReservationListItem {
  id: string;
  partySize: number;
  startAt: string;
  endAt: string;
  status: AdminReservationStatus;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  reservationFee: number;
  cancelReason: string;
  createdAt: string;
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
  paymentStatus?: 'pending' | 'paid' | 'refunded';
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

export interface AdminDish {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  price: number;
  prepTimeMinutes: number;
  category: string;
  ingredientIds: string[];
  ingredients: AdminIngredientOption[];
  usageCount: number;
  usedByManagedRestaurant: boolean;
}

export interface AdminDishListResult {
  items: AdminDish[];
  hasManagedRestaurant: boolean;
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

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  constructor(private readonly apiAuthService: ApiAuthService) {}

  private withRestaurantQuery(path: string, restaurantId?: string): string {
    const cleaned = typeof restaurantId === 'string' ? restaurantId.trim() : '';
    if (!cleaned) {
      return path;
    }

    return `${path}${path.includes('?') ? '&' : '?'}restaurantId=${encodeURIComponent(cleaned)}`;
  }

  async listRestaurantOptions(): Promise<StaffRestaurantOption[]> {
    const response = await this.apiAuthService.requestJson<{ items?: StaffRestaurantOption[] }>('/admin/restaurant-options', {
      method: 'GET',
    });

    return Array.isArray(response.items) ? response.items : [];
  }

  async getMyRestaurant(restaurantId?: string): Promise<AdminRestaurant> {
    const response = await this.apiAuthService.requestJson<{ item: AdminRestaurant }>(this.withRestaurantQuery('/admin/my-restaurant', restaurantId), {
      method: 'GET',
    });

    return {
      ...response.item,
      imageUrl: resolveBackendAssetUrl(response.item.imageUrl),
    };
  }

  async listMyRestaurantAssignedAdmins(restaurantId?: string): Promise<AdminRestaurantAssignedAdmin[]> {
    const response = await this.apiAuthService.requestJson<{ items?: AdminRestaurantAssignedAdmin[] }>(
      this.withRestaurantQuery('/admin/my-restaurant/admins', restaurantId),
      {
        method: 'GET',
      }
    );

    return Array.isArray(response.items) ? response.items : [];
  }

  async updateMyRestaurant(payload: UpdateMyRestaurantPayload, restaurantId?: string): Promise<AdminRestaurant> {
    const response = await this.apiAuthService.requestJson<{ item: AdminRestaurant }>(this.withRestaurantQuery('/admin/my-restaurant', restaurantId), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...payload, ...(restaurantId ? { restaurantId } : {}) }),
    });

    return {
      ...response.item,
      imageUrl: resolveBackendAssetUrl(response.item.imageUrl),
    };
  }

  async createRestaurantAsSuperadmin(payload: CreateSuperadminRestaurantPayload): Promise<AdminRestaurant> {
    const response = await this.apiAuthService.requestJson<{ item: AdminRestaurant }>(
      '/superadmin/restaurants',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    return {
      ...response.item,
      imageUrl: resolveBackendAssetUrl(response.item.imageUrl),
    };
  }

  async listMyReservations(filters: AdminReservationFilter = {}, restaurantId?: string): Promise<AdminReservationListItem[]> {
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

    if (filters.paymentStatus) {
      params.set('paymentStatus', filters.paymentStatus);
    }

    if (restaurantId?.trim()) {
      params.set('restaurantId', restaurantId.trim());
    }

    const query = params.toString();
    const response = await this.apiAuthService.requestJson<{ items?: AdminReservationListItem[] }>(
      `/admin/my-reservations${query ? `?${query}` : ''}`,
      { method: 'GET' }
    );

    return Array.isArray(response.items) ? response.items : [];
  }

  async getReservationDetails(reservationId: string, restaurantId?: string): Promise<AdminReservationDetails> {
    const response = await this.apiAuthService.requestJson<{ item: AdminReservationDetails }>(
      this.withRestaurantQuery(`/admin/my-reservations/${encodeURIComponent(reservationId)}`, restaurantId),
      { method: 'GET' }
    );

    return response.item;
  }

  async confirmReservationViewAccess(reservationId: string, adminPassword: string, restaurantId?: string): Promise<void> {
    await this.apiAuthService.requestJson<{ ok: boolean }>(
      `/admin/my-reservations/${encodeURIComponent(reservationId)}/confirm-view`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminPassword, ...(restaurantId ? { restaurantId } : {}) }),
      }
    );
  }

  async cancelReservation(reservationId: string, reason: string, adminPassword = '', restaurantId?: string): Promise<void> {
    await this.apiAuthService.requestJson<{ id: string }>(
      `/admin/my-reservations/${encodeURIComponent(reservationId)}/cancel`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason, adminPassword, ...(restaurantId ? { restaurantId } : {}) }),
      }
    );
  }

  async revealReservationContactField(
    reservationId: string,
    adminPassword: string,
    field: 'name' | 'email' | 'phone',
    restaurantId?: string
  ): Promise<string> {
    const response = await this.apiAuthService.requestJson<{ field: 'name' | 'email' | 'phone'; value: string }>(
      `/admin/my-reservations/${encodeURIComponent(reservationId)}/reveal-contact`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminPassword, field, ...(restaurantId ? { restaurantId } : {}) }),
      }
    );

    return typeof response.value === 'string' ? response.value : '';
  }

  async listMyDishes(restaurantId?: string): Promise<AdminDishListResult> {
    const response = await this.apiAuthService.requestJson<{ items?: AdminDish[]; hasManagedRestaurant?: boolean }>(this.withRestaurantQuery('/admin/my-dishes', restaurantId), {
      method: 'GET',
    });

    return {
      items: Array.isArray(response.items)
        ? response.items.map(item => ({
          ...item,
          imageUrl: resolveBackendAssetUrl(item.imageUrl),
        }))
        : [],
      hasManagedRestaurant: response.hasManagedRestaurant !== false,
    };
  }
  
  async listIngredientOptions(): Promise<AdminIngredientOption[]> {
    const response = await this.apiAuthService.requestJson<{ items?: AdminIngredientOption[] }>('/admin/ingredient-options', {
      method: 'GET',
    });

    return Array.isArray(response.items) ? response.items : [];
  }

  async createDish(
    payload: {
      name: string;
      description: string;
      price: number;
      prepTimeMinutes: number;
      category: string;
      ingredientIds: string[];
    },
    restaurantId?: string
  ): Promise<AdminDish> {
    const response = await this.apiAuthService.requestJson<{ item: AdminDish }>(
      '/admin/my-dishes',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...payload, ...(restaurantId ? { restaurantId } : {}) }),
      }
    );

    return response.item;
  }

  async uploadDishImage(dishId: string, file: File, restaurantId?: string): Promise<string> {
    const form = new FormData();
    form.append('image', file);
    const path = this.withRestaurantQuery(`/admin/my-dishes/${encodeURIComponent(dishId)}/image`, restaurantId);
    const response = await this.apiAuthService.requestJson<{ imageUrl?: string }>(path, {
      method: 'POST',
      body: form,
    });

    return resolveBackendAssetUrl(response.imageUrl);
  }

  async uploadRestaurantImage(restaurantId: string, file: File): Promise<string> {
    const form = new FormData();
    form.append('image', file);
    const response = await this.apiAuthService.requestJson<{ imageUrl?: string }>(`/superadmin/restaurants/${encodeURIComponent(restaurantId)}/image`, {
      method: 'POST',
      body: form,
    });

    return resolveBackendAssetUrl(response.imageUrl);
  }

  async attachDishToMyRestaurant(dishId: string, restaurantId?: string): Promise<AdminDish> {
    const response = await this.apiAuthService.requestJson<{ item: AdminDish }>(
      `/admin/my-dishes/${encodeURIComponent(dishId)}/attach`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...(restaurantId ? { restaurantId } : {}) }),
      }
    );

    return response.item;
  }

  async updateDish(
    dishId: string,
    payload: {
      name?: string;
      description?: string;
      price?: number;
      prepTimeMinutes?: number;
      category?: string;
      ingredientIds?: string[];
      adminPassword: string;
    }
  ): Promise<AdminDish> {
    const response = await this.apiAuthService.requestJson<{ item: AdminDish }>(
      `/admin/my-dishes/${encodeURIComponent(dishId)}`,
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

  async removeDishFromMyRestaurant(dishId: string, adminPassword: string, restaurantId?: string): Promise<void> {
    await this.apiAuthService.requestJson<unknown>(
      `/admin/my-dishes/${encodeURIComponent(dishId)}`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminPassword, ...(restaurantId ? { restaurantId } : {}) }),
      }
    );
  }

  async removeDishPermanently(dishId: string, adminPassword: string): Promise<{ removedFromRestaurantCount: number }> {
    const response = await this.apiAuthService.requestJson<{ removedFromRestaurantCount?: number }>(
      `/admin/my-dishes/${encodeURIComponent(dishId)}/permanent`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminPassword }),
      }
    );

    return {
      removedFromRestaurantCount: Number(response.removedFromRestaurantCount || 0),
    };
  }

  async removeRestaurantPermanently(restaurantId: string, adminPassword: string): Promise<void> {
    await this.apiAuthService.requestJson<unknown>(
      `/superadmin/restaurants/${encodeURIComponent(restaurantId)}`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminPassword }),
      }
    );
  }

  async listMyCapacitySlots(from: string, to: string, restaurantId?: string): Promise<AdminCapacitySlot[]> {
    const params = new URLSearchParams({ from, to, ...(restaurantId?.trim() ? { restaurantId: restaurantId.trim() } : {}) });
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
  }, restaurantId?: string): Promise<void> {
    await this.apiAuthService.requestJson<{ slotCount: number }>('/admin/my-capacity-slots/bulk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...payload, ...(restaurantId ? { restaurantId } : {}) }),
    });
  }
}
