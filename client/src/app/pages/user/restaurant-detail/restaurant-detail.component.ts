import { Component, signal, AfterViewInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { A11yModule } from '@angular/cdk/a11y';
import { DishCardComponent } from '../../../components/dish-card/dish-card.component';
import { Dish } from '../../../models/dish.model';

interface DietaryFlag {
  _id: string;
  key: string;
  label: string;
  type: 'allergy' | 'sensitivity';
}

interface Ingredient {
  _id: string;
  name: string;
  flags: DietaryFlag[];
}

interface MenuItem {
  _id: string;
  menuId: string;
  name: string;
  description: string;
  price: number;
  prepTimeMinutes: number;
  category: string;
  imageUrl?: string;
  ingredients: Ingredient[];
}

interface OpeningHours {
  day: number; // 0=Monday, 6=Sunday
  open: string; // "11:00"
  close: string; // "23:00"
}

interface Restaurant {
  id: string;
  name: string;
  location: {
    city: string;
    address: string;
  };
  imageUrl?: string;
  services?: string[];
  openingHoursWeekly?: OpeningHours[];
  defaultCapacityPerSlot?: number;
  isActive?: boolean;
}

interface MenuItemsResponse {
  items: MenuItem[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  nextOffset: number;
}

@Component({
  selector: 'app-restaurant-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatTabsModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    A11yModule,
    DishCardComponent,
  ],
  templateUrl: './restaurant-detail.component.html',
  styleUrl: './restaurant-detail.component.scss',
})
export class RestaurantDetailComponent implements AfterViewInit {
  restaurantId = signal<string | null>(null);

  dayLabels = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];

  restaurant = signal<Restaurant | null>(null);
  isRestaurantLoading = signal(true);
  restaurantError = signal('');

  menuItems = signal<MenuItem[]>([]);
  menuTotal = signal(0);
  isMenuInitialLoading = signal(true);
  isMenuLoadingMore = signal(false);
  menuError = signal('');
  menuHasMore = signal(true);
  private menuNextOffset = 0;
  private readonly menuPageSize = 6;

  hoveredRowIndex = signal<number | null>(null);

  constructor(private route: ActivatedRoute, private router: Router) {}

  async ngOnInit() {
    this.route.params.subscribe(async (params) => {
      const routeId = typeof params['id'] === 'string' ? params['id'] : null;
      this.restaurantId.set(routeId);
      if (!routeId) {
        this.restaurantError.set('Érvénytelen étterem azonosító.');
        this.isRestaurantLoading.set(false);
        return;
      }

      this.resetMenuState();
      await this.loadRestaurant(routeId);

      if (!this.restaurantError()) {
        await this.loadMenuProgressively(routeId);
      }
    });
  }

  ngAfterViewInit() {
    // Attach event listeners to table rows for hover effect
    const rows = document.querySelectorAll('table tbody tr.hours-row');
    rows.forEach((row, index) => {
      row.addEventListener('mouseenter', () => this.onRowMouseEnter(index));
      row.addEventListener('mouseleave', () => this.onRowMouseLeave());
    });
  }

  async loadRestaurant(id: string) {
    this.isRestaurantLoading.set(true);
    this.restaurantError.set('');

    try {
      const res = await fetch(`http://localhost:3000/api/restaurants/${encodeURIComponent(id)}`);
      if (!res.ok) {
        this.restaurantError.set('Az étterem nem található vagy nem elérhető.');
        this.restaurant.set(null);
        return;
      }

      const payload: unknown = await res.json();
      if (!this.isRestaurantPayload(payload)) {
        throw new Error('Invalid restaurant payload format');
      }

      const restaurant = payload as Restaurant;
      // Resolve image URL for client-side loading
      if (restaurant.imageUrl) {
        restaurant.imageUrl = this.resolveImageUrl(restaurant.imageUrl);
      }
      
      this.restaurant.set(restaurant);
    } catch (err) {
      console.error('Failed to load restaurant', err);
      this.restaurantError.set('Nem sikerült betölteni az étterem adatait.');
      this.restaurant.set(null);
    } finally {
      this.isRestaurantLoading.set(false);
    }
  }

  async loadMenuProgressively(restaurantId: string) {
    this.isMenuInitialLoading.set(true);
    this.menuError.set('');

    try {
      await this.loadNextMenuChunk(restaurantId);
      while (this.menuHasMore()) {
        await this.loadNextMenuChunk(restaurantId);
      }
    } catch (err) {
      console.error('Failed to load menu', err);
      this.menuError.set('Nem sikerült betölteni az étlapot.');
    } finally {
      this.isMenuInitialLoading.set(false);
    }
  }

  async loadNextMenuChunk(restaurantId: string) {
    if (!this.menuHasMore() || this.isMenuLoadingMore()) {
      return;
    }

    this.isMenuLoadingMore.set(true);

    try {
      const response = await fetch(
        `http://localhost:3000/api/restaurants/${encodeURIComponent(restaurantId)}/menu-items?offset=${this.menuNextOffset}&limit=${this.menuPageSize}`
      );

      if (!response.ok) {
        throw new Error(`Menu fetch failed with status ${response.status}`);
      }

      const payload: unknown = await response.json();
      if (!this.isMenuItemsResponse(payload)) {
        throw new Error('Invalid menu response format');
      }

      const page = payload as MenuItemsResponse;
      const normalizedItems = page.items
        .map(item => this.normalizeMenuItem(item))
        .filter((item): item is MenuItem => item !== null);

      this.menuItems.set([...this.menuItems(), ...normalizedItems]);
      this.menuTotal.set(page.total);
      this.menuHasMore.set(page.hasMore);
      this.menuNextOffset = page.nextOffset;
    } finally {
      this.isMenuLoadingMore.set(false);
    }
  }

  resetMenuState() {
    this.menuItems.set([]);
    this.menuTotal.set(0);
    this.menuHasMore.set(true);
    this.menuNextOffset = 0;
    this.menuError.set('');
    this.isMenuInitialLoading.set(true);
  }

  normalizeMenuItem(input: unknown): MenuItem | null {
    if (!input || typeof input !== 'object') {
      return null;
    }

    const candidate = input as Partial<MenuItem>;
    if (
      typeof candidate._id !== 'string' ||
      typeof candidate.name !== 'string' ||
      typeof candidate.price !== 'number'
    ) {
      return null;
    }

    return {
      _id: candidate._id,
      menuId: typeof candidate.menuId === 'string' ? candidate.menuId : '',
      name: candidate.name,
      description: typeof candidate.description === 'string' ? candidate.description : '',
      price: candidate.price,
      prepTimeMinutes: typeof candidate.prepTimeMinutes === 'number' ? candidate.prepTimeMinutes : 15,
      category: typeof candidate.category === 'string' ? candidate.category : 'foetel',
      imageUrl: typeof candidate.imageUrl === 'string' ? candidate.imageUrl : undefined,
      ingredients: Array.isArray(candidate.ingredients)
        ? candidate.ingredients
            .map(ingredient => this.normalizeIngredient(ingredient))
            .filter((ingredient): ingredient is Ingredient => ingredient !== null)
        : [],
    };
  }

  normalizeIngredient(input: unknown): Ingredient | null {
    if (!input || typeof input !== 'object') {
      return null;
    }

    const candidate = input as Partial<Ingredient>;
    if (typeof candidate._id !== 'string' || typeof candidate.name !== 'string') {
      return null;
    }

    const flags = Array.isArray(candidate.flags)
      ? candidate.flags.filter(
          (flag): flag is DietaryFlag =>
            !!flag &&
            typeof flag._id === 'string' &&
            typeof flag.key === 'string' &&
            typeof flag.label === 'string' &&
            (flag.type === 'allergy' || flag.type === 'sensitivity')
        )
      : [];

    return {
      _id: candidate._id,
      name: candidate.name,
      flags,
    };
  }

  isRestaurantPayload(payload: unknown): payload is Restaurant {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as Partial<Restaurant>;
    return (
      typeof candidate.id === 'string' &&
      typeof candidate.name === 'string' &&
      typeof candidate.location === 'object' &&
      candidate.location !== null
    );
  }

  isMenuItemsResponse(payload: unknown): payload is MenuItemsResponse {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as Partial<MenuItemsResponse>;
    return (
      Array.isArray(candidate.items) &&
      typeof candidate.total === 'number' &&
      typeof candidate.offset === 'number' &&
      typeof candidate.limit === 'number' &&
      typeof candidate.hasMore === 'boolean' &&
      typeof candidate.nextOffset === 'number'
    );
  }

  convertMenuItemToDish(item: MenuItem): Dish {
    const flagMap = new Map<string, DietaryFlag>();
    const ingredients = item.ingredients.map((ingredient) => {
      ingredient.flags.forEach((flag) => {
        if (!flagMap.has(flag._id)) {
          flagMap.set(flag._id, flag);
        }
      });
      return {
        id: ingredient._id,
        name: ingredient.name,
      };
    });

    return {
      id: item._id,
      name: item.name,
      description: item.description,
      category: item.category,
      fixedPrice: item.price,
      prepTimeMinutes: item.prepTimeMinutes,
      imageUrl: item.imageUrl ? this.resolveImageUrl(item.imageUrl) : undefined,
      ingredients,
      dietaryFlags: Array.from(flagMap.values()).map((flag) => ({
        id: flag._id,
        key: flag.key,
        label: flag.label,
        type: flag.type,
      })),
      restaurants: [],
    };
  }

  isOpen(restaurant: Restaurant | null): boolean {
    if (!restaurant) return false;
    const hours = restaurant.openingHoursWeekly;
    if (!hours || !hours.length) {
      return !!restaurant.isActive;
    }

    const now = new Date();
    // incoming model: 0 = Monday ... 6 = Sunday
    const jsDay = now.getDay(); // 0 = Sunday, 1 = Monday ...
    const dayIndex = jsDay === 0 ? 6 : jsDay - 1; // map to 0..6 where 0=Monday

    const today = hours.find((h) => Number(h.day) === dayIndex);
    if (!today || !today.open || !today.close) {
      return false;
    }

    const toMinutes = (t: string) => {
      const [hh, mm] = t.split(':').map(Number);
      return hh * 60 + (mm || 0);
    };

    const openMin = toMinutes(today.open);
    const closeMin = toMinutes(today.close);
    const currentMin = now.getHours() * 60 + now.getMinutes();

    if (closeMin > openMin) {
      return currentMin >= openMin && currentMin < closeMin;
    }

    // overnight closing (e.g., open 18:00 close 02:00)
    return currentMin >= openMin || currentMin < closeMin;
  }

  bookTable() {
    if (this.restaurantId()) {
      this.router.navigate(['/booking'], {
        queryParams: { restaurant: this.restaurantId() },
      });
    }
  }

  onRowMouseEnter(index: number) {
    this.hoveredRowIndex.set(index);
  }

  onRowMouseLeave() {
    this.hoveredRowIndex.set(null);
  }

  private resolveImageUrl(imageUrl: string | undefined): string {
    if (!imageUrl) return '';

    const trimmed = imageUrl.trim();
    if (!trimmed) return '';

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }

    if (trimmed.startsWith('/')) {
      return `http://localhost:3000${trimmed}`;
    }

    return `http://localhost:3000/${trimmed}`;
  }
}
