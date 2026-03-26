import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  features = [
    {
      icon: 'restaurant',
      title: 'Böngészés',
      description: 'Fedezz fel a különbőző éttermeket',
    },
    {
      icon: 'calendar_today',
      title: 'Foglalás',
      description: 'Foglalj asztalt gyorsan és egyszerűen',
    },
    {
      icon: 'menu_book',
      title: 'Étlapok',
      description: 'Tekintsd meg előre az étlapot',
    },
    {
      icon: 'favorite',
      title: 'Kedvencek',
      description: 'Mentsd el kedvenc éttermedet, ételeidet',
    },
  ];

  popularRestaurants: any[] = [
    /*{ name: 'Zöld Ház', location: '1051 Budapest' },
    { name: 'Friss Étel', location: '1067 Budapest' },
    { name: 'Természet Közepe', location: '1011 Budapest' },
    { name: 'Grillmester', location: '1082 Budapest' }*/
  ];
}
