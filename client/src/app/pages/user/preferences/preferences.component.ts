import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { UserPreferencesService, UserPreferences, DietaryFlag } from '../../../services/user-preferences.service';

interface Restaurant {
  id: string;
  name: string;
}

@Component({
  selector: 'app-preferences',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatIconModule,
  ],
  templateUrl: './preferences.component.html',
  styleUrl: './preferences.component.scss',
})
export class PreferencesComponent implements OnInit {
  preferencesForm: FormGroup;
  isLoading = false;
  isSaving = false;
  submitError = '';
  submitSuccess = '';
  restaurants: Restaurant[] = [];
  allergyFlags: DietaryFlag[] = [];
  sensitivityFlags: DietaryFlag[] = [];

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly userPreferencesService: UserPreferencesService,
    private readonly cdr: ChangeDetectorRef,
  ) {
    this.preferencesForm = this.formBuilder.group({
      // single-select control for UI; converted to array on save
      favoriteRestaurantId: ['', []],
      allergyFlagIds: [[], []],
      sensitivityFlagIds: [[], []],
    });
  }

  async ngOnInit() {
    await this.loadPreferences();
  }

  private async loadPreferences() {
    this.isLoading = true;
    this.submitError = '';
    this.submitSuccess = '';

    try {
      const preferences = await this.userPreferencesService.getUserPreferences();
      this.allergyFlags = preferences.allFlags.filter(f => f.type === 'allergy');
      this.sensitivityFlags = preferences.allFlags.filter(f => f.type === 'sensitivity');

      this.preferencesForm.patchValue({
        favoriteRestaurantId: preferences.favoriteRestaurantIds && preferences.favoriteRestaurantIds.length > 0
          ? preferences.favoriteRestaurantIds[0]
          : '',
        allergyFlagIds: preferences.allergyFlagIds,
        sensitivityFlagIds: preferences.sensitivityFlagIds,
      });

      await this.loadRestaurants();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Nem sikerült betölteni a preferenciákat.';
      this.submitError = errorMessage;
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  private async loadRestaurants() {
    try {
      const response = await fetch('http://localhost:3000/api/restaurants?offset=0&limit=50');
      if (!response.ok) {
        throw new Error(`Failed to load restaurants: ${response.status}`);
      }
      
      const data = await response.json() as { items?: Array<{ id: string; name: string }> };
      this.restaurants = data.items || [];
    } catch (err) {
      console.error('Failed to load restaurants:', err);
      this.restaurants = [];
    }
  }

  onReset() {
    this.ngOnInit();
    this.submitError = '';
    this.submitSuccess = '';
  }

  async onSubmit() {
    if (this.preferencesForm.invalid) {
      return;
    }

    this.isSaving = true;
    this.submitError = '';
    this.submitSuccess = '';

    try {
      const formValue = this.preferencesForm.value;
      const favoriteRestaurantIds = Array.isArray(formValue.favoriteRestaurantId)
        ? formValue.favoriteRestaurantId
        : (formValue.favoriteRestaurantId ? [formValue.favoriteRestaurantId] : []);

      await this.userPreferencesService.updateUserPreferences({
        favoriteRestaurantIds,
        allergyFlagIds: formValue.allergyFlagIds,
        sensitivityFlagIds: formValue.sensitivityFlagIds,
      });

      this.submitSuccess = 'Preferenciák sikeresen elmentve!';
      this.cdr.markForCheck();
      setTimeout(() => {
        this.submitSuccess = '';
      }, 3000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Nem sikerült menteni a preferenciákat.';
      this.submitError = errorMessage;
      this.cdr.markForCheck();
    } finally {
      this.isSaving = false;
      this.cdr.markForCheck();
    }
  }

  toggleAllergy(flagId: string) {
    const control = this.preferencesForm.get('allergyFlagIds');
    if (!control) {
      return;
    }

    const value = Array.isArray(control.value) ? [...control.value] : [];
    const index = value.indexOf(flagId);

    if (index >= 0) {
      value.splice(index, 1);
    } else {
      value.push(flagId);
    }

    control.setValue(value);
  }

  toggleSensitivity(flagId: string) {
    const control = this.preferencesForm.get('sensitivityFlagIds');
    if (!control) {
      return;
    }

    const value = Array.isArray(control.value) ? [...control.value] : [];
    const index = value.indexOf(flagId);

    if (index >= 0) {
      value.splice(index, 1);
    } else {
      value.push(flagId);
    }

    control.setValue(value);
  }

  isAllergySelected(flagId: string): boolean {
    const value = this.preferencesForm.get('allergyFlagIds')?.value;
    return Array.isArray(value) && value.includes(flagId);
  }

  isSensitivitySelected(flagId: string): boolean {
    const value = this.preferencesForm.get('sensitivityFlagIds')?.value;
    return Array.isArray(value) && value.includes(flagId);
  }
}
