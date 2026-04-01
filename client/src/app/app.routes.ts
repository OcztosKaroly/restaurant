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
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { SuperadminDashboardComponent } from './pages/superadmin-dashboard/superadmin-dashboard.component';
import { AdminRestaurantSettingsComponent } from './pages/admin-restaurant-settings/admin-restaurant-settings.component';
import { AdminReservationsComponent } from './pages/admin-reservations/admin-reservations.component';
import { AdminReservationDetailComponent } from './pages/admin-reservation-detail/admin-reservation-detail.component';
import { AdminRestaurantMenusComponent } from './pages/admin-restaurant-menus/admin-restaurant-menus.component';
import { AdminRestaurantDishesComponent } from './pages/admin-restaurant-dishes/admin-restaurant-dishes.component';
import { AdminCapacityClosuresComponent } from './pages/admin-capacity-closures/admin-capacity-closures.component';
import { SuperadminAdminsComponent } from './pages/superadmin-admins/superadmin-admins.component';
import { guestOnlyCanActivate, guestOnlyCanMatch } from './guards/guest-only.guard';
import { authRequiredCanActivate, authRequiredCanMatch } from './guards/auth-required.guard';
import {
  userOnlyCanActivate,
  userOnlyCanMatch,
  staffOnlyCanActivate,
  staffOnlyCanMatch,
  superadminOnlyCanActivate,
  superadminOnlyCanMatch,
  nonStaffCanActivate,
  nonStaffCanMatch,
} from './guards/role.guard';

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
  { path: 'restaurants/:id', component: RestaurantDetailComponent },
  {
    path: 'booking',
    component: BookingComponent,
    canMatch: [nonStaffCanMatch],
    canActivate: [nonStaffCanActivate],
  },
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
    canMatch: [userOnlyCanMatch],
    canActivate: [userOnlyCanActivate],
  },
  {
    path: 'admin',
    canMatch: [staffOnlyCanMatch],
    canActivate: [staffOnlyCanActivate],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'restaurant/settings', component: AdminRestaurantSettingsComponent },
      { path: 'restaurant/menus', component: AdminRestaurantMenusComponent },
      { path: 'restaurant/dishes', component: AdminRestaurantDishesComponent },
      { path: 'restaurant/capacity', component: AdminCapacityClosuresComponent },
      { path: 'reservations', component: AdminReservationsComponent },
      { path: 'reservations/:id', component: AdminReservationDetailComponent },
    ],
  },
  {
    path: 'superadmin',
    canMatch: [superadminOnlyCanMatch],
    canActivate: [superadminOnlyCanActivate],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: SuperadminDashboardComponent },
      { path: 'admins', component: SuperadminAdminsComponent },
    ],
  },
  { path: 'browse', component: RestaurantsComponent }, // Alias to restaurants
  { path: 'error', component: NotFoundComponent },
  { path: '**', redirectTo: 'error' }, // Wildcard route for error handling
];
