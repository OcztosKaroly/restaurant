import { Injectable } from '@angular/core';
import { ApiAuthService } from './api-auth.service';

export interface SuperadminAdminListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'admin';
  managedRestaurant: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
}

export interface SuperadminRestaurantOption {
  id: string;
  name: string;
  isActive: boolean;
  location?: {
    city?: string;
    address?: string;
  } | null;
}

export interface CreateAdminPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  tempPassword: string;
  restaurantId?: string;
}

@Injectable({ providedIn: 'root' })
export class SuperadminApiService {
  constructor(private readonly apiAuthService: ApiAuthService) {}

  async listAdmins(): Promise<SuperadminAdminListItem[]> {
    const response = await this.apiAuthService.requestJson<{ items?: SuperadminAdminListItem[] }>('/superadmin/admins', {
      method: 'GET',
    });

    return Array.isArray(response.items) ? response.items : [];
  }

  async createAdmin(payload: CreateAdminPayload): Promise<void> {
    await this.apiAuthService.requestJson<{ admin: { id: string } }>('/superadmin/admins', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async assignRestaurant(adminId: string, restaurantId: string): Promise<void> {
    await this.apiAuthService.requestJson<{ admin: { id: string } }>(
      `/superadmin/admins/${encodeURIComponent(adminId)}/assign-restaurant`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ restaurantId }),
      }
    );
  }

  async listRestaurantOptions(limit = 50): Promise<SuperadminRestaurantOption[]> {
    const response = await this.apiAuthService.requestJson<{
      items?: SuperadminRestaurantOption[];
    }>(`/restaurants?offset=0&limit=${limit}`, {
      method: 'GET',
    });

    return Array.isArray(response.items) ? response.items : [];
  }
}
