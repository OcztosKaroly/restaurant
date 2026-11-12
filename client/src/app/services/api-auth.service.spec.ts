import {
  ApiAuthService,
  ApiRequestError,
  resolveBackendAssetUrl,
} from './api-auth.service';
import { AuthService } from './auth.service';

describe('ApiAuthService helpers', () => {
  /**
   * Verifies that a relative backend asset path becomes an absolute URL for
   * browser rendering and image requests.
   */
  it('resolves a relative backend asset URL', () => {
    expect(resolveBackendAssetUrl('/uploads/dishes/pasta.png')).toBe(
      'http://localhost:3000/uploads/dishes/pasta.png'
    );
  });

  /**
   * Verifies that already absolute asset URLs are preserved without being
   * prefixed with the configured backend origin.
   */
  it('preserves an absolute backend asset URL', () => {
    const assetUrl = 'https://cdn.example.test/images/pasta.png';

    expect(resolveBackendAssetUrl(assetUrl)).toBe(assetUrl);
  });

  /**
   * Verifies that missing or blank asset references produce a safe empty value
   * instead of an invalid browser URL.
   */
  it('returns an empty URL for missing or blank asset references', () => {
    expect(resolveBackendAssetUrl(undefined)).toBe('');
    expect(resolveBackendAssetUrl(null)).toBe('');
    expect(resolveBackendAssetUrl('  ')).toBe('');
  });

  /**
   * Verifies that failed JSON requests expose the backend error message,
   * status, and diagnostic details through the application error type.
   */
  it('converts an unsuccessful JSON response into ApiRequestError', async () => {
    const authService = new AuthService();
    const apiService = new ApiAuthService(authService);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({
      error: 'Érvénytelen kérés.',
      details: 'A tesztadat hibás.',
    }), {
      status: 422,
      headers: { 'Content-Type': 'application/json' },
    });

    let caughtError: unknown;
    try {
      await apiService.requestJson('/test');
    } catch (error) {
      caughtError = error;
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(caughtError).toBeInstanceOf(ApiRequestError);
    if (caughtError instanceof ApiRequestError) {
      expect(caughtError.message).toBe('Érvénytelen kérés.');
      expect(caughtError.status).toBe(422);
      expect(caughtError.details).toBe('A tesztadat hibás.');
    }
  });
});
