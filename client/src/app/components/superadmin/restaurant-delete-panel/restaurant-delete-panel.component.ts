import { ChangeDetectorRef, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AdminApiService } from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

@Component({
  selector: 'app-restaurant-delete-panel',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './restaurant-delete-panel.component.html',
  styleUrl: './restaurant-delete-panel.component.scss',
})
export class RestaurantDeletePanelComponent {
  private readonly formBuilder = inject(FormBuilder);

  @Input() restaurantId = '';
  @Input() restaurantName = '';

  @Output() deleted = new EventEmitter<void>();

  readonly deleteForm = this.formBuilder.nonNullable.group({
    adminPassword: ['', [Validators.required]],
  });

  isDeleting = false;
  statusType: '' | 'error' | 'success' = '';
  statusMessage = '';
  showPassword = false;

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly cdr: ChangeDetectorRef,
  ) {
    this.deleteForm.controls.adminPassword.valueChanges.subscribe(() => {
      this.clearPasswordServerError();
    });
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  async deleteRestaurant() {
    if (this.isDeleting) {
      return;
    }

    this.statusType = '';
    this.statusMessage = '';

    if (!this.restaurantId.trim()) {
      this.statusType = 'error';
      this.statusMessage = 'Előbb válassz éttermet a törléshez.';
      return;
    }

    if (this.deleteForm.invalid) {
      this.deleteForm.markAllAsTouched();
      return;
    }

    const adminPassword = this.deleteForm.controls.adminPassword.value.trim();
    this.isDeleting = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.removeRestaurantPermanently(this.restaurantId, adminPassword);
      this.statusType = 'success';
      this.statusMessage = 'Az étterem véglegesen törlésre került.';
      this.deleteForm.reset({ adminPassword: '' });
      this.deleted.emit();
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült törölni az éttermet.');
      if (message.toLowerCase().includes('jelszó')) {
        this.setPasswordServerError(message);
        this.statusType = '';
        this.statusMessage = '';
      } else {
        this.statusType = 'error';
        this.statusMessage = message;
      }
    } finally {
      this.isDeleting = false;
      this.cdr.markForCheck();
    }
  }

  getPasswordError(): string {
    const control = this.deleteForm.controls.adminPassword;
    if (!control.touched || !control.invalid) {
      return '';
    }

    if (control.hasError('server')) {
      return String(control.getError('server'));
    }

    if (control.hasError('required')) {
      return 'A törléshez jelszó megadása kötelező.';
    }

    return '';
  }

  private setPasswordServerError(message: string) {
    const control = this.deleteForm.controls.adminPassword;
    control.setErrors({ ...(control.errors || {}), server: message });
    control.markAsTouched();
  }

  private clearPasswordServerError() {
    const control = this.deleteForm.controls.adminPassword;
    const errors = control.errors;

    if (!errors || !Object.prototype.hasOwnProperty.call(errors, 'server')) {
      return;
    }

    const { server, ...rest } = errors;
    void server;
    control.setErrors(Object.keys(rest).length > 0 ? rest : null);
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof ApiRequestError && error.message) {
      return error.message;
    }

    if (error instanceof Error && error.message) {
      return error.message;
    }

    return fallback;
  }
}
