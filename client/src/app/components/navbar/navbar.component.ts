import { Component, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { AuthRole, AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDividerModule,
  ],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  @ViewChild('mobileMenuTrigger')
  private mobileMenuTrigger?: MatMenuTrigger;

  readonly isAuthenticated;
  readonly currentUser;

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {
    this.isAuthenticated = this.authService.isAuthenticated;
    this.currentUser = this.authService.currentUser;
  }

  getCurrentRole(): AuthRole | null {
    return this.currentUser()?.role || null;
  }

  isUserRole(): boolean {
    return this.getCurrentRole() === 'user';
  }

  isAdminRole(): boolean {
    return this.getCurrentRole() === 'admin';
  }

  isSuperadminRole(): boolean {
    return this.getCurrentRole() === 'superadmin';
  }

  isStaffRole(): boolean {
    return this.isAdminRole() || this.isSuperadminRole();
  }

  showPublicCatalogEntry(): boolean {
    return !this.isStaffRole();
  }

  showBookingEntry(): boolean {
    return !this.isAuthenticated() || this.isUserRole();
  }

  getDisplayName() {
    const user = this.currentUser();
    if (!user) {
      return '';
    }

    return `${user.lastName} ${user.firstName}`.trim();
  }

  async logout() {
    await this.authService.logout();
    await this.router.navigate(['/']);
  }

  @HostListener('window:resize')
  onWindowResize() {
    this.mobileMenuTrigger?.closeMenu();
  }
}
