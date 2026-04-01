import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';

export const API_BASE_URL = 'http://localhost:3000/api';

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

    const refreshed = await this.authService.refreshSession();
    if (!refreshed) {
      return firstResponse;
    }

    return createRequest();
  }
}
