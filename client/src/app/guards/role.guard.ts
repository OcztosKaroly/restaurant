import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { AuthRole, AuthService } from '../services/auth.service';

function redirectByRole(role: AuthRole | null, router: Router) {
  if (role === 'admin') {
    return router.createUrlTree(['/admin/dashboard']);
  }

  if (role === 'superadmin') {
    return router.createUrlTree(['/superadmin/dashboard']);
  }

  return router.createUrlTree(['/']);
}

function resolveUserOnlyAccess() {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const role = authService.currentUser()?.role || null;
  if (role === 'user') {
    return true;
  }

  return redirectByRole(role, router);
}

function resolveStaffOnlyAccess() {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const role = authService.currentUser()?.role || null;
  if (role === 'admin' || role === 'superadmin') {
    return true;
  }

  return router.createUrlTree(['/']);
}

function resolveSuperadminOnlyAccess() {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const role = authService.currentUser()?.role || null;
  if (role === 'superadmin') {
    return true;
  }

  if (role === 'admin') {
    return router.createUrlTree(['/admin/dashboard']);
  }

  return router.createUrlTree(['/']);
}

function resolveNonStaffAccess() {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return true;
  }

  const role = authService.currentUser()?.role || null;
  if (role === 'admin' || role === 'superadmin') {
    return redirectByRole(role, router);
  }

  return true;
}

export const userOnlyCanMatch: CanMatchFn = () => {
  return resolveUserOnlyAccess();
};

export const userOnlyCanActivate: CanActivateFn = () => {
  return resolveUserOnlyAccess();
};

export const staffOnlyCanMatch: CanMatchFn = () => {
  return resolveStaffOnlyAccess();
};

export const staffOnlyCanActivate: CanActivateFn = () => {
  return resolveStaffOnlyAccess();
};

export const superadminOnlyCanMatch: CanMatchFn = () => {
  return resolveSuperadminOnlyAccess();
};

export const superadminOnlyCanActivate: CanActivateFn = () => {
  return resolveSuperadminOnlyAccess();
};

export const nonStaffCanMatch: CanMatchFn = () => {
  return resolveNonStaffAccess();
};

export const nonStaffCanActivate: CanActivateFn = () => {
  return resolveNonStaffAccess();
};
