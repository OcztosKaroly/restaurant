import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { RestaurantsComponent } from './pages/restaurants/restaurants.component';
import { DishesComponent } from './pages/dishes/dishes.component';
import { RestaurantDetailComponent } from './pages/restaurant-detail/restaurant-detail.component';
import { BookingComponent } from './pages/booking/booking.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { MyReservationsComponent } from './pages/my-reservations/my-reservations.component';
import { ReservationLookupComponent } from './pages/reservation-lookup/reservation-lookup.component';
import { guestOnlyCanActivate, guestOnlyCanMatch } from './guards/guest-only.guard';
import { authRequiredCanActivate, authRequiredCanMatch } from './guards/auth-required.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  {
    path: 'login',
    component: LoginComponent,
    canMatch: [guestOnlyCanMatch],
    canActivate: [guestOnlyCanActivate],
  },
  {
    path: 'register',
    component: RegisterComponent,
    canMatch: [guestOnlyCanMatch],
    canActivate: [guestOnlyCanActivate],
  },
  { path: 'restaurants', component: RestaurantsComponent },
  { path: 'dishes', component: DishesComponent },
  { path: 'foods', redirectTo: 'dishes' },
  { path: 'restaurants/:slug', component: RestaurantDetailComponent },
  { path: 'booking', component: BookingComponent },
  {
    path: 'reservation-lookup',
    component: ReservationLookupComponent,
    canMatch: [guestOnlyCanMatch],
    canActivate: [guestOnlyCanActivate],
  },
  {
    path: 'profile',
    component: ProfileComponent,
    canMatch: [authRequiredCanMatch],
    canActivate: [authRequiredCanActivate],
  },
  {
    path: 'my-reservations',
    component: MyReservationsComponent,
    canMatch: [authRequiredCanMatch],
    canActivate: [authRequiredCanActivate],
  },
  { path: 'browse', component: RestaurantsComponent }, // Alias to restaurants
  { path: 'error', component: NotFoundComponent },
  { path: '**', redirectTo: 'error' }, // Wildcard route for error handling
];
