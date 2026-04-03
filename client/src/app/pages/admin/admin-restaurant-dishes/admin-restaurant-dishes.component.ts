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
import { MatSelectModule } from '@angular/material/select';
import {
  AdminApiService,
  AdminIngredientOption,
  AdminMenu,
  AdminMenuItem,
} from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';

@Component({
  selector: 'app-admin-restaurant-dishes',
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
    MatSelectModule,
  ],
  templateUrl: './admin-restaurant-dishes.component.html',
  styleUrl: './admin-restaurant-dishes.component.scss',
})
export class AdminRestaurantDishesComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly itemForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    prepTimeMinutes: [15, [Validators.required, Validators.min(1), Validators.max(720)]],
    category: ['foetel', [Validators.required]],
    isAvailable: [true],
    ingredientIds: [[] as string[]],
  });

  menus: AdminMenu[] = [];
  ingredientOptions: AdminIngredientOption[] = [];
  selectedMenuId = '';
  editingItemId = '';

  isLoading = false;
  isSubmitting = false;
  isDeleting = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const [menus, ingredientOptions] = await Promise.all([
        this.adminApiService.listMyMenus(),
        this.adminApiService.listIngredientOptions(),
      ]);

      this.menus = menus.sort((a, b) => a.name.localeCompare(b.name, 'hu'));
      this.ingredientOptions = ingredientOptions;

      if (!this.selectedMenuId || !this.menus.some(menu => menu.id === this.selectedMenuId)) {
        this.selectedMenuId = this.menus[0]?.id || '';
      }

      if (this.editingItemId && !this.getSelectedMenuItems().some(item => item.id === this.editingItemId)) {
        this.resetForm();
      }
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni az ételkezelő adatokat.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  onMenuChange(menuId: string) {
    this.selectedMenuId = menuId;
    this.resetForm();
  }

  getSelectedMenu(): AdminMenu | null {
    if (!this.selectedMenuId) {
      return null;
    }

    return this.menus.find(menu => menu.id === this.selectedMenuId) || null;
  }

  getSelectedMenuItems(): AdminMenuItem[] {
    const selectedMenu = this.getSelectedMenu();
    if (!selectedMenu || !Array.isArray(selectedMenu.items)) {
      return [];
    }

    return [...selectedMenu.items].sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  }

  startCreateMode() {
    this.resetForm();
  }

  startEditItem(item: AdminMenuItem) {
    this.editingItemId = item.id;
    this.itemForm.reset({
      name: item.name,
      description: item.description || '',
      price: Number(item.price || 0),
      prepTimeMinutes: Number(item.prepTimeMinutes || 15),
      category: item.category || 'foetel',
      isAvailable: item.isAvailable !== false,
      ingredientIds: Array.isArray(item.ingredientIds) ? item.ingredientIds : [],
    });
  }

  resetForm() {
    this.editingItemId = '';
    this.itemForm.reset({
      name: '',
      description: '',
      price: 0,
      prepTimeMinutes: 15,
      category: 'foetel',
      isAvailable: true,
      ingredientIds: [],
    });
  }

  async submitItem() {
    if (this.isSubmitting) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.itemForm.invalid) {
      this.itemForm.markAllAsTouched();
      return;
    }

    const selectedMenu = this.getSelectedMenu();
    if (!selectedMenu) {
      this.errorMessage = 'Előbb hozz létre legalább egy menüt.';
      return;
    }

    const value = this.itemForm.getRawValue();
    const payload = {
      name: value.name.trim(),
      description: value.description.trim(),
      price: Number(value.price),
      prepTimeMinutes: Number(value.prepTimeMinutes),
      category: value.category.trim().toLowerCase() || 'foetel',
      isAvailable: value.isAvailable,
      ingredientIds: Array.isArray(value.ingredientIds) ? value.ingredientIds : [],
    };

    this.isSubmitting = true;
    this.cdr.markForCheck();

    try {
      if (this.editingItemId) {
        await this.adminApiService.updateMenuItem(selectedMenu.id, this.editingItemId, payload);
        this.successMessage = 'Az étel adatai mentve.';
      } else {
        await this.adminApiService.createMenuItem(selectedMenu.id, payload);
        this.successMessage = 'Az étel sikeresen létrejött.';
      }

      await this.loadMenusOnly();
      this.resetForm();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült menteni az ételt.');
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }

  async deleteItem(item: AdminMenuItem) {
    if (this.isDeleting) {
      return;
    }

    const selectedMenu = this.getSelectedMenu();
    if (!selectedMenu) {
      return;
    }

    if (!window.confirm(`Biztosan törlöd a(z) "${item.name}" ételt?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.isDeleting = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.deleteMenuItem(selectedMenu.id, item.id);
      this.successMessage = 'Az étel törölve.';
      await this.loadMenusOnly();

      if (this.editingItemId === item.id) {
        this.resetForm();
      }
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült törölni az ételt.');
    } finally {
      this.isDeleting = false;
      this.cdr.markForCheck();
    }
  }

  getIngredientLabel(option: AdminIngredientOption): string {
    if (!Array.isArray(option.flags) || option.flags.length === 0) {
      return option.name;
    }

    const suffix = option.flags.map(flag => flag.label).join(', ');
    return `${option.name} (${suffix})`;
  }

  private async loadMenusOnly() {
    const menus = await this.adminApiService.listMyMenus();
    this.menus = menus.sort((a, b) => a.name.localeCompare(b.name, 'hu'));

    if (!this.selectedMenuId || !this.menus.some(menu => menu.id === this.selectedMenuId)) {
      this.selectedMenuId = this.menus[0]?.id || '';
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
