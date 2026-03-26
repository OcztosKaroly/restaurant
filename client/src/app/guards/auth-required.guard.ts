import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

function resolveAuthRequiredAccess() {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isAuthenticated() ? true : router.createUrlTree(['/login']);
}

export const authRequiredCanMatch: CanMatchFn = () => {
  return resolveAuthRequiredAccess();
};

export const authRequiredCanActivate: CanActivateFn = () => {
  return resolveAuthRequiredAccess();
};
