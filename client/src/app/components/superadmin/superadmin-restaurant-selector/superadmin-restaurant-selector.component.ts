import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { StaffRestaurantOption } from '../../../services/admin-api.service';

@Component({
  selector: 'app-superadmin-restaurant-selector',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatFormFieldModule, MatSelectModule],
  templateUrl: './superadmin-restaurant-selector.component.html',
  styleUrl: './superadmin-restaurant-selector.component.scss',
})
export class SuperadminRestaurantSelectorComponent {
  @Input() options: StaffRestaurantOption[] = [];
  @Input() selectedRestaurantId = '';
  @Input() isLoading = false;
  @Input() selectorTitle = 'Szerkeszteni kívánt étterem kiválasztása';
  @Input() loadButtonLabel = 'Betöltés';

  @Output() selectedRestaurantIdChange = new EventEmitter<string>();
  @Output() loadRequested = new EventEmitter<string | null>();

  onSelectionChanged(value: string) {
    this.selectedRestaurantId = value;
    this.selectedRestaurantIdChange.emit(value);
  }

  onLoadClicked() {
    const cleaned = this.selectedRestaurantId.trim();
    this.loadRequested.emit(cleaned ? cleaned : null);
  }

  getRestaurantLabel(option: StaffRestaurantOption): string {
    const city = option.location?.city ? `, ${option.location.city}` : '';
    const state = option.isActive ? '' : ' (inaktív)';
    return `${option.name}${city}${state}`;
  }
}