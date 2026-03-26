import { Injectable, computed, signal } from '@angular/core';

export type AuthRole = 'user' | 'admin' | 'superadmin';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: AuthRole;
}

const AUTH_STORAGE_KEY = 'restaurant.auth.user';
const AUTH_PERSISTENCE_KEY = 'restaurant.auth.persistence';
const API_BASE_URL = 'http://localhost:3000/api';
type AuthPersistenceMode = 'local' | 'session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUserSignal = signal<AuthUser | null>(this.loadStoredUser());
  private readonly authTokenSignal = signal<string | null>(null);
  private readonly initializedSignal = signal(false);
  private initializePromise: Promise<void> | null = null;

  readonly currentUser = computed(() => this.currentUserSignal());
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null && this.authTokenSignal() !== null);
  readonly isInitialized = computed(() => this.initializedSignal());
  readonly authToken = computed(() => this.authTokenSignal());

  async initializeSession(): Promise<void> {
    if (this.initializePromise) {
      return this.initializePromise;
    }

    this.initializePromise = (async () => {
      if (this.hasSessionHint()) {
        await this.refreshSession();
      }
      this.initializedSignal.set(true);
    })();

    return this.initializePromise;
  }

  setSession(user: AuthUser, token: string, isPersistent: boolean) {
    this.currentUserSignal.set(user);
    this.authTokenSignal.set(token);
    this.storeUser(user, isPersistent ? 'local' : 'session');
  }

  setUser(user: AuthUser) {
    this.currentUserSignal.set(user);
    this.storeUser(user, this.loadPersistenceMode());
  }

  async logout() {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // If logout API fails, local auth state still must be cleared.
    }

    this.clearAuthState();
  }

  getAuthorizationHeader(): Record<string, string> {
    const token = this.authTokenSignal();
    if (!token) {
      return {};
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  }

  async refreshSession(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        this.clearAuthState();
        return false;
      }

      const body = await response.json().catch(() => null) as {
        user?: AuthUser;
        token?: string;
      } | null;

      if (!body?.user || typeof body.token !== 'string' || !body.token.trim()) {
        this.clearAuthState();
        return false;
      }

      const persistenceMode = this.loadPersistenceMode();
      this.currentUserSignal.set(body.user);
      this.authTokenSignal.set(body.token);
      this.storeUser(body.user, persistenceMode);
      return true;
    } catch {
      return false;
    }
  }

  private loadStoredUser(): AuthUser | null {
    try {
      const mode = this.loadPersistenceMode();
      const sourceStorage = mode === 'local' ? localStorage : sessionStorage;
      const fallbackStorage = mode === 'local' ? sessionStorage : localStorage;
      const stored = sourceStorage.getItem(AUTH_STORAGE_KEY) || fallbackStorage.getItem(AUTH_STORAGE_KEY);
      if (!stored) {
        return null;
      }

      const parsed = JSON.parse(stored) as Partial<AuthUser>;
      if (
        !parsed ||
        typeof parsed.id !== 'string' ||
        typeof parsed.firstName !== 'string' ||
        typeof parsed.lastName !== 'string' ||
        typeof parsed.email !== 'string' ||
        typeof parsed.phone !== 'string' ||
        (parsed.role !== 'user' && parsed.role !== 'admin' && parsed.role !== 'superadmin')
      ) {
        return null;
      }

      return {
        id: parsed.id,
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        email: parsed.email,
        phone: parsed.phone,
        role: parsed.role,
      };
    } catch {
      return null;
    }
  }

  private storeUser(user: AuthUser, mode: AuthPersistenceMode) {
    const encoded = JSON.stringify(user);

    if (mode === 'local') {
      localStorage.setItem(AUTH_STORAGE_KEY, encoded);
      localStorage.setItem(AUTH_PERSISTENCE_KEY, 'local');
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_PERSISTENCE_KEY);
      return;
    }

    sessionStorage.setItem(AUTH_STORAGE_KEY, encoded);
    sessionStorage.setItem(AUTH_PERSISTENCE_KEY, 'session');
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_PERSISTENCE_KEY);
  }

  private hasSessionHint(): boolean {
    try {
      const hasStoredUser = Boolean(
        localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY)
      );
      const hasPersistence = Boolean(
        localStorage.getItem(AUTH_PERSISTENCE_KEY) || sessionStorage.getItem(AUTH_PERSISTENCE_KEY)
      );
      return hasStoredUser || hasPersistence;
    } catch {
      return false;
    }
  }

  private clearAuthState() {
    this.currentUserSignal.set(null);
    this.authTokenSignal.set(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_PERSISTENCE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_PERSISTENCE_KEY);
  }

  private loadPersistenceMode(): AuthPersistenceMode {
    try {
      const stored = localStorage.getItem(AUTH_PERSISTENCE_KEY) || sessionStorage.getItem(AUTH_PERSISTENCE_KEY);
      return stored === 'local' ? 'local' : 'session';
    } catch {
      return 'session';
    }
  }
}
