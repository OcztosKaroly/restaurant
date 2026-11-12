import { AuthService, AuthUser } from './auth.service';

const testUser: AuthUser = {
  id: 'user-123',
  firstName: 'Test',
  lastName: 'User',
  email: 'user@example.test',
  phone: '+3612345678',
  role: 'user',
};

function createResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('AuthService', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  /**
   * Verifies that persistent sessions update reactive state and use local
   * storage while removing the session-storage representation.
   */
  it('stores persistent sessions in local storage', () => {
    const service = new AuthService();

    service.setSession(testUser, 'access-token', true);

    expect(service.currentUser()).toEqual(testUser);
    expect(service.authToken()).toBe('access-token');
    expect(service.isAuthenticated()).toBe(true);
    expect(JSON.parse(localStorage.getItem('restaurant.auth.user') || '')).toEqual(testUser);
    expect(sessionStorage.getItem('restaurant.auth.user')).toBeNull();
  });

  /**
   * Verifies that non-persistent sessions are isolated to session storage and
   * do not leave a local-storage login behind.
   */
  it('stores non-persistent sessions in session storage', () => {
    const service = new AuthService();

    service.setSession(testUser, 'access-token', false);

    expect(JSON.parse(sessionStorage.getItem('restaurant.auth.user') || '')).toEqual(testUser);
    expect(localStorage.getItem('restaurant.auth.user')).toBeNull();
  });

  /**
   * Verifies that the API authorization header reflects the current token and
   * remains empty before a session has been established.
   */
  it('returns an authorization header only for an active token', () => {
    const service = new AuthService();

    expect(service.getAuthorizationHeader()).toEqual({});

    service.setSession(testUser, 'access-token', false);

    expect(service.getAuthorizationHeader()).toEqual({
      Authorization: 'Bearer access-token',
    });
  });

  /**
   * Verifies that local authentication state is cleared even when the logout
   * request fails, which is the service's documented recovery behavior.
   */
  it('clears local state when logout cannot reach the API', async () => {
    const service = new AuthService();
    const originalFetch = globalThis.fetch;
    service.setSession(testUser, 'access-token', false);
    globalThis.fetch = async () => {
      throw new Error('network unavailable');
    };

    try {
      await service.logout();
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(service.currentUser()).toBeNull();
    expect(service.authToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('restaurant.auth.user')).toBeNull();
  });

  /**
   * Verifies that a valid refresh response restores the user and access token
   * while preserving the existing persistence mode.
   */
  it('restores a session from a valid refresh response', async () => {
    const service = new AuthService();
    const originalFetch = globalThis.fetch;
    service.setUser(testUser);
    globalThis.fetch = async () => createResponse({
      user: testUser,
      token: 'refreshed-access-token',
    });

    try {
      await expect(service.refreshSession()).resolves.toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(service.currentUser()).toEqual(testUser);
    expect(service.authToken()).toBe('refreshed-access-token');
    expect(service.isAuthenticated()).toBe(true);
  });

  /**
   * Verifies that an incomplete refresh response is rejected and cannot leave
   * stale credentials in the client state.
   */
  it('clears state when a refresh response has no usable token', async () => {
    const service = new AuthService();
    const originalFetch = globalThis.fetch;
    service.setSession(testUser, 'old-access-token', false);
    globalThis.fetch = async () => createResponse({
      user: testUser,
      token: '',
    });

    try {
      await expect(service.refreshSession()).resolves.toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(service.currentUser()).toBeNull();
    expect(service.authToken()).toBeNull();
    expect(sessionStorage.getItem('restaurant.auth.user')).toBeNull();
  });
});
