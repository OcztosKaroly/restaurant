import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

function resolveGuestOnlyAccess() {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isAuthenticated() ? router.createUrlTree(['/']) : true;
}

export const guestOnlyCanMatch: CanMatchFn = () => {
  return resolveGuestOnlyAccess();
};

export const guestOnlyCanActivate: CanActivateFn = () => {
  return resolveGuestOnlyAccess();
};
