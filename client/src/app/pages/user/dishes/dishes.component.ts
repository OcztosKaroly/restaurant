import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { resolveBackendAssetUrl } from '../../../services/api-auth.service';

interface DishIngredient {
  id: string;
  name: string;
}

interface DishFlag {
  id: string;
  key: string;
  label: string;
  type: 'allergy' | 'sensitivity';
}

interface DishRestaurant {
  id: string;
  name: string;
}

interface Dish {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  category: string;
  fixedPrice: number;
  prepTimeMinutes: number;
  ingredients: DishIngredient[];
  dietaryFlags: DishFlag[];
  restaurants: DishRestaurant[];
}

interface DishListResponse {
  items: Dish[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  nextOffset: number;
}

@Component({
  selector: 'app-dishes',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatSelectModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './dishes.component.html',
  styleUrl: './dishes.component.scss',
})
export class DishesComponent {
  dishes: Dish[] = [];
  filteredDishes: Dish[] = [];
  filterForm: FormGroup;
  filterError = '';
  loadError = '';

  isLoaded = false;
  isLoadingMore = false;
  hasMore = true;
  totalDishes = 0;

  private readonly pageSize = 8;
  private nextOffset = 0;
  private readonly restaurantPreviewCount = 3;
  private readonly searchPattern = /^[\p{L}\p{N}\s\-.,'"()!?/]*$/u;

  expandedRestaurants: Record<string, boolean> = {};

  constructor(
    private formBuilder: FormBuilder,
    private cd: ChangeDetectorRef
  ) {
    this.filterForm = this.formBuilder.group({
      search: ['', [Validators.maxLength(100), Validators.pattern(this.searchPattern)]],
      ingredientIds: [[]],
      restaurantId: [''],
      excludedFlagIds: [[]],
      maxPrepTime: ['', [Validators.min(1), Validators.max(600)]],
    });

    this.filterForm.valueChanges.subscribe(() => this.applyFilters());
  }

  ngOnInit() {
    this.loadDishesProgressively();
  }

  async loadDishesProgressively() {
    this.isLoaded = false;
    this.loadError = '';
    this.dishes = [];
    this.filteredDishes = [];
    this.nextOffset = 0;
    this.hasMore = true;

    try {
      await this.loadNextChunk();
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      while (this.hasMore) {
        await this.loadNextChunk();
      }

      this.isLoaded = true;
      this.cd.detectChanges();
    } catch (err) {
      console.error('Failed to load dishes', err);
      this.loadError = 'Nem sikerült betölteni az ételeket. Kérlek próbáld meg később.';
      this.isLoaded = true;
      this.cd.detectChanges();
    }
  }

  async loadNextChunk() {
    if (!this.hasMore || this.isLoadingMore) {
      return;
    }

    this.isLoadingMore = true;
    this.cd.detectChanges();

    try {
      const response = await fetch(
        `http://localhost:3000/api/dishes?offset=${this.nextOffset}&limit=${this.pageSize}`
      );

      if (!response.ok) {
        throw new Error(`Dishes request failed: ${response.status}`);
      }

      const payload: unknown = await response.json();
      if (!this.isDishListResponse(payload)) {
        throw new Error('Invalid dishes payload format');
      }
      const data: DishListResponse = payload;

      const normalizedDishes = data.items
        .map((dish) => this.normalizeDish(dish))
        .filter((dish): dish is Dish => dish !== null);

      this.dishes = [...this.dishes, ...normalizedDishes];
      this.totalDishes = data.total;
      this.hasMore = data.hasMore;
      this.nextOffset = data.nextOffset;

      this.applyFilters();
    } catch (err) {
      this.hasMore = false;
      throw err;
    } finally {
      this.isLoadingMore = false;
      this.cd.detectChanges();
    }
  }

  applyFilters() {
    if (this.filterForm.invalid) {
      this.filterError = 'Érvénytelen szűrő érték. Kérlek ellenőrizd a mezőket.';
      this.filteredDishes = this.dishes;
      return;
    }

    this.filterError = '';

    const {
      search,
      ingredientIds,
      restaurantId,
      excludedFlagIds,
      maxPrepTime,
    } = this.getSafeFilterValues();

    const normalizedSearch = search.toLowerCase().trim();
    const selectedIngredientIds = ingredientIds;
    const selectedExcludedFlagIds = excludedFlagIds;
    const parsedMaxPrepTime = Number(maxPrepTime);

    this.filteredDishes = this.dishes.filter((dish) => {
      const matchesSearch =
        !normalizedSearch ||
        dish.name.toLowerCase().includes(normalizedSearch) ||
        dish.description.toLowerCase().includes(normalizedSearch);

      const ingredientSet = new Set(dish.ingredients.map((ingredient) => ingredient.id));
      const matchesIngredients =
        selectedIngredientIds.length === 0 ||
        selectedIngredientIds.every((id: string) => ingredientSet.has(id));

      const matchesRestaurant =
        !restaurantId ||
        dish.restaurants.some((restaurant) => restaurant.id === restaurantId);

      const flagSet = new Set(dish.dietaryFlags.map((flag) => flag.id));
      const hasExcludedFlag = selectedExcludedFlagIds.some((id: string) => flagSet.has(id));

      const matchesPrepTime =
        !parsedMaxPrepTime ||
        Number.isNaN(parsedMaxPrepTime) ||
        dish.prepTimeMinutes <= parsedMaxPrepTime;

      return (
        matchesSearch &&
        matchesIngredients &&
        matchesRestaurant &&
        !hasExcludedFlag &&
        matchesPrepTime
      );
    });
  }

  onResetFilters() {
    this.filterForm.reset({
      search: '',
      ingredientIds: [],
      restaurantId: '',
      excludedFlagIds: [],
      maxPrepTime: '',
    });
    this.filterError = '';
    this.applyFilters();
  }

  getSafeFilterValues() {
    const raw = this.filterForm.value;
    const cleanSearch = typeof raw.search === 'string' ? raw.search.slice(0, 100) : '';
    const cleanIngredientIds = Array.isArray(raw.ingredientIds)
      ? raw.ingredientIds.filter((id: unknown) => typeof id === 'string')
      : [];
    const cleanRestaurantId = typeof raw.restaurantId === 'string' ? raw.restaurantId : '';
    const cleanExcludedFlagIds = Array.isArray(raw.excludedFlagIds)
      ? raw.excludedFlagIds.filter((id: unknown) => typeof id === 'string')
      : [];
    const cleanMaxPrepTime =
      raw.maxPrepTime === '' || raw.maxPrepTime === null || raw.maxPrepTime === undefined
        ? ''
        : Number(raw.maxPrepTime);

    return {
      search: cleanSearch,
      ingredientIds: cleanIngredientIds,
      restaurantId: cleanRestaurantId,
      excludedFlagIds: cleanExcludedFlagIds,
      maxPrepTime: cleanMaxPrepTime,
    };
  }

  normalizeDish(input: unknown): Dish | null {
    if (!input || typeof input !== 'object') {
      return null;
    }

    const candidate = input as Partial<Dish>;
    if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string') {
      return null;
    }

    return {
      id: candidate.id,
      name: candidate.name,
      description: typeof candidate.description === 'string' ? candidate.description : '',
      imageUrl: resolveBackendAssetUrl(typeof candidate.imageUrl === 'string' ? candidate.imageUrl : ''),
      category: typeof candidate.category === 'string' ? candidate.category : 'foetel',
      fixedPrice:
        typeof candidate.fixedPrice === 'number'
          ? candidate.fixedPrice
          : typeof (candidate as Record<string, unknown>)['minPrice'] === 'number'
            ? ((candidate as Record<string, unknown>)['minPrice'] as number)
            : 0,
      prepTimeMinutes: typeof candidate.prepTimeMinutes === 'number' ? candidate.prepTimeMinutes : 15,
      ingredients: Array.isArray(candidate.ingredients)
        ? candidate.ingredients.filter(
            (ingredient): ingredient is DishIngredient =>
              !!ingredient && typeof ingredient.id === 'string' && typeof ingredient.name === 'string'
          )
        : [],
      dietaryFlags: Array.isArray(candidate.dietaryFlags)
        ? candidate.dietaryFlags.filter(
            (flag): flag is DishFlag =>
              !!flag &&
              typeof flag.id === 'string' &&
              typeof flag.key === 'string' &&
              typeof flag.label === 'string' &&
              (flag.type === 'allergy' || flag.type === 'sensitivity')
          )
        : [],
      restaurants: Array.isArray(candidate.restaurants)
        ? candidate.restaurants.filter(
            (restaurant): restaurant is DishRestaurant =>
              !!restaurant && typeof restaurant.id === 'string' && typeof restaurant.name === 'string'
          )
        : [],
    };
  }

  isDishListResponse(payload: unknown): payload is DishListResponse {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as Partial<DishListResponse>;
    return (
      Array.isArray(candidate.items) &&
      typeof candidate.total === 'number' &&
      typeof candidate.offset === 'number' &&
      typeof candidate.limit === 'number' &&
      typeof candidate.hasMore === 'boolean' &&
      typeof candidate.nextOffset === 'number'
    );
  }

  getAllIngredients() {
    const map = new Map<string, DishIngredient>();
    for (const dish of this.dishes) {
      for (const ingredient of dish.ingredients) {
        map.set(ingredient.id, ingredient);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  }

  getAllRestaurants() {
    const map = new Map<string, DishRestaurant>();
    for (const dish of this.dishes) {
      for (const restaurant of dish.restaurants) {
        map.set(restaurant.id, restaurant);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  }

  getAllFlags() {
    const map = new Map<string, DishFlag>();
    for (const dish of this.dishes) {
      for (const flag of dish.dietaryFlags) {
        map.set(flag.id, flag);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'hu'));
  }

  getVisibleRestaurants(dish: Dish) {
    if (this.expandedRestaurants[dish.id]) {
      return dish.restaurants;
    }
    return dish.restaurants.slice(0, this.restaurantPreviewCount);
  }

  hasHiddenRestaurants(dish: Dish) {
    return dish.restaurants.length > this.restaurantPreviewCount;
  }

  toggleRestaurants(dishId: string) {
    this.expandedRestaurants[dishId] = !this.expandedRestaurants[dishId];
  }

  formatPrice(dish: Dish) {
    return `${dish.fixedPrice} Ft`;
  }

  getFlagIcon(flagType: 'allergy' | 'sensitivity') {
    return flagType === 'allergy' ? 'priority_high' : 'warning_amber';
  }

  getFlagClass(flagType: 'allergy' | 'sensitivity') {
    return flagType === 'allergy' ? 'allergy' : 'sensitivity';
  }
}
