import { Injectable } from '@angular/core';
import { ApiAuthService } from './api-auth.service';

export interface DietaryFlag {
  id: string;
  key: string;
  label: string;
  type: 'allergy' | 'sensitivity';
}

export interface UserPreferences {
  favoriteRestaurantIds: string[];
  allergyFlagIds: string[];
  sensitivityFlagIds: string[];
  allFlags: DietaryFlag[];
}

@Injectable({ providedIn: 'root' })
export class UserPreferencesService {
  constructor(private readonly apiAuthService: ApiAuthService) {}

  async getUserPreferences(): Promise<UserPreferences> {
    return this.apiAuthService.requestJson<UserPreferences>('/user/preferences');
  }

  async updateUserPreferences(update: {
    favoriteRestaurantIds?: string[];
    allergyFlagIds?: string[];
    sensitivityFlagIds?: string[];
  }): Promise<UserPreferences> {
    return this.apiAuthService.requestJson<UserPreferences>(
      '/user/preferences',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update),
      }
    );
  }
}
