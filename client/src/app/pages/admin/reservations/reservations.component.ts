import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  AdminApiService,
  AdminRestaurant,
  AdminReservationListItem,
  StaffRestaurantOption,
} from '../../../services/admin-api.service';
import { ApiRequestError } from '../../../services/api-auth.service';
import { AuthService } from '../../../services/auth.service';
import { SuperadminRestaurantSelectorComponent } from '../../../components/superadmin/restaurant-selector/restaurant-selector.component';
import {
  HU_YMD_DATE_FORMATS,
  HuYmdDateAdapter,
} from '../../../components/booking-time-picker-dialog/booking-time-picker-dialog.date-adapter';

type ContactField = 'name' | 'email' | 'phone';
type PaymentFilter = 'all' | 'paid' | 'unpaid';
type RowFormGroup = FormGroup<{
  password: FormControl<string>;
  reason: FormControl<string>;
}>;

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    SuperadminRestaurantSelectorComponent,
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'hu-HU' },
    { provide: DateAdapter, useClass: HuYmdDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: HU_YMD_DATE_FORMATS },
  ],
  templateUrl: './reservations.component.html',
  styleUrl: './reservations.component.scss',
})
export class ReservationsComponent {
  managedRestaurant: AdminRestaurant | null = null;
  restaurantOptions: StaffRestaurantOption[] = [];
  selectedRestaurantId = '';
  reservations: AdminReservationListItem[] = [];
  hasRestaurantContext = false;

  isPageLoading = false;
  isSelectorLoading = true;
  isLoading = false;
  successMessage = '';
  errorMessage = '';

  fromDate: Date | null = null;
  toDate: Date | null = null;
  showOnlyUpcoming = false;
  paymentFilter: PaymentFilter = 'all';

  passwordByReservationId: Record<string, string> = {};
  showPasswordByReservationId: Record<string, boolean> = {};
  cancelReasonByReservationId: Record<string, string> = {};
  rowFormByReservationId: Record<string, RowFormGroup> = {};
  expandedByReservationId: Record<string, boolean> = {};
  contactSectionVisibleByReservationId: Record<string, boolean> = {};
  rowLoadingByReservationId: Record<string, boolean> = {};

  contactCacheByReservationId: Record<string, { name: string; email: string; phone: string }> = {};
  revealedContactsByReservationId: Record<string, { name: string; email: string; phone: string }> = {};
  revealedContactFlagsByReservationId: Record<string, { name: boolean; email: boolean; phone: boolean }> = {};

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    if (this.isSuperadminRole()) {
      await this.loadRestaurantOptions();
      await this.loadSelectedRestaurantData();
      return;
    }

    await this.loadSelectedRestaurantData();
  }

  isSuperadminRole(): boolean {
    return this.authService.currentUser()?.role === 'superadmin';
  }

  async loadRestaurantOptions() {
    this.isSelectorLoading = true;
    this.isPageLoading = false;
    this.isLoading = false;
    this.hasRestaurantContext = false;

    try {
      this.restaurantOptions = await this.adminApiService.listRestaurantOptions();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni a foglaláskezelő adatokat.');
    } finally {
      this.isSelectorLoading = false;
      this.cdr.markForCheck();
    }
  }

  async onRestaurantLoadRequested(restaurantId: string | null) {
    this.selectedRestaurantId = restaurantId || '';
    await this.loadSelectedRestaurantData();
  }

  getPageTitle(): string {
    const restaurantName = this.managedRestaurant?.name?.trim();
    if (!restaurantName) {
      return 'Foglalások kezelése';
    }

    return `${restaurantName} foglalásainak kezelése`;
  }

  async loadSelectedRestaurantData() {
    this.isPageLoading = true;
    this.errorMessage = '';
    this.hasRestaurantContext = this.isSuperadminRole();

    try {
      if (this.isSuperadminRole() && !this.selectedRestaurantId) {
        this.managedRestaurant = null;
        this.selectedRestaurantId = '';
        this.hasRestaurantContext = true;
        await this.loadReservations();
        return;
      }

      this.managedRestaurant = await this.adminApiService.getMyRestaurant(this.selectedRestaurantId || undefined);
      this.selectedRestaurantId = this.managedRestaurant.id;
      this.hasRestaurantContext = true;

      await this.loadReservations();
    } catch (err) {
      this.clearLoadedData();
      this.errorMessage = this.resolveErrorMessage(
        err,
        this.isSuperadminRole()
          ? 'Nem sikerült betölteni a foglalásokat.'
          : 'Nincs hozzárendelt étterem a fiókhoz.'
      );
    } finally {
      this.isPageLoading = false;
      this.cdr.markForCheck();
    }
  }

  async loadReservations(options: { clearVisible?: boolean } = {}) {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (options.clearVisible) {
      this.reservations = [];
      this.collapseAllRows();
      this.cdr.markForCheck();
    }

    try {
      this.reservations = await this.adminApiService.listMyReservations({
        status: 'active',
      }, this.selectedRestaurantId || undefined);
      await new Promise(resolve => setTimeout(resolve, 500));
      this.collapseAllRows();
    } catch (err) {
      this.errorMessage = this.resolveErrorMessage(err, 'Nem sikerült betölteni a foglalásokat.');
      this.clearLoadedData(false);
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  async refreshFromServer() {
    await this.loadReservations({ clearVisible: true });
  }

  resetFilters() {
    this.fromDate = null;
    this.toDate = null;
    this.showOnlyUpcoming = false;
    this.paymentFilter = 'all';
    this.onFiltersChanged();
  }

  onFiltersChanged() {
    this.collapseAllRows();
  }

  setPaymentFilter(value: string) {
    if (value === 'paid' || value === 'unpaid' || value === 'all') {
      this.paymentFilter = value;
      this.onFiltersChanged();
      return;
    }

    this.paymentFilter = 'all';
    this.onFiltersChanged();
  }

  getRestaurantName(): string {
    if (!this.selectedRestaurantId) {
      return 'Nincs étterem kiválasztva';
    }

    return this.managedRestaurant?.name || 'Nincs hozzárendelt étterem';
  }

  getVisibleReservations(): AdminReservationListItem[] {
    const fromDate = this.normalizeStartOfDay(this.fromDate);
    const toDate = this.normalizeEndOfDay(this.toDate);

    const sorted = this.reservations
      .filter(item => item.status === 'active')
      .filter(item => this.matchesPaymentFilter(item))
      .filter(item => {
        if (!fromDate) {
          return true;
        }

        return new Date(item.startAt).getTime() >= fromDate.getTime();
      })
      .filter(item => {
        if (!toDate) {
          return true;
        }

        return new Date(item.startAt).getTime() <= toDate.getTime();
      })
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

    if (!this.showOnlyUpcoming) {
      return sorted;
    }

    return sorted.filter(item => !this.isExpired(item));
  }

  toggleExpanded(itemId: string) {
    if (this.isExpanded(itemId)) {
      this.clearFieldErrors(itemId);
      this.contactSectionVisibleByReservationId[itemId] = false;
    }

    this.expandedByReservationId[itemId] = !this.isExpanded(itemId);
  }

  isExpired(item: AdminReservationListItem): boolean {
    return new Date(item.endAt).getTime() <= Date.now();
  }

  isUpcomingActive(item: AdminReservationListItem): boolean {
    return !this.isExpired(item);
  }

  isCancelBlocked(item: AdminReservationListItem): boolean {
    return this.isExpired(item);
  }

  getPaymentLabel(item: AdminReservationListItem): string {
    if (item.paymentStatus === 'paid') {
      return 'Fizetve';
    }

    if (item.paymentStatus === 'refunded') {
      return 'Visszatérítve';
    }

    return 'Folyamatban';
  }

  getReservationFee(item: AdminReservationListItem): string {
    return `${Number(item.reservationFee || 0)} Ft`;
  }

  getRowPassword(itemId: string): string {
    return this.getRowForm(itemId).controls.password.value || '';
  }

  setRowPassword(itemId: string, value: string) {
    const control = this.getRowForm(itemId).controls.password;
    control.setValue(value || '');
    this.clearServerError(control);
  }

  getRowReason(itemId: string): string {
    return this.getRowForm(itemId).controls.reason.value || '';
  }

  setRowReason(itemId: string, value: string) {
    const control = this.getRowForm(itemId).controls.reason;
    control.setValue(value || '');
    this.clearServerError(control);
  }

  getReasonControl(item: AdminReservationListItem): FormControl<string> {
    const control = this.getRowForm(item.id).controls.reason;
    const shouldBeDisabled = this.isCancelBlocked(item);

    if (shouldBeDisabled && control.enabled) {
      control.disable({ emitEvent: false });
      this.clearServerError(control);
    } else if (!shouldBeDisabled && control.disabled) {
      control.enable({ emitEvent: false });
    }

    return control;
  }

  isPasswordVisible(itemId: string): boolean {
    return this.showPasswordByReservationId[itemId] === true;
  }

  togglePasswordVisibility(itemId: string) {
    this.showPasswordByReservationId[itemId] = !this.showPasswordByReservationId[itemId];
  }

  getPasswordFieldType(itemId: string): 'password' | 'text' {
    return this.isPasswordVisible(itemId) ? 'text' : 'password';
  }

  isExpanded(itemId: string): boolean {
    return this.expandedByReservationId[itemId] === true;
  }

  isContactSectionVisible(itemId: string): boolean {
    return this.contactSectionVisibleByReservationId[itemId] === true;
  }

  getPasswordError(itemId: string): string {
    const control = this.getRowForm(itemId).controls.password;
    if (!this.shouldShowControlError(control)) {
      return '';
    }

    if (control.hasError('server')) {
      return String(control.getError('server'));
    }

    if (control.hasError('required')) {
      return 'A művelethez admin jelszó megerősítés szükséges.';
    }

    return '';
  }

  getReasonError(itemId: string): string {
    const control = this.getRowForm(itemId).controls.reason;
    if (!this.shouldShowControlError(control)) {
      return '';
    }

    if (control.hasError('server')) {
      return String(control.getError('server'));
    }

    if (control.hasError('required')) {
      return 'Az indoklás megadása kötelező.';
    }

    if (control.hasError('minlength')) {
      return 'Túl kevés karakter az indokláshoz (minimum 5).';
    }

    return '';
  }

  isPasswordInvalid(itemId: string): boolean {
    const control = this.getRowForm(itemId).controls.password;
    return control.invalid && this.shouldShowControlError(control);
  }

  clearFieldErrors(itemId: string) {
    const form = this.getRowForm(itemId);
    this.clearServerError(form.controls.password);
    this.clearServerError(form.controls.reason);
    this.resetControlUiState(form.controls.password);
    this.resetControlUiState(form.controls.reason);
  }

  isRowLoading(itemId: string): boolean {
    return this.rowLoadingByReservationId[itemId] === true;
  }

  async viewSensitiveDetails(item: AdminReservationListItem) {
    if (this.isRowLoading(item.id)) {
      return;
    }

    if (this.contactCacheByReservationId[item.id]) {
      this.contactSectionVisibleByReservationId[item.id] = true;
      return;
    }

    this.clearFieldErrors(item.id);

    if (!this.ensurePasswordPresent(item.id)) {
      return;
    }

    this.rowLoadingByReservationId[item.id] = true;
    this.cdr.markForCheck();

    try {
      if (!this.contactCacheByReservationId[item.id]) {
        const adminPassword = this.getRowPassword(item.id).trim();
        await this.adminApiService.confirmReservationViewAccess(item.id, adminPassword, this.selectedRestaurantId || undefined);

        const [name, email, phone] = await Promise.all([
          this.adminApiService.revealReservationContactField(item.id, adminPassword, 'name', this.selectedRestaurantId || undefined),
          this.adminApiService.revealReservationContactField(item.id, adminPassword, 'email', this.selectedRestaurantId || undefined),
          this.adminApiService.revealReservationContactField(item.id, adminPassword, 'phone', this.selectedRestaurantId || undefined),
        ]);

        this.contactCacheByReservationId[item.id] = { name, email, phone };
      }

      this.contactSectionVisibleByReservationId[item.id] = true;
      this.getRowForm(item.id).controls.password.reset('');
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült hitelesíteni a megtekintést.');
      const passwordControl = this.getRowForm(item.id).controls.password;
      this.setServerError(passwordControl, message);
      passwordControl.markAsTouched();
      this.cdr.detectChanges();
    } finally {
      this.rowLoadingByReservationId[item.id] = false;
      this.cdr.markForCheck();
    }
  }

  revealContactField(itemId: string, field: ContactField) {
    if (this.isContactFieldRevealed(itemId, field)) {
      return;
    }

    const cache = this.contactCacheByReservationId[itemId];
    if (!cache) {
      return;
    }

    const previous = this.revealedContactsByReservationId[itemId] || { name: '', email: '', phone: '' };
    this.revealedContactsByReservationId[itemId] = {
      ...previous,
      [field]: cache[field] || '',
    };

    const previousFlags = this.revealedContactFlagsByReservationId[itemId] || {
      name: false,
      email: false,
      phone: false,
    };
    this.revealedContactFlagsByReservationId[itemId] = {
      ...previousFlags,
      [field]: true,
    };
  }

  async cancelReservation(item: AdminReservationListItem) {
    this.clearFieldErrors(item.id);

    if (this.isCancelBlocked(item)) {
      return;
    }

    const form = this.getRowForm(item.id);
    form.markAllAsTouched();
    form.updateValueAndValidity();

    if (form.invalid) {
      return;
    }

    const adminPassword = form.controls.password.value.trim();
    const reason = form.controls.reason.value.trim();

    this.rowLoadingByReservationId[item.id] = true;
    this.cdr.markForCheck();

    try {
      await this.adminApiService.cancelReservation(item.id, reason, adminPassword, this.selectedRestaurantId || undefined);
      this.successMessage = 'A foglalás visszamondása sikeres.';
      this.removeReservationFromList(item.id);
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült visszamondani a foglalást.');
      if (this.looksLikePasswordError(message)) {
        const passwordControl = this.getRowForm(item.id).controls.password;
        this.setServerError(passwordControl, message);
        passwordControl.markAsTouched();
        this.cdr.detectChanges();
      } else if (this.looksLikeReasonError(message)) {
        const reasonControl = this.getRowForm(item.id).controls.reason;
        this.setServerError(reasonControl, message);
        reasonControl.markAsTouched();
      } else {
        this.errorMessage = message;
      }
    } finally {
      this.rowLoadingByReservationId[item.id] = false;
      this.cdr.markForCheck();
    }
  }

  getContactFieldValue(itemId: string, field: ContactField): string {
    if (!this.isContactFieldRevealed(itemId, field)) {
      return 'Kattints a felfedéshez';
    }

    const values = this.revealedContactsByReservationId[itemId];
    if (!values) {
      return 'Kattints a felfedéshez';
    }

    return values[field] || 'Kattints a felfedéshez';
  }

  isContactFieldRevealed(itemId: string, field: ContactField): boolean {
    const flags = this.revealedContactFlagsByReservationId[itemId];
    if (!flags) {
      return false;
    }

    return flags[field] === true;
  }

  getContactFieldPlaceholder(field: ContactField): string {
    return 'Kattints a felfedéshez';
  }

  getExpandButtonAriaLabel(itemId: string): string {
    return this.isExpanded(itemId) ? 'Részletek összecsukása' : 'Részletek lenyitása';
  }

  formatDateTime(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return '-';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}.${month}.${day} ${hour}:${minute}`;
  }

  private normalizeStartOfDay(value: Date | null): Date | null {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      return null;
    }

    const normalized = new Date(value.getTime());
    normalized.setHours(0, 0, 0, 0);
    return normalized;
  }

  private normalizeEndOfDay(value: Date | null): Date | null {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      return null;
    }

    const normalized = new Date(value.getTime());
    normalized.setHours(23, 59, 59, 999);
    return normalized;
  }

  private matchesPaymentFilter(item: AdminReservationListItem): boolean {
    if (this.paymentFilter === 'paid') {
      return item.paymentStatus === 'paid';
    }

    if (this.paymentFilter === 'unpaid') {
      return item.paymentStatus !== 'paid';
    }

    return true;
  }

  private looksLikePasswordError(message: string): boolean {
    const normalized = (message || '').toLowerCase();
    return normalized.includes('jelszó');
  }

  private looksLikeReasonError(message: string): boolean {
    const normalized = (message || '').toLowerCase();
    return normalized.includes('indok') || normalized.includes('karakter');
  }

  private collapseAllRows() {
    this.expandedByReservationId = {};
    this.contactSectionVisibleByReservationId = {};
    this.clearAllRowState();
  }

  private clearLoadedData(resetRestaurant = true) {
    this.reservations = [];
    this.collapseAllRows();
    this.isLoading = false;
    if (resetRestaurant) {
      this.managedRestaurant = null;
      this.selectedRestaurantId = '';
      this.hasRestaurantContext = false;
    }
  }

  private clearAllRowState() {
    this.passwordByReservationId = {};
    this.showPasswordByReservationId = {};
    this.cancelReasonByReservationId = {};
    this.rowFormByReservationId = {};
    this.rowLoadingByReservationId = {};
    this.contactCacheByReservationId = {};
    this.revealedContactsByReservationId = {};
    this.revealedContactFlagsByReservationId = {};
  }

  private removeReservationFromList(itemId: string) {
    this.reservations = this.reservations.filter(item => item.id !== itemId);

    delete this.passwordByReservationId[itemId];
    delete this.showPasswordByReservationId[itemId];
    delete this.cancelReasonByReservationId[itemId];
    delete this.rowFormByReservationId[itemId];
    delete this.expandedByReservationId[itemId];
    delete this.contactSectionVisibleByReservationId[itemId];
    delete this.rowLoadingByReservationId[itemId];
    delete this.contactCacheByReservationId[itemId];
    delete this.revealedContactsByReservationId[itemId];
    delete this.revealedContactFlagsByReservationId[itemId];
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof ApiRequestError && error.message) {
      return error.message;
    }

    if (error instanceof Error && error.message) {
      return error.message;
    }

    return fallback;
  }

  private ensurePasswordPresent(itemId: string): boolean {
    const control = this.getRowForm(itemId).controls.password;
    if ((control.value || '').trim()) {
      return true;
    }

    control.markAsTouched();
    control.updateValueAndValidity();
    return false;
  }

  getRowForm(itemId: string): RowFormGroup {
    const existing = this.rowFormByReservationId[itemId];
    if (existing) {
      return existing;
    }

    const next: RowFormGroup = new FormGroup({
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      reason: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(5)],
      }),
    });

    this.rowFormByReservationId[itemId] = next;
    return next;
  }

  private shouldShowControlError(control: FormControl<string>): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  private clearServerError(control: FormControl<string>) {
    const existing = control.errors;
    if (!existing || !Object.prototype.hasOwnProperty.call(existing, 'server')) {
      return;
    }

    const { server, ...rest } = existing;
    void server;
    control.setErrors(Object.keys(rest).length > 0 ? rest : null);
  }

  private setServerError(control: FormControl<string>, message: string) {
    control.setErrors({ ...(control.errors || {}), server: message });
  }

  private resetControlUiState(control: FormControl<string>) {
    control.markAsPristine();
    control.markAsUntouched();
    control.updateValueAndValidity({ onlySelf: true, emitEvent: false });
  }
}
