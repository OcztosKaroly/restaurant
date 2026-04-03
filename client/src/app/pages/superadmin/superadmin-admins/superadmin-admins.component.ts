import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import {
  CreateAdminPayload,
  SuperadminAdminListItem,
  SuperadminApiService,
  SuperadminRestaurantOption,
} from '../../../services/superadmin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

@Component({
  selector: 'app-superadmin-admins',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './superadmin-admins.component.html',
  styleUrl: './superadmin-admins.component.scss',
})
export class SuperadminAdminsComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly createForm = this.formBuilder.nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s\-()]{7,25}$/)]],
    tempPassword: ['', [Validators.required, Validators.minLength(8)]],
    restaurantId: [''],
  });

  admins: SuperadminAdminListItem[] = [];
  restaurantOptions: SuperadminRestaurantOption[] = [];
  selectedRestaurantByAdminId: Record<string, string> = {};

  isLoading = false;
  isSubmitting = false;
  actionInProgressByAdminId: Record<string, boolean> = {};
  errorMessage = '';
  successMessage = '';

  constructor(
    private readonly superadminApiService: SuperadminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const [admins, restaurants] = await Promise.all([
        this.superadminApiService.listAdmins(),
        this.superadminApiService.listRestaurantOptions(),
      ]);

      this.admins = admins;
      this.restaurantOptions = restaurants;

      const selected: Record<string, string> = {};
      for (const admin of this.admins) {
        selected[admin.id] = admin.managedRestaurant?.id || '';
      }
      this.selectedRestaurantByAdminId = selected;
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni az admin felület adatait.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  async createAdmin() {
    if (this.isSubmitting) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    const formValue = this.createForm.getRawValue();
    const payload: CreateAdminPayload = {
      firstName: formValue.firstName.trim(),
      lastName: formValue.lastName.trim(),
      email: formValue.email.trim().toLowerCase(),
      phone: formValue.phone.trim(),
      tempPassword: formValue.tempPassword,
      ...(formValue.restaurantId ? { restaurantId: formValue.restaurantId } : {}),
    };

    this.isSubmitting = true;
    this.cdr.markForCheck();

    try {
      await this.superadminApiService.createAdmin(payload);
      this.successMessage = 'Az admin felhasználó sikeresen létrejött.';
      this.createForm.reset({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        tempPassword: '',
        restaurantId: '',
      });
      await this.loadData();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült létrehozni az admin felhasználót.');
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }

  async assignRestaurant(adminId: string) {
    const restaurantId = this.selectedRestaurantByAdminId[adminId] || '';
    if (!restaurantId) {
      this.errorMessage = 'Válassz éttermet a hozzárendeléshez.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.actionInProgressByAdminId[adminId] = true;
    this.cdr.markForCheck();

    try {
      await this.superadminApiService.assignRestaurant(adminId, restaurantId);
      this.successMessage = 'Az admin hozzárendelése sikeres.';
      await this.loadData();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült az admin hozzárendelése.');
    } finally {
      this.actionInProgressByAdminId[adminId] = false;
      this.cdr.markForCheck();
    }
  }

  getRestaurantLabel(restaurant: SuperadminRestaurantOption): string {
    const city = restaurant.location?.city ? `, ${restaurant.location.city}` : '';
    const activity = restaurant.isActive ? '' : ' (inaktív)';
    return `${restaurant.name}${city}${activity}`;
  }

  formatDateTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '-';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}.${month}.${day} ${hour}:${minute}`;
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
