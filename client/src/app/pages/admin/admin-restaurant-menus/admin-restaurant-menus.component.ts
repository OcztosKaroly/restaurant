import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdminApiService, AdminMenu } from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

@Component({
  selector: 'app-admin-restaurant-menus',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './admin-restaurant-menus.component.html',
  styleUrl: './admin-restaurant-menus.component.scss',
})
export class AdminRestaurantMenusComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly createForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    isActive: [true],
  });

  readonly editForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    isActive: [true],
  });

  menus: AdminMenu[] = [];
  editingMenuId = '';
  isLoading = false;
  isCreating = false;
  isSaving = false;
  isDeleting = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadMenus();
  }

  async loadMenus() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const menus = await this.adminApiService.listMyMenus();
      this.menus = menus.sort((a, b) => a.name.localeCompare(b.name, 'hu'));
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni a menüket.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  startEdit(menu: AdminMenu) {
    this.editingMenuId = menu.id;
    this.editForm.reset({
      name: menu.name,
      isActive: menu.isActive,
    });
  }

  cancelEdit() {
    this.editingMenuId = '';
    this.editForm.reset({
      name: '',
      isActive: true,
    });
  }

  async createMenu() {
    if (this.isCreating) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.isCreating = true;
    this.cdr.markForCheck();

    try {
      const value = this.createForm.getRawValue();
      await this.adminApiService.createMenu({
        name: value.name.trim(),
        isActive: value.isActive,
      });

      this.successMessage = 'A menü sikeresen létrejött.';
      this.createForm.reset({ name: '', isActive: true });
      await this.loadMenus();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült létrehozni a menüt.');
    } finally {
      this.isCreating = false;
      this.cdr.markForCheck();
    }
  }

  async saveMenu(menuId: string) {
    if (this.isSaving || this.editingMenuId !== menuId) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.cdr.markForCheck();

    try {
      const value = this.editForm.getRawValue();
      await this.adminApiService.updateMenu(menuId, {
        name: value.name.trim(),
        isActive: value.isActive,
      });

      this.successMessage = 'A menü adatai mentve.';
      this.editingMenuId = '';
      await this.loadMenus();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült menteni a menüt.');
    } finally {
      this.isSaving = false;
      this.cdr.markForCheck();
    }
  }

  async toggleMenuActive(menu: AdminMenu) {
    if (this.isSaving || this.isDeleting) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.isSaving = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.updateMenu(menu.id, {
        isActive: !menu.isActive,
      });

      this.successMessage = menu.isActive
        ? 'A menü inaktiválva lett.'
        : 'A menü aktiválva lett.';
      await this.loadMenus();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült módosítani a menü állapotát.');
    } finally {
      this.isSaving = false;
      this.cdr.markForCheck();
    }
  }

  async deleteMenu(menu: AdminMenu) {
    if (this.isDeleting) {
      return;
    }

    const hasItems = Array.isArray(menu.items) && menu.items.length > 0;
    const confirmMessage = hasItems
      ? `A menü ${menu.items.length} ételt tartalmaz. Biztosan törlöd a(z) "${menu.name}" menüt?`
      : `Biztosan törlöd a(z) "${menu.name}" menüt?`;

    if (!window.confirm(confirmMessage)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.isDeleting = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.deleteMenu(menu.id);
      this.successMessage = 'A menü törölve.';
      if (this.editingMenuId === menu.id) {
        this.cancelEdit();
      }
      await this.loadMenus();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült törölni a menüt.');
    } finally {
      this.isDeleting = false;
      this.cdr.markForCheck();
    }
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
