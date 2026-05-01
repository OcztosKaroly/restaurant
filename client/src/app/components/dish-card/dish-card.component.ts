import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Dish } from '../../models/dish.model';

@Component({
  selector: 'app-dish-card',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule, MatIconModule, MatButtonModule],
  templateUrl: './dish-card.component.html',
  styleUrl: './dish-card.component.scss',
})
export class DishCardComponent {
  @Input() dish!: Dish;

  expanded = false;
  restaurantPreviewCount = 3;

  get visibleRestaurants() {
    return this.expanded ? this.dish.restaurants : this.dish.restaurants.slice(0, this.restaurantPreviewCount);
  }

  get hasHiddenRestaurants() {
    return this.dish.restaurants.length > this.restaurantPreviewCount;
  }

  toggleRestaurants() {
    this.expanded = !this.expanded;
  }

  formatPrice() {
    return `${this.dish.fixedPrice} Ft`;
  }

  getFlagIcon(flagType: 'allergy' | 'sensitivity') {
    return flagType === 'allergy' ? 'priority_high' : 'warning_amber';
  }

  getFlagClass(flagType: 'allergy' | 'sensitivity') {
    return flagType === 'allergy' ? 'allergy' : 'sensitivity';
  }
}
