import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';

export const API_BASE_URL = 'http://localhost:3000/api';

export function resolveBackendAssetUrl(assetUrl: string | null | undefined): string {
  if (typeof assetUrl !== 'string') {
    return '';
  }

  const trimmed = assetUrl.trim();
  if (!trimmed) {
    return '';
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const backendBaseUrl = API_BASE_URL.replace(/\/api$/, '');
  return `${backendBaseUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details: string = ''
  ) {
    super(message);
  }
}

@Injectable({ providedIn: 'root' })
export class ApiAuthService {
  constructor(private readonly authService: AuthService) {}

  private async shouldRetryAfterUnauthorized(response: Response): Promise<boolean> {
    if (!this.authService.authToken()) {
      return false;
    }

    const payload = await response.clone().json().catch(() => null) as { error?: string } | null;
    const errorMessage = typeof payload?.error === 'string' ? payload.error.toLowerCase() : '';
    if (!errorMessage) {
      return true;
    }

    return [
      'hitelesites',
      'hitelesítés',
      'munkamenet',
      'session',
      'token',
      'lejar',
      'lejár',
    ].some(token => errorMessage.includes(token));
  }

  async requestJson<TResponse>(
    path: string,
    init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> } = {}
  ): Promise<TResponse> {
    const response = await this.request(path, init);
    const body = await response.json().catch(() => null) as {
      error?: string;
      details?: string;
    } & TResponse | null;

    if (!response.ok) {
      const message = body && typeof body.error === 'string' && body.error
        ? body.error
        : 'A kért művelet nem sikerült.';
      const details = body && typeof body.details === 'string' ? body.details : '';
      throw new ApiRequestError(message, response.status, details);
    }

    return (body || {}) as TResponse;
  }

  private async request(
    path: string,
    init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> }
  ): Promise<Response> {
    if (!this.authService.authToken() && this.authService.currentUser()) {
      await this.authService.refreshSession();
    }

    const createRequest = () => fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...(init.headers || {}),
        ...this.authService.getAuthorizationHeader(),
      },
    });

    const firstResponse = await createRequest();
    if (firstResponse.status !== 401) {
      return firstResponse;
    }

    const shouldRetry = await this.shouldRetryAfterUnauthorized(firstResponse);
    if (!shouldRetry) {
      return firstResponse;
    }

    const refreshed = await this.authService.refreshSession();
    if (!refreshed) {
      return firstResponse;
    }

    return createRequest();
  }
}
