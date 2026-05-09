import { Injectable } from '@angular/core';
import { ApiAuthService } from './api-auth.service';

export interface SuperadminAdminListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'admin' | 'superadmin';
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
  firstName?: string;
  lastName?: string;
  email: string;
  confirmEmail: string;
  tempPassword: string;
  confirmTempPassword: string;
  adminPassword: string;
  phone?: string;
  restaurantId?: string;
}

export interface UpdateAdminPayload {
  firstName?: string;
  lastName?: string;
  email: string;
  confirmEmail: string;
  phone?: string;
  restaurantId?: string;
  adminPassword: string;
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

  async createAdmin(payload: CreateAdminPayload): Promise<{ id: string; email?: string } | null> {
    const response = await this.apiAuthService.requestJson<{ admin?: { id: string; email?: string } }>('/superadmin/admins', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.admin?.id) {
      return null;
    }

    return {
      id: response.admin.id,
      email: response.admin.email,
    };
  }

  async updateAdmin(adminId: string, payload: UpdateAdminPayload): Promise<void> {
    await this.apiAuthService.requestJson<{ admin: { id: string } }>(
      `/superadmin/admins/${encodeURIComponent(adminId)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );
  }

  async deleteAdmin(adminId: string, adminPassword: string): Promise<void> {
    await this.apiAuthService.requestJson<{ deleted: boolean }>(
      `/superadmin/admins/${encodeURIComponent(adminId)}`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ adminPassword }),
      }
    );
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
