import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { A11yModule } from '@angular/cdk/a11y';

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
  menuName: string;
  name: string;
  description: string;
  price: number;
  prepTimeMinutes: number;
  category: string;
  ingredients: Ingredient[];
  isAvailable: boolean;
}

interface OpeningHours {
  day: number; // 0=Monday, 6=Sunday
  open: string; // "11:00"
  close: string; // "23:00"
}

interface BookingPolicy {
  slotMinutes?: number;
  guestPrepaymentRequired?: boolean;
  registeredPrepaymentRequired?: boolean;
}

interface Restaurant {
  slug: string;
  name: string;
  location: {
    city: string;
    address: string;
  };
  timezone?: string;
  services?: string[];
  openingHoursWeekly?: OpeningHours[];
  defaultCapacityPerSlot?: number;
  bookingPolicy?: BookingPolicy;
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
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    A11yModule,
  ],
  templateUrl: './restaurant-detail.component.html',
  styleUrl: './restaurant-detail.component.scss',
})
export class RestaurantDetailComponent {
  restaurantSlug = signal<string | null>(null);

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

  selectedMenuItemId = signal<string | null>(null);

  constructor(private route: ActivatedRoute, private router: Router) {}

  async ngOnInit() {
    this.route.params.subscribe(async (params) => {
      const routeSlug = typeof params['slug'] === 'string' ? params['slug'] : null;
      this.restaurantSlug.set(routeSlug);
      if (!routeSlug) {
        this.restaurantError.set('Érvénytelen étterem azonosító.');
        this.isRestaurantLoading.set(false);
        return;
      }

      this.resetMenuState();
      await this.loadRestaurant(routeSlug);

      if (!this.restaurantError()) {
        await this.loadMenuProgressively(routeSlug);
      }
    });
  }

  async loadRestaurant(slug: string) {
    this.isRestaurantLoading.set(true);
    this.restaurantError.set('');

    try {
      const res = await fetch(`http://localhost:3000/api/restaurants/by-slug/${encodeURIComponent(slug)}`);
      if (!res.ok) {
        this.restaurantError.set('Az étterem nem található vagy nem elérhető.');
        this.restaurant.set(null);
        return;
      }

      const payload: unknown = await res.json();
      if (!this.isRestaurantPayload(payload)) {
        throw new Error('Invalid restaurant payload format');
      }

      this.restaurant.set(payload as Restaurant);
    } catch (err) {
      console.error('Failed to load restaurant', err);
      this.restaurantError.set('Nem sikerült betölteni az étterem adatait.');
      this.restaurant.set(null);
    } finally {
      this.isRestaurantLoading.set(false);
    }
  }

  async loadMenuProgressively(restaurantSlug: string) {
    this.isMenuInitialLoading.set(true);
    this.menuError.set('');

    try {
      await this.loadNextMenuChunk(restaurantSlug);
      while (this.menuHasMore()) {
        await this.loadNextMenuChunk(restaurantSlug);
      }
    } catch (err) {
      console.error('Failed to load menu', err);
      this.menuError.set('Nem sikerült betölteni az étlapot.');
    } finally {
      this.isMenuInitialLoading.set(false);
    }
  }

  async loadNextMenuChunk(restaurantSlug: string) {
    if (!this.menuHasMore() || this.isMenuLoadingMore()) {
      return;
    }

    this.isMenuLoadingMore.set(true);

    try {
      const response = await fetch(
        `http://localhost:3000/api/restaurants/${encodeURIComponent(restaurantSlug)}/menu-items?offset=${this.menuNextOffset}&limit=${this.menuPageSize}`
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
    this.selectedMenuItemId.set(null);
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
      menuName: typeof candidate.menuName === 'string' ? candidate.menuName : 'Étlap',
      name: candidate.name,
      description: typeof candidate.description === 'string' ? candidate.description : '',
      price: candidate.price,
      prepTimeMinutes: typeof candidate.prepTimeMinutes === 'number' ? candidate.prepTimeMinutes : 15,
      category: typeof candidate.category === 'string' ? candidate.category : 'foetel',
      isAvailable: candidate.isAvailable !== false,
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
      typeof candidate.slug === 'string' &&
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

  selectMenuItem(item: MenuItem) {
    this.selectedMenuItemId.set(this.selectedMenuItemId() === item._id ? null : item._id);
  }

  isMenuItemExpanded(item: MenuItem) {
    return this.selectedMenuItemId() === item._id;
  }

  getAllergenLabel(type: 'allergy' | 'sensitivity'): string {
    return type === 'allergy' ? 'Allergia' : 'Érzékenység';
  }

  getAllergenColor(type: 'allergy' | 'sensitivity'): string {
    return type === 'allergy' ? 'warn' : 'accent';
  }

  bookTable() {
    if (this.restaurantSlug()) {
      this.router.navigate(['/booking'], {
        queryParams: { restaurant: this.restaurantSlug() },
      });
    }
  }
}
