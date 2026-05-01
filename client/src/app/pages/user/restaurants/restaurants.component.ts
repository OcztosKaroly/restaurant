import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { resolveBackendAssetUrl } from '../../../services/api-auth.service';

interface Restaurant {
  id: string;
  name: string;
  location: string;
  rating: number;
  cuisine: string;
  imageUrl?: string;
  isOpen: boolean;
}

interface RestaurantsPageResponse {
  items: Array<Record<string, unknown>>;
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  nextOffset: number;
}

@Component({
  selector: 'app-restaurants',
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
    MatCheckboxModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './restaurants.component.html',
  styleUrl: './restaurants.component.scss',
})
export class RestaurantsComponent {
  restaurants: Restaurant[] = [];
  isLoaded = false;
  isLoadingMore = false;
  hasMore = true;
  filterError = '';
  loadError = '';
  totalRestaurants = 0;

  filterForm: FormGroup;
  filteredRestaurants: Restaurant[];
  private nextOffset = 0;
  private readonly pageSize = 9;
  private readonly searchPattern = /^[\p{L}\p{N}\s\-.,'"()!?/]*$/u;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private cd: ChangeDetectorRef
  ) {
    this.filteredRestaurants = this.restaurants;
    this.filterForm = this.formBuilder.group({
      search: ['', [Validators.maxLength(100), Validators.pattern(this.searchPattern)]],
      cuisine: [''],
      openOnly: [false],
    });

    this.filterForm.valueChanges.subscribe(() => this.applyFilters());
  }

  ngOnInit() {
    this.loadRestaurantsProgressively();
  }

  async loadRestaurantsProgressively() {
    try {
      await this.loadNextPage();
      await new Promise((resolve) => setTimeout(resolve, 500));

      while (this.hasMore) {
        await this.loadNextPage();
      }

      this.isLoaded = true;
      this.cd.detectChanges();
    } catch (err) {
      console.error('Failed to load restaurants', err);
      this.loadError = 'Nem sikerült betölteni az éttermeket. Kérlek próbáld meg később.';
      this.isLoaded = true;
      this.cd.detectChanges();
    }
  }

  async loadNextPage() {
    if (!this.hasMore || this.isLoadingMore) {
      return;
    }

    this.isLoadingMore = true;
    this.cd.detectChanges();

    try {
      const res = await fetch(
        `http://localhost:3000/api/restaurants?offset=${this.nextOffset}&limit=${this.pageSize}`
      );
      if (!res.ok) {
        throw new Error(`Failed to fetch restaurants chunk (${res.status})`);
      }

      const payload: unknown = await res.json();
      if (!this.isRestaurantsPageResponse(payload)) {
        throw new Error('Invalid restaurants payload format');
      }

      const page = payload as RestaurantsPageResponse;
      const normalized = page.items
        .map(item => this.normalizeRestaurant(item))
        .filter((item): item is Restaurant => item !== null);

      this.restaurants = [...this.restaurants, ...normalized];
      this.totalRestaurants = page.total;
      this.hasMore = page.hasMore;
      this.nextOffset = page.nextOffset;

      this.applyFilters();
      this.cd.detectChanges();
    } finally {
      this.isLoadingMore = false;
      this.cd.detectChanges();
    }
  }

  applyFilters() {
    if (this.filterForm.invalid) {
      this.filterError = 'Érvénytelen keresési érték. Kérlek ellenőrizd a szűrőt.';
      this.filteredRestaurants = this.restaurants;
      return;
    }

    this.filterError = '';

    const { search, cuisine, openOnly } = this.getSafeFilterValues();

    this.filteredRestaurants = this.restaurants.filter((restaurant) => {
      const matchSearch =
        !search ||
        restaurant.name.toLowerCase().includes(search.toLowerCase()) ||
        restaurant.location.toLowerCase().includes(search.toLowerCase());

      const matchCuisine = !cuisine || restaurant.cuisine === cuisine;
      const matchOpen = !openOnly || restaurant.isOpen;

      return matchSearch && matchCuisine && matchOpen;
    });
  }

  onResetFilters() {
    this.filterForm.reset({
      search: '',
      cuisine: '',
      openOnly: false,
    });
    this.filterError = '';
    this.applyFilters();
  }

  getSafeFilterValues() {
    const raw = this.filterForm.value;
    const search = typeof raw.search === 'string' ? raw.search.slice(0, 100).trim() : '';
    const cuisine = typeof raw.cuisine === 'string' ? raw.cuisine : '';
    const openOnly = Boolean(raw.openOnly);

    return { search, cuisine, openOnly };
  }

  getUniqueCuisines() {
    return [...new Set(this.restaurants.map((r) => r.cuisine))];
  }

  normalizeRestaurant(input: Record<string, unknown>): Restaurant | null {
    const id = input['id'];
    const name = input['name'];
    if (typeof id !== 'string' || typeof name !== 'string') {
      return null;
    }

    const location = input['location'] as { city?: string; address?: string } | undefined;
    const rating = typeof input['rating'] === 'number' ? input['rating'] : 0;
    const services = Array.isArray(input['services'])
      ? input['services'].filter((service): service is string => typeof service === 'string')
      : [];

    const openingHoursWeekly = input['openingHoursWeekly'] as Array<{ day?: number; open?: string; close?: string }> | undefined;
    const isOpen = this.isRestaurantOpenNow(openingHoursWeekly);

    return {
      id,
      name,
      location: `${location?.address || ''}, ${location?.city || ''}`.replace(/^,\s*|,\s*$/g, ''),
      rating,
      cuisine: services.length ? services[0] : '',
      imageUrl: resolveBackendAssetUrl(typeof input['imageUrl'] === 'string' ? input['imageUrl'] : ''),
      isOpen,
    };
  }

  isRestaurantsPageResponse(payload: unknown): payload is RestaurantsPageResponse {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as Partial<RestaurantsPageResponse>;
    return (
      Array.isArray(candidate.items) &&
      typeof candidate.total === 'number' &&
      typeof candidate.offset === 'number' &&
      typeof candidate.limit === 'number' &&
      typeof candidate.hasMore === 'boolean' &&
      typeof candidate.nextOffset === 'number'
    );
  }

  private isRestaurantOpenNow(openingHoursWeekly: Array<{ day?: number; open?: string; close?: string }> | undefined): boolean {
    if (!Array.isArray(openingHoursWeekly)) return false;
    const now = new Date();
    const jsDay = now.getDay();
    const todayIndex = jsDay === 0 ? 6 : jsDay - 1;
    const today = openingHoursWeekly.find((h) => Number(h.day) === Number(todayIndex));
    if (!today || !today.open || !today.close) return false;

    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return nowTime >= today.open && nowTime <= today.close;
  }

  viewRestaurant(id: string) {
    this.router.navigate(['/restaurants', id]);
  }
}
