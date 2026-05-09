import { ChangeDetectorRef, Component, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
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
  UpdateAdminPayload,
} from '../../../services/superadmin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './admin-settings.component.html',
  styleUrl: './admin-settings.component.scss',
})
export class AdminSettingsComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly editorForm = this.formBuilder.nonNullable.group({
    firstName: ['', [Validators.minLength(2)]],
    lastName: ['', [Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    emailConfirm: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.pattern(/^\+?[\d\s\-()]{7,25}$/)]],
    tempPassword: ['', [Validators.required, Validators.minLength(8)]],
    tempPasswordConfirm: ['', [Validators.required, Validators.minLength(8)]],
    restaurantId: [''],
    adminPassword: ['', [Validators.required]],
  });

  readonly filterForm = this.formBuilder.nonNullable.group({
    search: [''],
    role: ['all' as 'all' | 'admin' | 'superadmin'],
    restaurantStatus: ['all' as 'all' | 'assigned' | 'unassigned'],
    restaurantId: ['all'],
  });

  admins: SuperadminAdminListItem[] = [];
  restaurantOptions: SuperadminRestaurantOption[] = [];
  selectedAdminId = '';

  isLoading = true;
  isSubmitting = false;
  isDeleting = false;
  hideTempPassword = true;
  hideTempPasswordConfirm = true;
  hideAdminPassword = true;
  errorMessage = '';
  successMessage = '';

  @ViewChild('editorFormDirective')
  private editorFormDirective?: FormGroupDirective;

  constructor(
    private readonly superadminApiService: SuperadminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadData();
  }

  get isEditMode(): boolean {
    return Boolean(this.selectedAdminId);
  }

  get selectedAdmin(): SuperadminAdminListItem | null {
    return this.admins.find(admin => admin.id === this.selectedAdminId) || null;
  }

  get filteredAdmins(): SuperadminAdminListItem[] {
    const rawSearch = this.filterForm.controls.search.value.trim().toLowerCase();
    const roleFilter = this.filterForm.controls.role.value;
    const restaurantStatus = this.filterForm.controls.restaurantStatus.value;
    const restaurantIdFilter = this.filterForm.controls.restaurantId.value;

    return [...this.admins]
      .filter(admin => {
        if (roleFilter !== 'all' && admin.role !== roleFilter) {
          return false;
        }

        const hasRestaurant = admin.role === 'superadmin' || Boolean(admin.managedRestaurant);
        if (restaurantStatus === 'assigned' && !hasRestaurant) {
          return false;
        }

        if (restaurantStatus === 'unassigned' && hasRestaurant) {
          return false;
        }

        if (restaurantIdFilter !== 'all') {
          if (admin.role === 'superadmin') {
            return true;
          }

          if (admin.managedRestaurant?.id !== restaurantIdFilter) {
            return false;
          }
        }

        if (rawSearch) {
          const haystack = [admin.email, admin.firstName, admin.lastName]
            .map(value => String(value || '').toLowerCase())
            .join(' ');

          if (!haystack.includes(rawSearch)) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => a.email.localeCompare(b.email, 'hu'));
  }

  getRestaurantStatusLabel(restaurant: SuperadminAdminListItem['managedRestaurant']): string {
    return restaurant?.name || 'Nincs hozzárendelve';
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

      await new Promise(resolve => setTimeout(resolve, 500));

      if (this.selectedAdminId) {
        const selectedAdmin = this.selectedAdmin;
        if (selectedAdmin) {
          this.loadAdminIntoEditor(selectedAdmin);
        } else {
          this.startCreateMode();
        }
      }
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni az admin felület adatait.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  startCreateMode() {
    this.selectedAdminId = '';
    this.isSubmitting = false;
    this.isDeleting = false;
    this.hideTempPassword = true;
    this.hideTempPasswordConfirm = true;
    this.hideAdminPassword = true;
    this.enableTemporaryPasswordFields();
    this.editorForm.controls.email.enable({ emitEvent: false });
    this.editorForm.controls.emailConfirm.enable({ emitEvent: false });
    this.editorForm.controls.restaurantId.enable({ emitEvent: false });
    const resetValue = {
      firstName: '',
      lastName: '',
      email: '',
      emailConfirm: '',
      phone: '',
      tempPassword: '',
      tempPasswordConfirm: '',
      restaurantId: '',
      adminPassword: '',
    };
    this.editorForm.reset(resetValue);
    this.editorFormDirective?.resetForm(resetValue);
    this.clearEditorServerErrors();
    this.editorForm.markAsPristine();
    this.editorForm.markAsUntouched();
  }

  loadAdminIntoEditor(admin: SuperadminAdminListItem) {
    this.selectedAdminId = admin.id;
    this.hideTempPassword = true;
    this.hideTempPasswordConfirm = true;
    this.hideAdminPassword = true;
    this.enableTemporaryPasswordFields(false);
    this.clearEditorServerErrors();
    this.editorForm.controls.email.disable({ emitEvent: false });
    this.editorForm.controls.emailConfirm.disable({ emitEvent: false });
    const resetValue = {
      firstName: admin.firstName || '',
      lastName: admin.lastName || '',
      email: admin.email || '',
      emailConfirm: admin.email || '',
      phone: admin.phone || '',
      tempPassword: '',
      tempPasswordConfirm: '',
      restaurantId: admin.managedRestaurant?.id || '',
      adminPassword: '',
    };
    this.editorForm.reset(resetValue);
    this.editorFormDirective?.resetForm(resetValue);

    if (admin.role === 'superadmin') {
      this.editorForm.controls.restaurantId.disable({ emitEvent: false });
    } else {
      this.editorForm.controls.restaurantId.enable({ emitEvent: false });
    }

    this.editorForm.markAsPristine();
    this.editorForm.markAsUntouched();
  }

  async submitAdmin() {
    if (this.isSubmitting) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.clearEditorServerErrors();

    if (this.editorForm.invalid) {
      this.editorForm.markAllAsTouched();
      return;
    }

    const formValue = this.editorForm.getRawValue();
    const email = formValue.email.trim().toLowerCase();
    const emailConfirm = formValue.emailConfirm.trim().toLowerCase();
    const firstName = formValue.firstName.trim();
    const lastName = formValue.lastName.trim();
    const phone = formValue.phone.trim();
    const tempPassword = formValue.tempPassword;
    const tempPasswordConfirm = formValue.tempPasswordConfirm;
    const adminPassword = formValue.adminPassword.trim();

    if (!this.isEditMode && email !== emailConfirm) {
      this.setControlServerError('emailConfirm', 'Az email cím és a megerősítés nem egyezik.');
      return;
    }

    if (!this.isEditMode && tempPassword !== tempPasswordConfirm) {
      this.setControlServerError('tempPasswordConfirm', 'Az ideiglenes jelszó és a megerősítés nem egyezik.');
      return;
    }

    const payloadBase = {
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      email,
      confirmEmail: this.isEditMode ? email : emailConfirm,
      phone: phone || undefined,
      adminPassword,
      ...(formValue.restaurantId ? { restaurantId: formValue.restaurantId } : {}),
    };

    this.isSubmitting = true;
    this.cdr.markForCheck();

    try {
      if (this.isEditMode) {
        const editedAdminId = this.selectedAdminId;
        const updatePayload: UpdateAdminPayload = {
          ...payloadBase,
          restaurantId: this.editorForm.controls.restaurantId.disabled ? undefined : payloadBase.restaurantId,
        };
        await this.superadminApiService.updateAdmin(editedAdminId, updatePayload);
        this.selectedAdminId = editedAdminId;
        await this.loadData();
        this.editorForm.controls.adminPassword.setValue('');
        this.editorForm.controls.adminPassword.markAsPristine();
        this.editorForm.controls.adminPassword.markAsUntouched();
        this.successMessage = 'Az admin felhasználó módosítása sikeres.';
      } else {
        const createPayload: CreateAdminPayload = {
          ...payloadBase,
          tempPassword,
          confirmTempPassword: tempPasswordConfirm,
        };
        const createdAdmin = await this.superadminApiService.createAdmin(createPayload);
        this.selectedAdminId = createdAdmin?.id || '';
        await this.loadData();

        if (!this.selectedAdminId) {
          const fallback = this.admins.find(item => item.email.toLowerCase() === email);
          if (fallback) {
            this.loadAdminIntoEditor(fallback);
          } else {
            this.startCreateMode();
          }
        }

        this.successMessage = 'Az admin felhasználó sikeresen létrejött.';
      }
    } catch (err) {
      const fallback = this.isEditMode ? 'Nem sikerült menteni az admin felhasználót.' : 'Nem sikerült létrehozni az admin felhasználót.';
      const resolvedMessage = this.resolveErrorMessage(err, fallback);

      if (!this.isEditMode && /foglalt/i.test(resolvedMessage)) {
        this.setControlServerError('email', resolvedMessage);
      } else {
        this.errorMessage = resolvedMessage;
      }
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }

  async deleteSelectedAdmin() {
    if (!this.selectedAdminId || this.isDeleting) {
      return;
    }

    const adminPassword = this.editorForm.controls.adminPassword.value.trim();
    if (!adminPassword) {
      this.editorForm.controls.adminPassword.markAsTouched();
      this.editorForm.controls.adminPassword.setErrors({ ...(this.editorForm.controls.adminPassword.errors || {}), required: true });
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.isDeleting = true;
    this.cdr.markForCheck();

    try {
      await this.superadminApiService.deleteAdmin(this.selectedAdminId, adminPassword);
      this.successMessage = 'Az admin felhasználó törlése sikeres.';
      this.startCreateMode();
      await this.loadData();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült törölni az admin felhasználót.');
    } finally {
      this.isDeleting = false;
      this.cdr.markForCheck();
    }
  }

  resetFilters() {
    this.filterForm.reset({
      search: '',
      role: 'all',
      restaurantStatus: 'all',
      restaurantId: 'all',
    });
  }

  setRoleFilter(value: string) {
    if (value === 'all' || value === 'admin' || value === 'superadmin') {
      this.filterForm.controls.role.setValue(value, { emitEvent: true });
      return;
    }

    this.filterForm.controls.role.setValue('all', { emitEvent: true });
  }

  setRestaurantStatusFilter(value: string) {
    if (value === 'all' || value === 'assigned' || value === 'unassigned') {
      this.filterForm.controls.restaurantStatus.setValue(value, { emitEvent: true });
      return;
    }

    this.filterForm.controls.restaurantStatus.setValue('all', { emitEvent: true });
  }

  setRestaurantFilter(value: string) {
    const validRestaurantIds = new Set(this.restaurantOptions.map(item => item.id));
    if (value === 'all' || validRestaurantIds.has(value)) {
      this.filterForm.controls.restaurantId.setValue(value, { emitEvent: true });
      return;
    }

    this.filterForm.controls.restaurantId.setValue('all', { emitEvent: true });
  }

  toggleTempPasswordVisibility() {
    this.hideTempPassword = !this.hideTempPassword;
  }

  toggleTempPasswordConfirmVisibility() {
    this.hideTempPasswordConfirm = !this.hideTempPasswordConfirm;
  }

  toggleAdminPasswordVisibility() {
    this.hideAdminPassword = !this.hideAdminPassword;
  }

  getRestaurantLabel(restaurant: SuperadminRestaurantOption): string {
    const city = restaurant.location?.city ? `, ${restaurant.location.city}` : '';
    const activity = restaurant.isActive ? '' : ' (inaktív)';
    return `${restaurant.name}${city}${activity}`;
  }

  getRoleLabel(role: SuperadminAdminListItem['role']): string {
    return role === 'superadmin' ? 'Szuperadmin' : 'Admin';
  }

  getDisplayValue(value: string | null | undefined): string {
    const cleaned = typeof value === 'string' ? value.trim() : '';
    return cleaned || '-hiányzó adat-';
  }

  isSelected(adminId: string): boolean {
    return this.selectedAdminId === adminId;
  }

  trackByAdminId(_: number, admin: SuperadminAdminListItem): string {
    return admin.id;
  }

  private enableTemporaryPasswordFields(enabled = true) {
    const tempPassword = this.editorForm.controls.tempPassword;
    const tempPasswordConfirm = this.editorForm.controls.tempPasswordConfirm;

    if (enabled) {
      tempPassword.enable({ emitEvent: false });
      tempPasswordConfirm.enable({ emitEvent: false });
      tempPassword.setValidators([Validators.required, Validators.minLength(8)]);
      tempPasswordConfirm.setValidators([Validators.required, Validators.minLength(8)]);
    } else {
      tempPassword.reset('', { emitEvent: false });
      tempPasswordConfirm.reset('', { emitEvent: false });
      tempPassword.disable({ emitEvent: false });
      tempPasswordConfirm.disable({ emitEvent: false });
    }

    tempPassword.updateValueAndValidity({ emitEvent: false });
    tempPasswordConfirm.updateValueAndValidity({ emitEvent: false });
  }

  private clearEditorServerErrors() {
    this.clearServerError('email');
    this.clearServerError('emailConfirm');
    this.clearServerError('tempPassword');
    this.clearServerError('tempPasswordConfirm');
    this.clearServerError('adminPassword');
  }

  private clearServerError(controlName: 'email' | 'emailConfirm' | 'tempPassword' | 'tempPasswordConfirm' | 'adminPassword') {
    const control = this.editorForm.controls[controlName];
    const errors = control.errors;

    if (!errors || !Object.prototype.hasOwnProperty.call(errors, 'server')) {
      return;
    }

    const { server, ...rest } = errors;
    void server;
    control.setErrors(Object.keys(rest).length > 0 ? rest : null);
  }

  private setControlServerError(
    controlName: 'email' | 'emailConfirm' | 'tempPassword' | 'tempPasswordConfirm' | 'adminPassword',
    message: string
  ) {
    const control = this.editorForm.controls[controlName];
    control.setErrors({ ...(control.errors || {}), server: message });
    control.markAsTouched();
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
