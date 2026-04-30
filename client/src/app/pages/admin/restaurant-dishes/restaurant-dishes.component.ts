import { ChangeDetectorRef, Component, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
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
  AdminDish,
  AdminDietaryFlagOption,
  AdminIngredientOption,
  StaffRestaurantOption,
} from '../../../services/admin-api.service';
import { ApiRequestError, resolveBackendAssetUrl } from '../../../services/api-auth.service';
import { AuthService } from '../../../services/auth.service';
import { SuperadminRestaurantSelectorComponent } from '../../../components/superadmin/restaurant-selector/restaurant-selector.component';

type EditorStatusType = '' | 'error' | 'success';

@Component({
  selector: 'app-restaurant-dishes',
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
    SuperadminRestaurantSelectorComponent,
  ],
  templateUrl: './restaurant-dishes.component.html',
  styleUrl: './restaurant-dishes.component.scss',
})
export class RestaurantDishesComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly filterForm = this.formBuilder.group({
    search: [''],
    ingredientIds: [[] as string[]],
    excludedFlagIds: [[] as string[]],
    maxPrepTime: [''],
    onlyManaged: [false],
  });

  readonly editorForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    prepTimeMinutes: [15, [Validators.required, Validators.min(1), Validators.max(720)]],
    category: ['Főétel', [Validators.required]],
    ingredientIds: [[] as string[], [Validators.required]],
    adminPassword: [''],
  });

  dishes: AdminDish[] = [];
  filteredDishes: AdminDish[] = [];
  ingredientOptions: AdminIngredientOption[] = [];
  restaurantOptions: StaffRestaurantOption[] = [];
  selectedRestaurantId = '';
  loadedRestaurantId = '';
  selectedDishId = '';
  hasManagedRestaurant = true;
  showAdminPassword = false;
  pendingDishImageFile: File | null = null;

  isLoading = false;
  isSelectorLoading = true;
  isRefreshing = false;
  isSubmitting = false;
  isAttaching = false;
  isDeleting = false;
  isDeletingPermanent = false;
  catalogErrorMessage = '';
  editorStatusType: EditorStatusType = '';
  editorStatusMessage = '';
  // image upload state
  isUploadingDishImage = false;
  dishImageError = '';

  @ViewChild('editorFormDirective')
  private editorFormDirective?: FormGroupDirective;

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    this.filterForm.valueChanges.subscribe(() => this.applyFilters());
    if (this.isSuperadminRole()) {
      await this.loadRestaurantOptions();
      await this.loadData();
    } else {
      await this.loadData();
    }
  }

  async onDishImageSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    if (!input || !input.files || input.files.length === 0) return;
    const file = input.files[0];
    const selected = this.getSelectedDish();
    if (!selected) return;

    this.pendingDishImageFile = file;
    this.dishImageError = '';
    this.cdr.markForCheck();
  }

  isSuperadminRole(): boolean {
    return this.authService.currentUser()?.role === 'superadmin';
  }

  async loadRestaurantOptions() {
    this.isSelectorLoading = true;
    this.isLoading = false;

    try {
      this.restaurantOptions = await this.adminApiService.listRestaurantOptions();
    } catch (err) {
      this.catalogErrorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni az étterem listát.');
    } finally {
      this.isSelectorLoading = false;
      this.cdr.markForCheck();
    }
  }

  async onRestaurantLoadRequested(restaurantId: string | null) {
    this.selectedRestaurantId = restaurantId || '';
    await this.loadData();
  }

  getPageTitle(): string {
    const selectedName = this.getLoadedRestaurantName();
    if (!selectedName) {
      return 'Ételek kezelése';
    }

    return `${selectedName} étlapjának kezelése`;
  }

  async loadData() {
    this.isLoading = true;
    this.catalogErrorMessage = '';

    try {
      const [dishList, ingredientOptions] = await Promise.all([
        this.adminApiService.listMyDishes(this.selectedRestaurantId || undefined),
        this.adminApiService.listIngredientOptions(),
      ]);

      this.dishes = dishList.items.map(item => ({
        ...item,
        imageUrl: resolveBackendAssetUrl(item.imageUrl),
      }));
      this.hasManagedRestaurant = dishList.hasManagedRestaurant;
      this.loadedRestaurantId = this.selectedRestaurantId;
      this.ingredientOptions = ingredientOptions;

      await new Promise(resolve => setTimeout(resolve, 500));

      this.restoreSelectionIfNeeded();
      this.applyFilters();

    } catch (err) {
      this.catalogErrorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni az ételkezelő adatokat.');
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  async refreshDishesOnly() {
    if (this.isLoading || this.isRefreshing) {
      return;
    }

    this.isRefreshing = true;
    this.catalogErrorMessage = '';
    this.cdr.markForCheck();

    try {
      await this.refreshDishesSnapshot();
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (err) {
      this.catalogErrorMessage = this.resolveErrorMessage(err, 'Nem sikerült frissíteni az ételkatalógust.');
    } finally {
      this.isRefreshing = false;
      this.cdr.markForCheck();
    }
  }

  getDishDietaryFlags(dish: AdminDish): AdminDietaryFlagOption[] {
    const byId = new Map<string, AdminDietaryFlagOption>();

    for (const ingredient of dish.ingredients || []) {
      for (const flag of ingredient.flags || []) {
        byId.set(flag.id, flag);
      }
    }

    return Array.from(byId.values()).sort((a, b) => a.label.localeCompare(b.label, 'hu'));
  }

  getFlagClass(type: 'allergy' | 'sensitivity'): string {
    return type;
  }

  getFlagIcon(type: 'allergy' | 'sensitivity'): string {
    return type === 'allergy' ? 'warning' : 'info';
  }

  toggleAdminPasswordVisibility() {
    this.showAdminPassword = !this.showAdminPassword;
  }

  getSelectedDish(): AdminDish | null {
    if (!this.selectedDishId) {
      return null;
    }

    return this.dishes.find(item => item.id === this.selectedDishId) || null;
  }

  getSelectedDishName(): string {
    const selectedDish = this.getSelectedDish();
    return selectedDish ? selectedDish.name : 'Nincs kiválasztott étel';
  }

  startCreateMode() {
    this.selectedDishId = '';
    this.clearEditorServerErrors();
    this.setEditorStatus('', '');
    this.showAdminPassword = false;
    this.resetEditorForm({
      name: '',
      description: '',
      price: 0,
      prepTimeMinutes: 15,
      category: 'Főétel',
      ingredientIds: [],
      adminPassword: '',
    });
  }

  loadDishToEditor(dish: AdminDish) {
    this.selectedDishId = dish.id;
    this.clearEditorServerErrors();
    this.setEditorStatus('', '');
    this.showAdminPassword = false;
    this.resetEditorForm({
      name: dish.name,
      description: dish.description || '',
      price: Number(dish.price || 0),
      prepTimeMinutes: Number(dish.prepTimeMinutes || 15),
      category: dish.category || 'Főétel',
      ingredientIds: Array.isArray(dish.ingredientIds) ? dish.ingredientIds : [],
      adminPassword: '',
    });
  }

  async submitEditor() {
    if (this.isSubmitting) {
      return;
    }

    this.normalizeEditorFormValues();
    this.clearEditorServerErrors();
    this.setEditorStatus('', '');

    if (this.editorForm.invalid) {
      this.editorForm.markAllAsTouched();
      return;
    }

    const selectedDish = this.getSelectedDish();
    const value = this.editorForm.getRawValue();
    const trimmedCategory = value.category.trim();
    const ingredientIds = Array.isArray(value.ingredientIds) ? value.ingredientIds : [];

    if (!trimmedCategory) {
      this.editorForm.controls.category.setErrors({
        ...(this.editorForm.controls.category.errors || {}),
        required: true,
      });
      this.editorForm.controls.category.markAsTouched();
      return;
    }

    if (ingredientIds.length === 0) {
      this.editorForm.controls.ingredientIds.setErrors({
        ...(this.editorForm.controls.ingredientIds.errors || {}),
        required: true,
      });
      this.editorForm.controls.ingredientIds.markAsTouched();
      return;
    }

    const payload = {
      name: value.name.trim(),
      description: value.description.trim(),
      price: Number(value.price),
      prepTimeMinutes: Number(value.prepTimeMinutes),
      category: trimmedCategory.toLowerCase(),
      ingredientIds,
    };

    if (selectedDish && !value.adminPassword.trim()) {
      this.editorForm.controls.adminPassword.setErrors({
        ...(this.editorForm.controls.adminPassword.errors || {}),
        required: true,
      });
      this.editorForm.controls.adminPassword.markAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.cdr.markForCheck();

    try {
      if (selectedDish) {
        if (this.pendingDishImageFile) {
          this.isUploadingDishImage = true;
          try {
            const imageUrl = await this.adminApiService.uploadDishImage(selectedDish.id, this.pendingDishImageFile, this.selectedRestaurantId || undefined);
            this.pendingDishImageFile = null;
          } catch (err) {
            this.dishImageError = this.resolveErrorMessage(err, 'Nem sikerült feltölteni a képet.');
            this.isUploadingDishImage = false;
            this.cdr.markForCheck();
            this.isSubmitting = false;
            return;
          }
          this.isUploadingDishImage = false;
        }

        await this.adminApiService.updateDish(selectedDish.id, {
          ...payload,
          adminPassword: value.adminPassword.trim(),
        });

        await this.refreshDishesSnapshot();
        const refreshedDish = this.dishes.find(item => item.id === selectedDish.id);
        if (refreshedDish) {
          this.loadDishToEditor(refreshedDish);
        }
        this.setEditorStatus('success', 'Az étel adatai mentve.');
      } else {
        const createdDish = await this.adminApiService.createDish(payload, this.getLoadedRestaurantId());
        await this.refreshDishesSnapshot();

        const refreshedDish = this.dishes.find(item => item.id === createdDish.id);
        if (refreshedDish) {
          this.loadDishToEditor(refreshedDish);
        }
        this.setEditorStatus('success', 'Az étel sikeresen létrejött.');
      }
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült menteni az ételt.');
      this.applyEditorServerError(message);
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }

  async attachSelectedDishToMyRestaurant() {
    const selectedDish = this.getSelectedDish();
    if (!selectedDish) {
      return;
    }

    if (!this.hasManagedRestaurant) {
      this.setEditorStatus('error', 'Nincs hozzárendelt étterem a fiókhoz, ezért az étel nem adható hozzá étteremhez.');
      return;
    }

    if (this.isAttaching || selectedDish.usedByManagedRestaurant) {
      return;
    }

    this.clearEditorServerErrors();
    this.setEditorStatus('', '');
    this.isAttaching = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.attachDishToMyRestaurant(selectedDish.id, this.getLoadedRestaurantId());
      await this.refreshDishesSnapshot();

      const refreshedDish = this.dishes.find(item => item.id === selectedDish.id);
      if (refreshedDish) {
        this.loadDishToEditor(refreshedDish);
      }
      this.setEditorStatus('success', `A(z) "${selectedDish.name}" étel hozzáadva a saját éttermedhez.`);
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült az ételt hozzáadni a saját éttermedhez.');
      this.applyEditorServerError(message);
    } finally {
      this.isAttaching = false;
      this.cdr.markForCheck();
    }
  }

  async removeDishFromMyRestaurant() {
    if (this.isDeleting) {
      return;
    }

    const selectedDish = this.getSelectedDish();
    if (!selectedDish || !selectedDish.usedByManagedRestaurant) {
      this.setEditorStatus('error', 'Csak saját étteremben használt étel távolítható el.');
      return;
    }

    const adminPassword = this.editorForm.controls.adminPassword.value.trim();
    if (!adminPassword) {
      this.editorForm.controls.adminPassword.setErrors({
        ...(this.editorForm.controls.adminPassword.errors || {}),
        required: true,
      });
      this.editorForm.controls.adminPassword.markAsTouched();
      return;
    }

    this.clearEditorServerErrors();
    this.setEditorStatus('', '');
    this.isDeleting = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.removeDishFromMyRestaurant(selectedDish.id, adminPassword, this.getLoadedRestaurantId());
      await this.refreshDishesSnapshot();

      const refreshedDish = this.dishes.find(item => item.id === selectedDish.id);
      if (refreshedDish) {
        this.loadDishToEditor(refreshedDish);
      }
      this.setEditorStatus('success', 'Az étel eltávolítva a saját éttermed menüjéből.');
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült eltávolítani az ételt a saját éttermedből.');
      this.applyEditorServerError(message);
    } finally {
      this.isDeleting = false;
      this.cdr.markForCheck();
    }
  }

  async removeSelectedDishPermanently() {
    if (this.isDeletingPermanent) {
      return;
    }

    const selectedDish = this.getSelectedDish();
    if (!selectedDish) {
      return;
    }

    const adminPassword = this.editorForm.controls.adminPassword.value.trim();
    if (!adminPassword) {
      this.editorForm.controls.adminPassword.setErrors({
        ...(this.editorForm.controls.adminPassword.errors || {}),
        required: true,
      });
      this.editorForm.controls.adminPassword.markAsTouched();
      return;
    }

    this.clearEditorServerErrors();
    this.setEditorStatus('', '');
    this.isDeletingPermanent = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.removeDishPermanently(selectedDish.id, adminPassword);
      await this.refreshDishesSnapshot();
      this.startCreateMode();
      this.setEditorStatus('success', 'Az étel véglegesen törölve lett a rendszerből.');
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült véglegesen törölni az ételt.');
      this.applyEditorServerError(message);
    } finally {
      this.isDeletingPermanent = false;
      this.cdr.markForCheck();
    }
  }

  resetFilters() {
    this.filterForm.reset({
      search: '',
      ingredientIds: [],
      excludedFlagIds: [],
      maxPrepTime: '',
      onlyManaged: false,
    });
    this.applyFilters();
  }

  applyFilters() {
    const raw = this.filterForm.value;
    const search = typeof raw.search === 'string' ? raw.search.trim().toLowerCase() : '';
    const ingredientIds = Array.isArray(raw.ingredientIds) ? raw.ingredientIds : [];
    const excludedFlagIds = Array.isArray(raw.excludedFlagIds) ? raw.excludedFlagIds : [];
    const onlyManaged = Boolean(raw.onlyManaged);
    const maxPrepTime = raw.maxPrepTime === '' || raw.maxPrepTime === null || raw.maxPrepTime === undefined
      ? null
      : Number(raw.maxPrepTime);

    this.filteredDishes = this.dishes
      .filter(dish => {
        if (onlyManaged && !dish.usedByManagedRestaurant) {
          return false;
        }

        if (search) {
          const haystack = `${dish.name} ${dish.description} ${dish.category}`.toLowerCase();
          if (!haystack.includes(search)) {
            return false;
          }
        }

        if (ingredientIds.length > 0) {
          const dishIngredientIdSet = new Set(dish.ingredientIds);
          const containsAllSelected = ingredientIds.every(ingredientId => dishIngredientIdSet.has(ingredientId));
          if (!containsAllSelected) {
            return false;
          }
        }

        if (excludedFlagIds.length > 0) {
          const dishFlagIdSet = new Set(
            dish.ingredients.flatMap(ingredient => Array.isArray(ingredient.flags) ? ingredient.flags.map(flag => flag.id) : [])
          );
          const hasExcludedFlag = excludedFlagIds.some(flagId => dishFlagIdSet.has(flagId));
          if (hasExcludedFlag) {
            return false;
          }
        }

        if (maxPrepTime !== null && Number.isFinite(maxPrepTime) && dish.prepTimeMinutes > maxPrepTime) {
          return false;
        }

        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  }

  getAllFlagOptions(): Array<{ id: string; label: string; type: 'allergy' | 'sensitivity' }> {
    const byId = new Map<string, { id: string; label: string; type: 'allergy' | 'sensitivity' }>();

    for (const ingredient of this.ingredientOptions) {
      for (const flag of ingredient.flags || []) {
        byId.set(flag.id, {
          id: flag.id,
          label: flag.label,
          type: flag.type,
        });
      }
    }

    return Array.from(byId.values()).sort((a, b) => a.label.localeCompare(b.label, 'hu'));
  }

  getIngredientLabel(option: AdminIngredientOption): string {
    if (!Array.isArray(option.flags) || option.flags.length === 0) {
      return option.name;
    }

    const suffix = option.flags.map(flag => flag.label).join(', ');
    return `${option.name} (${suffix})`;
  }

  private restoreSelectionIfNeeded() {
    if (!this.selectedDishId) {
      return;
    }

    const selectedDish = this.getSelectedDish();
    if (!selectedDish) {
      this.startCreateMode();
      return;
    }

    this.loadDishToEditor(selectedDish);
  }

  private normalizeEditorFormValues() {
    const name = this.editorForm.controls.name.value.trim();
    const description = this.editorForm.controls.description.value.trim();
    const category = this.editorForm.controls.category.value.trim();
    const adminPassword = this.editorForm.controls.adminPassword.value.trim();
    const ingredientIds = Array.isArray(this.editorForm.controls.ingredientIds.value)
      ? Array.from(new Set(this.editorForm.controls.ingredientIds.value))
      : [];

    this.editorForm.patchValue(
      {
        name,
        description,
        category,
        ingredientIds,
        adminPassword,
      },
      { emitEvent: false }
    );
  }

  private async refreshDishesSnapshot() {
    const dishList = await this.adminApiService.listMyDishes(this.getLoadedRestaurantId());
    this.dishes = dishList.items;
    this.hasManagedRestaurant = dishList.hasManagedRestaurant;

    this.applyFilters();
  }

  private getLoadedRestaurantId(): string | undefined {
    const cleaned = this.loadedRestaurantId.trim();
    return cleaned || undefined;
  }

  private getLoadedRestaurantName(): string {
    if (!this.loadedRestaurantId) {
      return '';
    }

    const option = this.restaurantOptions.find(item => item.id === this.loadedRestaurantId);
    return option?.name?.trim() || '';
  }

  private resetEditorForm(value: {
    name: string;
    description: string;
    price: number;
    prepTimeMinutes: number;
    category: string;
    ingredientIds: string[];
    adminPassword: string;
  }) {
    this.editorForm.reset(value);
    if (this.editorFormDirective) {
      this.editorFormDirective.resetForm(value);
    }
    this.editorForm.markAsPristine();
    this.editorForm.markAsUntouched();
  }

  private setEditorStatus(type: EditorStatusType, message: string) {
    this.editorStatusType = type;
    this.editorStatusMessage = message;
  }

  private clearEditorServerErrors() {
    this.clearControlServerError('name');
    this.clearControlServerError('category');
    this.clearControlServerError('ingredientIds');
    this.clearControlServerError('adminPassword');
  }

  private clearControlServerError(controlName: 'name' | 'category' | 'ingredientIds' | 'adminPassword') {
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
    controlName: 'name' | 'category' | 'ingredientIds' | 'adminPassword',
    message: string
  ) {
    const control = this.editorForm.controls[controlName];
    control.setErrors({ ...(control.errors || {}), server: message });
    control.markAsTouched();
  }

  private applyEditorServerError(message: string) {
    const normalized = message.toLowerCase();

    if (normalized.includes('jelszó')) {
      this.setControlServerError('adminPassword', message);
      this.setEditorStatus('', '');
      return;
    }

    if (normalized.includes('kategória')) {
      this.setControlServerError('category', message);
      this.setEditorStatus('error', 'Ellenőrizd a kategória mezőt.');
      return;
    }

    if (normalized.includes('alapanyag')) {
      this.setControlServerError('ingredientIds', message);
      this.setEditorStatus('error', 'Ellenőrizd az alapanyag mezőt.');
      return;
    }

    if (normalized.includes('név')) {
      this.setControlServerError('name', message);
      this.setEditorStatus('error', 'Ellenőrizd az étel nevét.');
      return;
    }

    this.setEditorStatus('error', message);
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
