import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/user/login/login.component';
import { RegisterComponent } from './pages/user/register/register.component';
import { RestaurantsComponent } from './pages/user/restaurants/restaurants.component';
import { DishesComponent } from './pages/user/dishes/dishes.component';
import { RestaurantDetailComponent } from './pages/user/restaurant-detail/restaurant-detail.component';
import { BookingComponent } from './pages/user/booking/booking.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { ProfileComponent } from './pages/user/profile/profile.component';
import { MyReservationsComponent } from './pages/user/my-reservations/my-reservations.component';
import { ReservationLookupComponent } from './pages/user/reservation-lookup/reservation-lookup.component';
import { DashboardComponent } from './pages/admin/dashboard/dashboard.component';
import { CapacityClosuresComponent } from './pages/admin/capacity-closures/capacity-closures.component';
import { ReservationDetailComponent } from './pages/admin/reservation-detail/reservation-detail.component';
import { ReservationsComponent } from './pages/admin/reservations/reservations.component';
import { RestaurantDishesComponent } from './pages/admin/restaurant-dishes/restaurant-dishes.component';
import { RestaurantSettingsComponent } from './pages/admin/restaurant-settings/restaurant-settings.component';
import { AdminsComponent } from './pages/superadmin/admins/admins.component';
import { SuperDashboardComponent } from './pages/superadmin/dashboard/dashboard.component';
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
  {
    path: '',
    pathMatch: 'full',
    component: HomeComponent,
  },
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
  {
    path: 'restaurants',
    component: RestaurantsComponent,
    canMatch: [nonStaffCanMatch],
    canActivate: [nonStaffCanActivate],
  },
  {
    path: 'dishes',
    component: DishesComponent,
    canMatch: [nonStaffCanMatch],
    canActivate: [nonStaffCanActivate],
  },
  { path: 'foods', redirectTo: 'dishes' },
  {
    path: 'restaurants/:id',
    component: RestaurantDetailComponent,
    canMatch: [nonStaffCanMatch],
    canActivate: [nonStaffCanActivate],
  },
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
      { path: 'dashboard', component: DashboardComponent },
      { path: 'restaurant/settings', component: RestaurantSettingsComponent },
      { path: 'restaurant/dishes', component: RestaurantDishesComponent },
      { path: 'restaurant/capacity', component: CapacityClosuresComponent },
      { path: 'reservations', component: ReservationsComponent },
      { path: 'reservations/:id', component: ReservationDetailComponent },
    ],
  },
  {
    path: 'superadmin',
    canMatch: [superadminOnlyCanMatch],
    canActivate: [superadminOnlyCanActivate],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: SuperDashboardComponent },
      { path: 'admins', component: AdminsComponent },
    ],
  },
  {
    path: 'browse',
    component: RestaurantsComponent,
    canMatch: [nonStaffCanMatch],
    canActivate: [nonStaffCanActivate],
  }, // Alias to restaurants
  { path: 'error', component: NotFoundComponent },
  { path: '**', redirectTo: 'error' }, // Wildcard route for error handling
];
