import { ChangeDetectorRef, Component, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroupDirective,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import {
  AdminApiService,
  AdminRestaurantAssignedAdmin,
  AdminRestaurant,
  CreateSuperadminRestaurantPayload,
  StaffRestaurantOption,
  UpdateMyRestaurantPayload,
} from '../../../services/admin-api.service';
import { ApiRequestError, resolveBackendAssetUrl } from '../../../services/api-auth.service';
import { AuthService } from '../../../services/auth.service';
import { SuperadminRestaurantSelectorComponent } from '../../../components/superadmin/restaurant-selector/restaurant-selector.component';
import { RestaurantDeletePanelComponent } from '../../../components/superadmin/restaurant-delete-panel/restaurant-delete-panel.component';

type StatusType = '' | 'error' | 'success';

type OpeningHourRowGroup = FormGroup<{
  enabled: FormControl<boolean>;
  open: FormControl<string>;
  close: FormControl<string>;
}>;

interface ServiceOption {
  value: string;
  label: string;
}

const DAY_LABELS = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
const WEEKDAY_ORDER = [0, 1, 2, 3, 4, 5, 6];
const HOUR_ONLY_PATTERN = /^([01]\d|2[0-3]):00$/;

const SERVICE_OPTIONS: ServiceOption[] = [
  { value: 'dine-in', label: 'Helyben fogyasztás' },
  { value: 'takeaway', label: 'Elvitel' },
  { value: 'delivery', label: 'Kiszállítás' },
  { value: 'drive-thru', label: 'Autós átvétel' },
  { value: 'catering', label: 'Rendezvény kiszolgálás' },
];

@Component({
  selector: 'app-restaurant-settings',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    SuperadminRestaurantSelectorComponent,
    RestaurantDeletePanelComponent,
  ],
  templateUrl: './restaurant-settings.component.html',
  styleUrl: './restaurant-settings.component.scss',
})
export class RestaurantSettingsComponent {
  private readonly formBuilder = inject(FormBuilder);

  @ViewChild('basicFormDirective')
  private basicFormDirective?: FormGroupDirective;

  @ViewChild('openingHoursFormDirective')
  private openingHoursFormDirective?: FormGroupDirective;

  readonly dayLabels = DAY_LABELS;
  readonly serviceOptions = SERVICE_OPTIONS;
  readonly openingTimeOptions = Array.from(
    { length: 24 },
    (_, hour) => `${String(hour).padStart(2, '0')}:00`
  );
  readonly closingTimeOptions = [...this.openingTimeOptions.slice(1), this.openingTimeOptions[0]];

  readonly basicForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    address: ['', [Validators.required, Validators.minLength(5)]],
    services: [[] as string[]],
    defaultCapacityPerSlot: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
    isActive: [true],
    adminPassword: ['', [Validators.required]],
  });

  readonly openingHoursForm = this.formBuilder.group({
    adminPassword: this.formBuilder.nonNullable.control('', [Validators.required]),
    days: this.formBuilder.array<OpeningHourRowGroup>(
      DAY_LABELS.map(() => this.createOpeningHourRowGroup())
    ),
  });

  readonly createConfirmForm = this.formBuilder.nonNullable.group({
    adminPassword: ['', [Validators.required]],
  });

  isLoading = false;
  isSelectorLoading = false;
  isSavingBasic = false;
  isSavingOpeningHours = false;
  isCreatingRestaurant = false;
  isAdminsLoading = false;
  restaurantOptions: StaffRestaurantOption[] = [];
  selectedRestaurantId = '';
  assignedAdmins: AdminRestaurantAssignedAdmin[] = [];

  // image upload state
  isUploadingImage = false;
  imageUploadError = '';
  pendingImageFile: File | null = null;
  loadError = '';
  basicStatusType: StatusType = '';
  basicStatusMessage = '';
  openingStatusType: StatusType = '';
  openingStatusMessage = '';
  createStatusType: StatusType = '';
  createStatusMessage = '';
  showBasicPassword = false;
  showOpeningPassword = false;
  showCreatePassword = false;

  loadedRestaurant: AdminRestaurant | null = null;

  constructor(
    private readonly adminApiService: AdminApiService,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.initializeOpeningHourRowValidation();
  }

  get openingDayGroups(): OpeningHourRowGroup[] {
    return this.openingDayArray.controls;
  }

  getPageTitle(): string {
    if (this.isSuperadminCreateMode()) {
      return 'Új étterem létrehozása';
    }

    const restaurantName = this.loadedRestaurant?.name?.trim();
    if (!restaurantName) {
      return 'Saját étterem beállításai';
    }

    return `${restaurantName} étterem beállításai`;
  }

  isSuperadminRole(): boolean {
    return this.authService.currentUser()?.role === 'superadmin';
  }

  isSuperadminCreateMode(): boolean {
    return this.isSuperadminRole() && !this.selectedRestaurantId;
  }

  getLoadedRestaurantDisplayName(): string {
    return this.loadedRestaurant?.name || '';
  }

  getLoadedRestaurantId(): string {
    return this.loadedRestaurant?.id || '';
  }

  async ngOnInit() {
    if (this.isSuperadminRole()) {
      await this.loadRestaurantOptions();
      return;
    }

    await this.loadRestaurant();
  }

  async loadRestaurantOptions() {
    this.isSelectorLoading = true;
    this.selectedRestaurantId = '';
    this.loadedRestaurant = null;
    this.clearLoadedRestaurantState();
    this.loadError = '';

    try {
      this.restaurantOptions = await this.adminApiService.listRestaurantOptions();
    } catch (err) {
      this.loadError = this.resolveErrorMessage(err, 'Nem sikerült betölteni az étterem listát.');
    } finally {
      this.isSelectorLoading = false;
      this.cdr.markForCheck();
    }
  }

  async onRestaurantLoadRequested(restaurantId: string | null) {
    this.selectedRestaurantId = restaurantId || '';
    await this.loadRestaurant();
  }

  async onRestaurantDeleted() {
    await this.loadRestaurantOptions();
  }

  async loadRestaurant() {
    this.isLoading = true;
    this.loadError = '';
    this.setBasicStatus('', '');
    this.setOpeningStatus('', '');

    try {
      if (this.isSuperadminRole() && !this.selectedRestaurantId) {
        this.loadedRestaurant = null;
        this.clearLoadedRestaurantState();
        return;
      }

      const restaurant = await this.adminApiService.getMyRestaurant(this.selectedRestaurantId);
      this.loadedRestaurant = {
        ...restaurant,
        imageUrl: resolveBackendAssetUrl(restaurant.imageUrl),
      };
      this.patchFormsFromRestaurant(restaurant);
      await this.loadAssignedAdmins();
    } catch (err) {
      this.loadedRestaurant = null;
      this.assignedAdmins = [];
      this.clearLoadedRestaurantState();
      this.loadError = this.resolveErrorMessage(
        err,
        this.isSuperadminRole()
          ? 'Válassz éttermet az adatok betöltéséhez.'
          : 'Nincs hozzárendelt étterem a fiókhoz.'
      );
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  async onRestaurantImageSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    if (!input || !input.files || input.files.length === 0) return;
    const file = input.files[0];
    if (!this.loadedRestaurant) return;

    this.pendingImageFile = file;
    this.imageUploadError = '';
    this.cdr.markForCheck();
  }

  resetBasicSection() {
    if (!this.loadedRestaurant) {
      return;
    }

    this.clearSectionServerErrors('basic');
    this.patchBasicFormFromRestaurant(this.loadedRestaurant);
    this.setBasicStatus('', '');
    this.showBasicPassword = false;
  }

  resetOpeningHoursSection() {
    if (!this.loadedRestaurant) {
      return;
    }

    this.clearSectionServerErrors('opening');
    this.patchOpeningHoursFromRestaurant(this.loadedRestaurant);
    this.setOpeningStatus('', '');
    this.showOpeningPassword = false;
  }

  toggleBasicPasswordVisibility() {
    this.showBasicPassword = !this.showBasicPassword;
  }

  toggleOpeningPasswordVisibility() {
    this.showOpeningPassword = !this.showOpeningPassword;
  }

  toggleCreatePasswordVisibility() {
    this.showCreatePassword = !this.showCreatePassword;
  }

  async createRestaurant() {
    if (this.isCreatingRestaurant || !this.isSuperadminCreateMode()) {
      return;
    }

    this.setCreateStatus('', '');
    this.createConfirmForm.controls.adminPassword.markAsUntouched();
    this.clearServerError(this.createConfirmForm.controls.adminPassword);

    if (!this.validateCreateRestaurantInputs()) {
      return;
    }

    const adminPassword = this.createConfirmForm.controls.adminPassword.value.trim();
    if (!adminPassword) {
      this.createConfirmForm.controls.adminPassword.markAsTouched();
      this.createConfirmForm.controls.adminPassword.setErrors({
        ...(this.createConfirmForm.controls.adminPassword.errors || {}),
        required: true,
      });
      return;
    }

    const basicValue = this.basicForm.getRawValue();
    const payload: CreateSuperadminRestaurantPayload = {
      name: basicValue.name.trim(),
      location: {
        city: basicValue.city.trim(),
        address: basicValue.address.trim(),
      },
      services: this.normalizeServices(basicValue.services),
      openingHoursWeekly: this.buildOpeningHoursPayload(),
      defaultCapacityPerSlot: Number(basicValue.defaultCapacityPerSlot),
      isActive: basicValue.isActive,
      adminPassword,
    };

    this.isCreatingRestaurant = true;
    this.cdr.markForCheck();

    try {
      const createdRestaurant = await this.adminApiService.createRestaurantAsSuperadmin(payload);
      this.restaurantOptions = await this.adminApiService.listRestaurantOptions();
      this.createConfirmForm.reset({ adminPassword: '' });
      this.showCreatePassword = false;
      this.selectedRestaurantId = createdRestaurant.id;
      await this.loadRestaurant();
    } catch (err) {
      const message = this.resolveErrorMessage(err, 'Nem sikerült létrehozni az éttermet.');
      if (message.toLowerCase().includes('jelszó')) {
        this.createConfirmForm.controls.adminPassword.setErrors({
          ...(this.createConfirmForm.controls.adminPassword.errors || {}),
          server: true,
        });
        this.createConfirmForm.controls.adminPassword.markAsTouched();
      } else {
        this.setCreateStatus('error', message);
      }
    } finally {
      this.isCreatingRestaurant = false;
      this.cdr.markForCheck();
    }
  }

  async saveBasicSection() {
    if (this.isSavingBasic) {
      return;
    }

    this.setBasicStatus('', '');

    if (this.basicForm.invalid) {
      this.basicForm.markAllAsTouched();
      return;
    }

    if (this.pendingImageFile) {
      this.isUploadingImage = true;
      this.imageUploadError = '';
      try {
        const imageUrl = await this.adminApiService.uploadRestaurantImage(this.getLoadedRestaurantId(), this.pendingImageFile);
        if (imageUrl && this.loadedRestaurant) {
          this.loadedRestaurant.imageUrl = resolveBackendAssetUrl(imageUrl);
          this.pendingImageFile = null;
        }
      } catch (err) {
        this.imageUploadError = this.resolveErrorMessage(err, 'Nem sikerült feltölteni a képet.');
        this.isUploadingImage = false;
        this.cdr.markForCheck();
        return;
      }
      this.isUploadingImage = false;
    }

    const value = this.basicForm.getRawValue();
    const payload: UpdateMyRestaurantPayload = {
      adminPassword: value.adminPassword.trim(),
      name: value.name.trim(),
      location: {
        city: value.city.trim(),
        address: value.address.trim(),
      },
      services: this.normalizeServices(value.services),
      defaultCapacityPerSlot: Number(value.defaultCapacityPerSlot),
      isActive: value.isActive,
    };

    this.isSavingBasic = true;
    this.cdr.markForCheck();

    try {
      const updatedRestaurant = await this.adminApiService.updateMyRestaurant(payload, this.selectedRestaurantId || undefined);
      this.loadedRestaurant = updatedRestaurant;
      this.clearSectionServerErrors('basic');
      this.patchBasicFormFromRestaurant(updatedRestaurant);
      this.setBasicStatus('success', 'Az alapadatok sikeresen mentve.');
      this.showBasicPassword = false;
    } catch (err) {
      this.applyUpdateErrorToSection(err, 'basic');
    } finally {
      this.isSavingBasic = false;
      this.cdr.markForCheck();
    }
  }

  async saveOpeningHoursSection() {
    if (this.isSavingOpeningHours) {
      return;
    }

    this.setOpeningStatus('', '');

    this.touchEnabledOpeningRows();
    this.syncOpeningRowsValidation();

    if (this.openingHoursForm.invalid) {
      return;
    }

    const openingHoursWeekly = this.buildOpeningHoursPayload();
    const adminPassword = this.openingHoursForm.controls.adminPassword.value.trim();

    const payload: UpdateMyRestaurantPayload = {
      adminPassword,
      openingHoursWeekly,
    };

    this.isSavingOpeningHours = true;
    this.cdr.markForCheck();

    try {
      const updatedRestaurant = await this.adminApiService.updateMyRestaurant(payload, this.selectedRestaurantId || undefined);
      this.loadedRestaurant = updatedRestaurant;
      this.clearSectionServerErrors('opening');
      this.patchOpeningHoursFromRestaurant(updatedRestaurant);
      this.setOpeningStatus('success', 'A nyitvatartás sikeresen mentve.');
      this.showOpeningPassword = false;
    } catch (err) {
      this.applyUpdateErrorToSection(err, 'opening');
    } finally {
      this.isSavingOpeningHours = false;
      this.cdr.markForCheck();
    }
  }

  hasOpenError(index: number): boolean {
    const row = this.openingDayGroups[index];
    if (!row || !row.controls.enabled.value) {
      return false;
    }

    const control = row.controls.open;
    return control.invalid && (control.touched || control.dirty);
  }

  hasCloseError(index: number): boolean {
    const row = this.openingDayGroups[index];
    if (!row || !row.controls.enabled.value) {
      return false;
    }

    const control = row.controls.close;
    return control.invalid && (control.touched || control.dirty);
  }

  getOpenErrorMessage(index: number): string {
    const row = this.openingDayGroups[index];
    const control = row.controls.open;

    if (control.hasError('required')) {
      return 'A nyitási idő kötelező.';
    }

    if (control.hasError('pattern')) {
      return 'Csak egész órás időpont adható meg (pl. 09:00).';
    }

    return 'Érvénytelen időpont.';
  }

  getCloseErrorMessage(index: number): string {
    const row = this.openingDayGroups[index];
    const control = row.controls.close;

    if (control.hasError('required')) {
      return 'A zárási idő kötelező.';
    }

    if (control.hasError('pattern')) {
      return 'Csak egész órás időpont adható meg (pl. 22:00).';
    }

    if (control.hasError('timeOrder')) {
      return 'A zárás időpontja legyen későbbi, mint a nyitás.';
    }

    return 'Érvénytelen időpont.';
  }

  private get openingDayArray(): FormArray<OpeningHourRowGroup> {
    return this.openingHoursForm.controls.days;
  }

  private createOpeningHourRowGroup(): OpeningHourRowGroup {
    return this.formBuilder.group({
      enabled: this.formBuilder.nonNullable.control(false),
      open: this.formBuilder.nonNullable.control('09:00', [
        Validators.required,
        Validators.pattern(HOUR_ONLY_PATTERN),
      ]),
      close: this.formBuilder.nonNullable.control('22:00', [
        Validators.required,
        Validators.pattern(HOUR_ONLY_PATTERN),
      ]),
    });
  }

  private initializeOpeningHourRowValidation() {
    for (const row of this.openingDayGroups) {
      row.controls.enabled.valueChanges.subscribe(enabled => {
        this.applyOpeningControlState(row, enabled);
        this.syncOpeningRowValidation(row);
      });

      row.controls.open.valueChanges.subscribe(() => this.syncOpeningRowValidation(row));
      row.controls.close.valueChanges.subscribe(() => this.syncOpeningRowValidation(row));

      this.applyOpeningControlState(row, row.controls.enabled.value);
      this.syncOpeningRowValidation(row);
    }
  }

  private applyOpeningControlState(row: OpeningHourRowGroup, enabled: boolean) {
    const openControl = row.controls.open;
    const closeControl = row.controls.close;

    if (enabled) {
      openControl.enable({ emitEvent: false });
      closeControl.enable({ emitEvent: false });
      return;
    }

    openControl.disable({ emitEvent: false });
    closeControl.disable({ emitEvent: false });
    this.setControlError(closeControl, 'timeOrder', false);
  }

  private syncOpeningRowsValidation() {
    for (const row of this.openingDayGroups) {
      this.syncOpeningRowValidation(row);
    }
  }

  private syncOpeningRowValidation(row: OpeningHourRowGroup) {
    if (!row.controls.enabled.value) {
      this.setControlError(row.controls.close, 'timeOrder', false);
      return;
    }

    const openValue = row.controls.open.value;
    const closeValue = row.controls.close.value;

    if (!HOUR_ONLY_PATTERN.test(openValue) || !HOUR_ONLY_PATTERN.test(closeValue)) {
      this.setControlError(row.controls.close, 'timeOrder', false);
      return;
    }

    const isInvalidOrder = this.closingClockToMinutes(closeValue) <= this.clockToMinutes(openValue);
    this.setControlError(row.controls.close, 'timeOrder', isInvalidOrder);
  }

  private setControlError(control: AbstractControl, key: string, hasError: boolean) {
    const currentErrors = control.errors || {};

    if (hasError) {
      if (!currentErrors[key]) {
        control.setErrors({ ...currentErrors, [key]: true });
      }
      return;
    }

    if (!currentErrors[key]) {
      return;
    }

    const { [key]: _ignored, ...remainingErrors } = currentErrors;
    control.setErrors(Object.keys(remainingErrors).length > 0 ? remainingErrors : null);
  }

  private touchEnabledOpeningRows() {
    this.openingHoursForm.controls.adminPassword.markAsTouched();
    for (const row of this.openingDayGroups) {
      if (!row.controls.enabled.value) {
        continue;
      }

      row.controls.open.markAsTouched();
      row.controls.close.markAsTouched();
    }
  }

  private buildOpeningHoursPayload(): Array<{ day: number; open: string; close: string }> {
    const rows: Array<{ day: number; open: string; close: string }> = [];

    this.openingDayGroups.forEach((row, uiIndex) => {
      if (!row.controls.enabled.value) {
        return;
      }

      rows.push({
        day: WEEKDAY_ORDER[uiIndex],
        open: row.controls.open.value,
        close: row.controls.close.value,
      });
    });

    return rows;
  }

  private patchFormsFromRestaurant(restaurant: AdminRestaurant) {
    this.patchBasicFormFromRestaurant(restaurant);
    this.patchOpeningHoursFromRestaurant(restaurant);
  }

  private patchBasicFormFromRestaurant(restaurant: AdminRestaurant) {
    this.basicForm.patchValue(
      {
        name: restaurant.name || '',
        city: restaurant.location?.city || '',
        address: restaurant.location?.address || '',
        services: this.normalizeServices(restaurant.services || []),
        defaultCapacityPerSlot: Number(restaurant.defaultCapacityPerSlot || 0),
        isActive: restaurant.isActive !== false,
        adminPassword: '',
      },
      { emitEvent: false }
    );

    this.basicForm.markAsPristine();
    this.basicForm.markAsUntouched();
  }

  private patchOpeningHoursFromRestaurant(restaurant: AdminRestaurant) {
    const byDay = new Map<number, { open: string; close: string }>();

    for (const row of restaurant.openingHoursWeekly || []) {
      if (!row || !Number.isInteger(row.day) || row.day < 0 || row.day > 6) {
        continue;
      }

      byDay.set(row.day, {
        open: row.open,
        close: row.close,
      });
    }

    this.openingDayGroups.forEach((group, uiIndex) => {
      const source = byDay.get(WEEKDAY_ORDER[uiIndex]);
      const enabled = Boolean(source);

      group.patchValue(
        {
          enabled,
          open: source?.open || '09:00',
          close: source?.close || '22:00',
        },
        { emitEvent: false }
      );

      this.applyOpeningControlState(group, enabled);
      this.syncOpeningRowValidation(group);
      group.markAsPristine();
      group.markAsUntouched();
    });

    this.openingHoursForm.controls.adminPassword.setValue('', { emitEvent: false });
    this.openingHoursForm.controls.adminPassword.markAsPristine();
    this.openingHoursForm.controls.adminPassword.markAsUntouched();
    this.openingHoursFormDirective?.resetForm(this.openingHoursForm.getRawValue());
  }

  private normalizeServices(rawServices: string[]): string[] {
    if (!Array.isArray(rawServices)) {
      return [];
    }

    const allowedServiceSet = new Set(this.serviceOptions.map(item => item.value));
    return Array.from(
      new Set(
        rawServices
          .map(item => String(item || '').trim().toLowerCase())
          .filter(item => allowedServiceSet.has(item))
      )
    );
  }

  private clockToMinutes(value: string): number {
    const [hours, minutes] = value.split(':').map(part => Number(part));
    return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
  }

  private closingClockToMinutes(value: string): number {
    if (value === '00:00') {
      return 24 * 60;
    }

    return this.clockToMinutes(value);
  }

  private applyUpdateErrorToSection(error: unknown, section: 'basic' | 'opening') {
    const fallbackMessage = 'Nem sikerült menteni a változtatásokat.';
    const message = this.resolveErrorMessage(error, fallbackMessage);
    const normalizedMessage = message.toLowerCase();
    const isPasswordError = normalizedMessage.includes('jelszo') || normalizedMessage.includes('jelszó');

    if (section === 'basic') {
      if (isPasswordError) {
        this.basicForm.controls.adminPassword.setErrors({
          ...(this.basicForm.controls.adminPassword.errors || {}),
          server: true,
        });
        this.basicForm.controls.adminPassword.markAsTouched();
      }
      this.setBasicStatus('error', message);
      return;
    }

    if (isPasswordError) {
      this.openingHoursForm.controls.adminPassword.setErrors({
        ...(this.openingHoursForm.controls.adminPassword.errors || {}),
        server: true,
      });
      this.openingHoursForm.controls.adminPassword.markAsTouched();
    }
    this.setOpeningStatus('error', message);
  }

  private clearSectionServerErrors(section: 'basic' | 'opening') {
    if (section === 'basic') {
      this.clearServerError(this.basicForm.controls.adminPassword);
      this.basicFormDirective?.resetForm(this.basicForm.getRawValue());
      return;
    }

    this.clearServerError(this.openingHoursForm.controls.adminPassword);
    this.openingHoursFormDirective?.resetForm(this.openingHoursForm.getRawValue());
  }

  private clearServerError(control: AbstractControl) {
    if (!control.errors || !Object.prototype.hasOwnProperty.call(control.errors, 'server')) {
      return;
    }

    const { server, ...rest } = control.errors;
    void server;
    control.setErrors(Object.keys(rest).length > 0 ? rest : null);
    control.updateValueAndValidity({ emitEvent: false });
  }

  private setBasicStatus(type: StatusType, message: string) {
    this.basicStatusType = type;
    this.basicStatusMessage = message;
  }

  private setOpeningStatus(type: StatusType, message: string) {
    this.openingStatusType = type;
    this.openingStatusMessage = message;
  }

  private setCreateStatus(type: StatusType, message: string) {
    this.createStatusType = type;
    this.createStatusMessage = message;
  }

  getAssignedAdminDisplayName(admin: AdminRestaurantAssignedAdmin): string {
    const firstName = String(admin.firstName || '').trim();
    const lastName = String(admin.lastName || '').trim();
    const fullName = [lastName, firstName].filter(Boolean).join(' ').trim();
    return fullName || '-Nincs adat-';
  }

  getAssignedAdminFieldValue(value: string | null | undefined): string {
    const cleaned = typeof value === 'string' ? value.trim() : '';
    return cleaned || '-Nincs adat-';
  }

  private async loadAssignedAdmins() {
    this.isAdminsLoading = true;

    try {
      this.assignedAdmins = await this.adminApiService.listMyRestaurantAssignedAdmins(this.selectedRestaurantId || undefined);
    } catch {
      this.assignedAdmins = [];
    } finally {
      this.isAdminsLoading = false;
    }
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

  private clearLoadedRestaurantState() {
    this.patchFormsFromRestaurant(this.createEmptyRestaurantState());
    this.assignedAdmins = [];
    this.isAdminsLoading = false;
    this.isCreatingRestaurant = false;
    this.createConfirmForm.reset({ adminPassword: '' });
    this.showCreatePassword = false;
    this.setCreateStatus('', '');
    this.showBasicPassword = false;
    this.showOpeningPassword = false;
    this.setBasicStatus('', '');
    this.setOpeningStatus('', '');
  }

  private validateCreateRestaurantInputs(): boolean {
    const controlsToTouch = [
      this.basicForm.controls.name,
      this.basicForm.controls.city,
      this.basicForm.controls.address,
      this.basicForm.controls.defaultCapacityPerSlot,
    ];
    for (const control of controlsToTouch) {
      control.markAsTouched();
      control.updateValueAndValidity({ emitEvent: false });
    }

    this.touchEnabledOpeningRows();
    this.syncOpeningRowsValidation();

    if (controlsToTouch.some(control => control.invalid)) {
      return false;
    }

    const invalidOpeningRow = this.openingDayGroups.some(row => {
      if (!row.controls.enabled.value) {
        return false;
      }

      return row.controls.open.invalid || row.controls.close.invalid;
    });

    return !invalidOpeningRow;
  }

  private createEmptyRestaurantState(): AdminRestaurant {
    return {
      id: '',
      name: '',
      location: {
        city: '',
        address: '',
      },
      services: [],
      openingHoursWeekly: [],
      defaultCapacityPerSlot: 0,
      isActive: true,
    };
  }
}
