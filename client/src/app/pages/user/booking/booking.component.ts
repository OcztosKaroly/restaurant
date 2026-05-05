import { ChangeDetectorRef, Component, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { AuthService } from '../../../services/auth.service';
import { UserPreferencesService } from '../../../services/user-preferences.service';
import { BookingTimePickerDialogComponent } from '../../../components/booking-time-picker-dialog/booking-time-picker-dialog.component';
import { BookingTimePickerDialogResult } from '../../../components/booking-time-picker-dialog/booking-time-picker-dialog.types';
import {
  LegalDocumentDialogComponent,
  LegalDocumentDialogData,
} from '../../../components/legal-document-dialog/legal-document-dialog.component';

interface OpeningHours {
  day: number;
  open: string;
  close: string;
}

interface RestaurantOption {
  id: string;
  name: string;
  location: {
    city: string;
    address: string;
  };
  openingHoursWeekly?: OpeningHours[];
}

interface RestaurantsPageResponse {
  items: Array<Record<string, unknown>>;
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  nextOffset: number;
}

interface BookingAvailabilitySlot {
  slotStart: string;
  slotEnd: string;
  timeLabel: string;
  maxGuests: number;
  reservedGuests: number;
  availableGuests: number;
  isOpen: boolean;
  isAvailable: boolean;
}

interface BookingAvailabilityResponse {
  restaurantId: string;
  date: string;
  partySize: number;
  slotMinutes: number;
  slots: BookingAvailabilitySlot[];
}

interface ReservationResponse {
  id: string;
  status: 'active' | 'cancelled' | 'completed' | 'no_show';
}

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatSelectModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  templateUrl: './booking.component.html',
  styleUrl: './booking.component.scss',
})
export class BookingComponent {
  bookingForm: FormGroup;

  submitted = signal(false);
  isSubmitting = signal(false);
  submitError = signal('');
  submitSuccess = signal('');

  restaurants: RestaurantOption[] = [];
  isRestaurantsLoading = signal(true);
  restaurantsError = signal('');

  availableSlots: BookingAvailabilitySlot[] = [];
  genericTimeSlots: BookingAvailabilitySlot[] = [];
  selectedSlotMinutes = 60;
  isAvailabilityLoading = signal(false);
  availabilityError = signal('');
  timeCompatibilityWarning = signal('');
  selectedIntervalSummaryText = signal('');

  dayLabels = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
  maxPartySize = 24;

  guestCounts = Array.from({ length: this.maxPartySize }, (_, index) => index + 1);

  seatingAreas = [
    { value: 'any', label: 'Bármilyen' },
    { value: 'indoor', label: 'Beltéri' },
    { value: 'outdoor', label: 'Kültéri' },
    { value: 'window', label: 'Ablak mellett' },
    { value: 'quiet', label: 'Csendes rész' },
  ];

  specialOccasionOptions = [
    { value: '', label: 'Nincs különleges alkalom' },
    { value: 'születésnap', label: 'Születésnap' },
    { value: 'évforduló', label: 'Évforduló' },
    { value: 'üzleti vacsora', label: 'Üzleti vacsora' },
    { value: 'randi', label: 'Randi' },
    { value: 'családi esemény', label: 'Családi esemény' },
  ];

  private preselectedRestaurantId: string | null = null;
  private availabilityRequestToken = 0;

  constructor(
    private route: ActivatedRoute,
    private formBuilder: FormBuilder,
    private router: Router,
    private cd: ChangeDetectorRef,
    private location: Location,
    private readonly dialog: MatDialog,
    private readonly authService: AuthService,
    private readonly userPreferencesService: UserPreferencesService,
  ) {
    this.bookingForm = this.formBuilder.group({
      restaurantId: ['', [Validators.required]],
      date: [null, [Validators.required]],
      startAt: ['', [Validators.required]],
      endAt: ['', [Validators.required]],
      partySize: [2, [Validators.required, Validators.min(1), Validators.max(this.maxPartySize)]],
      lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9\-\+\s()]{10,}$/)]],
      seatingArea: ['any', [Validators.required]],
      specialOccasion: [''],
      notes: [''],
      agreeTerms: [false, [Validators.requiredTrue]],
    });

    const currentUser = this.authService.currentUser();
    if (currentUser) {
      this.bookingForm.patchValue({
        lastName: currentUser.lastName,
        firstName: currentUser.firstName,
        email: currentUser.email,
        phone: currentUser.phone,
      });
    }

    // Booking preselection comes from query params so route stays clean (/booking).
    this.route.queryParamMap.subscribe((queryParams) => {
      const routeRestaurantId = queryParams.get('restaurant');
      this.preselectedRestaurantId = typeof routeRestaurantId === 'string' ? routeRestaurantId : null;
      if (this.preselectedRestaurantId) {
        this.bookingForm.patchValue({ restaurantId: this.preselectedRestaurantId });
      }
    });

    this.bookingForm.get('restaurantId')?.valueChanges.subscribe(() => {
      this.bookingForm.patchValue({ startAt: '', endAt: '' }, { emitEvent: false });
      this.selectedIntervalSummaryText.set('');
    });

    this.bookingForm.get('date')?.valueChanges.subscribe(() => {
      this.bookingForm.patchValue({ startAt: '', endAt: '' }, { emitEvent: false });
      this.selectedIntervalSummaryText.set('');
    });

    this.bookingForm.get('partySize')?.valueChanges.subscribe(() => {
      this.bookingForm.patchValue({ startAt: '', endAt: '' }, { emitEvent: false });
      this.selectedIntervalSummaryText.set('');
    });
  }

  ngOnInit() {
    this.loadUserPreferences();
    this.loadRestaurantsProgressively();
  }

  private async loadUserPreferences() {
    try {
      const preferences = await this.userPreferencesService.getUserPreferences();
      if (preferences.favoriteRestaurantIds && preferences.favoriteRestaurantIds.length > 0) {
        const favoriteRestaurantId = preferences.favoriteRestaurantIds[0];
        if (!this.preselectedRestaurantId) {
          this.preselectedRestaurantId = favoriteRestaurantId;
          this.bookingForm.patchValue({ restaurantId: favoriteRestaurantId }, { emitEvent: false });
        }
      }
    } catch (err) {
      // If preferences fail to load, continue without auto-select
      console.warn('Failed to load user preferences for booking auto-select:', err);
    }
  }

  async loadRestaurantsProgressively() {
    this.isRestaurantsLoading.set(true);
    this.restaurantsError.set('');
    this.restaurants = [];

    let hasMore = true;
    let nextOffset = 0;
    const pageSize = 12;

    try {
      while (hasMore) {
        const response = await fetch(
          `http://localhost:3000/api/restaurants?offset=${nextOffset}&limit=${pageSize}`
        );
        if (!response.ok) {
          throw new Error(`Restaurant load failed (${response.status})`);
        }

        const payload: unknown = await response.json();
        if (!this.isRestaurantsPageResponse(payload)) {
          throw new Error('Invalid restaurants payload format');
        }

        const page = payload as RestaurantsPageResponse;
        const normalized = page.items
          .map(item => this.normalizeRestaurant(item))
          .filter((item): item is RestaurantOption => item !== null);

        this.restaurants = [...this.restaurants, ...normalized];
        hasMore = page.hasMore;
        nextOffset = page.nextOffset;

        // Yield back to the browser between chunk loads to keep UI responsive.
        await new Promise(resolve => setTimeout(resolve, 0));
        this.cd.detectChanges();
      }

      if (this.preselectedRestaurantId) {
        const hasPreselected = this.restaurants.some(rest => rest.id === this.preselectedRestaurantId);
        if (!hasPreselected) {
          this.restaurantsError.set('A megadott étterem nem található, kérlek válassz a listából.');
          this.bookingForm.patchValue({ restaurantId: '' }, { emitEvent: false });
        }
      }

    } catch (err) {
      console.error('Failed to load restaurants for booking', err);
      this.restaurantsError.set('Nem sikerült betölteni az éttermeket. Kérlek próbáld meg később.');
    } finally {
      this.isRestaurantsLoading.set(false);
      this.cd.detectChanges();
    }
  }

  async loadAvailabilityIfReady() {
    const restaurantId = this.bookingForm.get('restaurantId')?.value;
    const date = this.serializeDateForApi(this.bookingForm.get('date')?.value);
    const partySize = Number(this.bookingForm.get('partySize')?.value);

    this.submitError.set('');
    this.submitSuccess.set('');

    if (typeof restaurantId !== 'string' || !restaurantId || !date) {
      // Availability stays empty until both restaurant and date are selected.
      this.availableSlots = [];
      this.availabilityError.set('');
      this.validateSelectedTimeCompatibility();
      return;
    }

    if (!Number.isInteger(partySize) || partySize < 1) {
      this.availableSlots = [];
      this.availabilityError.set('');
      this.validateSelectedTimeCompatibility();
      return;
    }

    // Token prevents older async responses from overwriting newer selection state.
    const requestToken = ++this.availabilityRequestToken;
    this.isAvailabilityLoading.set(true);
    this.availabilityError.set('');

    try {
      const response = await fetch(
        `http://localhost:3000/api/restaurants/${encodeURIComponent(restaurantId)}/booking-availability?date=${encodeURIComponent(date)}&partySize=${partySize}`
      );

      if (!response.ok) {
        const errorPayload: unknown = await response.json().catch(() => null);
        const message = this.extractApiErrorMessage(errorPayload) || 'Nem sikerült betölteni az időpontokat.';
        throw new Error(message);
      }

      const payload: unknown = await response.json();
      if (!this.isBookingAvailabilityResponse(payload)) {
        throw new Error('Érvénytelen elérhetőségi válasz.');
      }

      if (requestToken !== this.availabilityRequestToken) {
        return;
      }

      const availability = payload as BookingAvailabilityResponse;
      // slotMinutes is backend-authoritative and currently fixed to hourly slots.
      this.selectedSlotMinutes = availability.slotMinutes;
      this.availableSlots = availability.slots;
      this.validateSelectedTimeCompatibility();
    } catch (err) {
      console.error('Failed to load booking availability', err);
      if (requestToken === this.availabilityRequestToken) {
        this.availableSlots = [];
        this.availabilityError.set(
          err instanceof Error ? this.localizeErrorMessage(err.message) : 'Nem sikerült betölteni az időpontokat.'
        );
        this.validateSelectedTimeCompatibility();
      }
    } finally {
      if (requestToken === this.availabilityRequestToken) {
        this.isAvailabilityLoading.set(false);
      }
    }
  }

  async onSubmit() {
    this.submitted.set(true);
    this.submitError.set('');
    this.submitSuccess.set('');

    const selectedRestaurant = this.getSelectedRestaurant();
    if (!selectedRestaurant) {
      this.submitError.set('Válassz éttermet a foglaláshoz.');
      return;
    }

    if (this.bookingForm.invalid) {
      return;
    }

    const formValue = this.bookingForm.value;
    const startAt = new Date(String(formValue.startAt || ''));
    const endAt = new Date(String(formValue.endAt || ''));

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      this.submitError.set('Érvénytelen dátum vagy időpont.');
      return;
    }

    if (endAt <= startAt) {
      this.submitError.set('A befejezés időpontja legyen később a kezdésnél.');
      return;
    }

    const mergedNotes = typeof formValue.notes === 'string' ? formValue.notes.trim() : '';

    const lastName = typeof formValue.lastName === 'string' ? formValue.lastName.trim() : '';
    const firstName = typeof formValue.firstName === 'string' ? formValue.firstName.trim() : '';
    const customerEmail = typeof formValue.email === 'string' ? formValue.email.trim().toLowerCase() : '';
    const customerPhone = typeof formValue.phone === 'string' ? formValue.phone.trim() : '';

    const payload = {
      restaurantId: selectedRestaurant.id,
      userId: this.authService.currentUser()?.id || null,
      customerLastName: lastName,
      customerFirstName: firstName,
      customerEmail,
      customerPhone,
      partySize: Number(formValue.partySize),
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      preferences: {
        seatingArea: formValue.seatingArea,
        specialOccasion: formValue.specialOccasion || '',
        notes: mergedNotes,
      },
    };

    this.isSubmitting.set(true);
    try {
      const response = await fetch('http://localhost:3000/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.authService.getAuthorizationHeader(),
        },
        body: JSON.stringify(payload),
      });

      const jsonPayload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const apiMessage = this.extractApiErrorMessage(jsonPayload);
        throw new Error(apiMessage || 'A foglalás mentése nem sikerült.');
      }

      if (!this.isReservationResponse(jsonPayload)) {
        throw new Error('A foglalás létrejött, de a válasz formátuma hibás.');
      }

      
      this.submitSuccess.set('Foglalás sikeresen létrehozva.');
      this.submitted.set(false);

      // Redirect shortly after success so the user can read confirmation.
      setTimeout(() => {
        this.router.navigate(['/']);
      }, 1200);
    } catch (err) {
      console.error('Booking submit failed', err);
      this.submitError.set(
        err instanceof Error ? this.localizeErrorMessage(err.message) : 'Nem sikerült rögzíteni a foglalást.'
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }

  getSelectedRestaurant(): RestaurantOption | null {
    const selectedId = this.bookingForm.get('restaurantId')?.value;
    if (typeof selectedId !== 'string' || !selectedId) {
      return null;
    }

    return this.restaurants.find(rest => rest.id === selectedId) || null;
  }

  getSelectedRestaurantName(): string {
    return this.getSelectedRestaurant()?.name || 'Étterem választása';
  }

  getSelectedRestaurantOpeningRows(selected: RestaurantOption | null): OpeningHours[] {
    if (!selected?.openingHoursWeekly?.length) {
      return [];
    }

    return [...selected.openingHoursWeekly].sort((a, b) => a.day - b.day);
  }

  getSelectedRestaurantOpeningSummary(): string {
    const rows = this.getSelectedRestaurantOpeningRows(this.getSelectedRestaurant());
    if (!rows.length) {
      return 'Nincs megadott nyitvatartás.';
    }

    return rows.map(hours => `${this.dayLabels[hours.day] || 'Nap'}: ${hours.open}-${hours.close}`).join(' | ');
  }

  getMinDate(): Date {
    const minDate = new Date();
    minDate.setHours(0, 0, 0, 0);
    minDate.setDate(minDate.getDate() + 1);
    return minDate;
  }

  getMaxDate(): Date {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 1);
    maxDate.setHours(23, 59, 59, 999);
    return maxDate;
  }

  isRestaurantSelected(): boolean {
    const selectedRestaurant = this.bookingForm.get('restaurantId')?.value;
    return typeof selectedRestaurant === 'string' && !!selectedRestaurant;
  }

  canOpenTimePickerDialog(): boolean {
    return this.isRestaurantSelected();
  }

  openTimePickerDialog() {
    this.submitError.set('');

    const selectedRestaurant = this.getSelectedRestaurant();
    if (!selectedRestaurant) {
      this.submitError.set('Először válassz éttermet.');
      return;
    }

    const dateValue = this.bookingForm.get('date')?.value;
    const parsedDate = dateValue instanceof Date ? dateValue : (dateValue ? new Date(dateValue) : null);

    const partySize = Number(this.bookingForm.get('partySize')?.value || 2);

    const dialogRef = this.dialog.open(BookingTimePickerDialogComponent, {
      width: 'min(94vw, 980px)',
      maxWidth: '94vw',
      data: {
        restaurantId: selectedRestaurant.id,
        restaurantName: selectedRestaurant.name,
        initialDate: parsedDate,
        initialPartySize: Number.isInteger(partySize) ? partySize : 2,
        maxPartySize: this.maxPartySize,
      },
    });

    dialogRef.afterClosed().subscribe((result: BookingTimePickerDialogResult | undefined) => {
      if (!result) {
        return;
      }

      setTimeout(() => {
        this.bookingForm.patchValue({
          date: result.date,
          partySize: result.partySize,
          startAt: result.startAt,
          endAt: result.endAt,
        }, { emitEvent: false });

        this.refreshSelectedIntervalSummary();
      }, 0);
    });
  }

  private refreshSelectedIntervalSummary() {
    this.selectedIntervalSummaryText.set(this.buildSelectedIntervalSummary());
  }

  private buildSelectedIntervalSummary(): string {
    const startRaw = this.bookingForm.get('startAt')?.value;
    const endRaw = this.bookingForm.get('endAt')?.value;
    const dateRaw = this.bookingForm.get('date')?.value;

    const startIso = String(startRaw || '');
    const endIso = String(endRaw || '');
    const startDate = new Date(startIso);
    const endDate = new Date(endIso);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return '';
    }

    const date = dateRaw instanceof Date ? dateRaw : new Date(String(dateRaw || ''));
    if (Number.isNaN(date.getTime())) {
      return `${this.extractIsoClock(startIso)}-${this.extractIsoClock(endIso)}`;
    }

    return `${this.toInputDate(date)} | ${this.extractIsoClock(startIso)}-${this.extractIsoClock(endIso)}`;
  }

  getEmailErrorMessage() {
    const control = this.bookingForm.get('email');
    if (control?.hasError('required')) return 'Az email cím kötelező.';
    return control?.hasError('email') ? 'Érvénytelen email cím.' : '';
  }

  getFirstNameErrorMessage() {
    const control = this.bookingForm.get('firstName');
    if (control?.hasError('required')) return 'A keresztnév megadása kötelező.';
    if (control?.hasError('minlength')) return 'A keresztnév legalább 2 karakter legyen.';
    return control?.hasError('maxlength') ? 'A keresztnév legfeljebb 60 karakter lehet.' : '';
  }

  getLastNameErrorMessage() {
    const control = this.bookingForm.get('lastName');
    if (control?.hasError('required')) return 'A vezetéknév megadása kötelező.';
    if (control?.hasError('minlength')) return 'A vezetéknév legalább 2 karakter legyen.';
    return control?.hasError('maxlength') ? 'A vezetéknév legfeljebb 60 karakter lehet.' : '';
  }

  getPhoneErrorMessage() {
    const control = this.bookingForm.get('phone');
    if (control?.hasError('required')) return 'A telefonszám kötelező.';
    return control?.hasError('pattern') ? 'Érvénytelen telefonszám.' : '';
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

  isBookingAvailabilityResponse(payload: unknown): payload is BookingAvailabilityResponse {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as Partial<BookingAvailabilityResponse>;
    return (
      typeof candidate.restaurantId === 'string' &&
      typeof candidate.date === 'string' &&
      typeof candidate.partySize === 'number' &&
      typeof candidate.slotMinutes === 'number' &&
      Array.isArray(candidate.slots)
    );
  }

  isReservationResponse(payload: unknown): payload is ReservationResponse {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const candidate = payload as Partial<ReservationResponse>;
    return (
      typeof candidate.id === 'string' &&
      typeof candidate.status === 'string'
    );
  }

  normalizeRestaurant(input: Record<string, unknown>): RestaurantOption | null {
    const id = input['id'];
    const name = input['name'];
    if (typeof id !== 'string' || typeof name !== 'string') {
      return null;
    }

    const locationCandidate =
      input['location'] && typeof input['location'] === 'object'
        ? (input['location'] as { city?: unknown; address?: unknown })
        : { city: '', address: '' };

    const openingHoursWeekly = Array.isArray(input['openingHoursWeekly'])
      ? input['openingHoursWeekly'].filter(
          (item): item is OpeningHours =>
            !!item &&
            typeof item === 'object' &&
            typeof (item as OpeningHours).day === 'number' &&
            typeof (item as OpeningHours).open === 'string' &&
            typeof (item as OpeningHours).close === 'string'
        )
      : [];

    return {
      id,
      name,
      location: {
        city: typeof locationCandidate.city === 'string' ? locationCandidate.city : '',
        address: typeof locationCandidate.address === 'string' ? locationCandidate.address : '',
      },
      openingHoursWeekly,
    };
  }

  extractApiErrorMessage(payload: unknown): string {
    if (!payload || typeof payload !== 'object') {
      return '';
    }

    const errorValue = (payload as Record<string, unknown>)['error'];
    const detailsValue = (payload as Record<string, unknown>)['details'];
    if (typeof errorValue === 'string' && typeof detailsValue === 'string' && detailsValue) {
      return this.localizeErrorMessage(`${errorValue} ${detailsValue}`);
    }

    return typeof errorValue === 'string' ? this.localizeErrorMessage(errorValue) : '';
  }

  cancelBooking() {
    // Preserve user journey: return to previous page when history exists.
    if (window.history.length > 1) {
      this.location.back();
      return;
    }

    this.router.navigate(['/']);
  }

  openBookingDocument(documentType: 'privacy' | 'booking', event?: Event) {
    event?.preventDefault();
    event?.stopPropagation();

    const documentData: Record<'privacy' | 'booking', LegalDocumentDialogData> = {
      privacy: {
        title: 'Adatkezelési tájékoztató',
        sections: [
          {
            heading: 'Kezelt adatok',
            paragraphs: [
              'Foglalás során email cím, telefonszám, létszám, időpont és opcionális megjegyzés kerül rögzítésre.',
              'A preferenciák kizárólag a foglalás teljesítéséhez szükséges információként kerülnek feldolgozásra.',
            ],
          },
          {
            heading: 'Adatkezelés célja és időtartama',
            paragraphs: [
              'Az adatok célja az asztalfoglalás kezelése, visszaigazolása és szükség esetén kapcsolattartás.',
              'A foglalási adatok a működéshez szükséges ideig maradnak a rendszerben.',
            ],
          },
          {
            heading: 'Érintett személyek jogai',
            paragraphs: [
              'Kérhető az adatok helyesbítése, korlátozása vagy törlése az alkalmazható szabályok szerint.',
              'A kérések feldolgozása a szolgáltatás technikai és jogi keretein belül történik.',
            ],
          },
        ],
      },
      booking: {
        title: 'Foglalási feltételek',
        sections: [
          {
            heading: 'Foglalás érvényessége',
            paragraphs: [
              'Foglalást csak elérhető idősávra lehet leadni, az étterem aktuális kapacitásának megfelelően.',
              'A foglalási időpont a visszaigazolás után tekinthető rögzítettnek.',
            ],
          },
          {
            heading: 'Módosítás és lemondás',
            paragraphs: [
              'A foglalás módosítása vagy törlése az étterem és a rendszer szabályai szerint lehetséges.',
              'Nem megjelenés vagy késői lemondás esetén az étterem saját feltételei irányadóak.',
            ],
          },
          {
            heading: 'Egyéb rendelkezések',
            paragraphs: [
              'Az étterem fenntartja a jogot indokolt esetben alternatív időpont felajánlására.',
              'A feltételek változhatnak, a foglalás leadásakor megjelenített verzió az irányadó.',
            ],
          },
        ],
      },
    };

    this.dialog.open(LegalDocumentDialogComponent, {
      width: 'min(92vw, 760px)',
      maxWidth: '92vw',
      data: documentData[documentType],
    });
  }

  private localizeErrorMessage(message: string): string {
    // Backend may return English details; map common cases to user-facing Hungarian text.
    const normalized = (message || '').trim();
    if (!normalized) {
      return '';
    }

    const translations: Array<{ pattern: RegExp; hu: string }> = [
      { pattern: /restaurant not found|not found or inactive/i, hu: 'A kiválasztott étterem nem található.' },
      { pattern: /invalid date|expected yyyy-mm-dd/i, hu: 'Érvénytelen dátum formátum.' },
      { pattern: /partysize must be an integer/i, hu: 'A létszám csak pozitív egész szám lehet.' },
      { pattern: /customerlastname must be between 2 and 60 characters/i, hu: 'A vezetéknév 2-60 karakter hosszú legyen.' },
      { pattern: /customerfirstname must be between 2 and 60 characters/i, hu: 'A keresztnév 2-60 karakter hosszú legyen.' },
      { pattern: /bookings can only be made/i, hu: 'Foglalás csak mától számított 1 hónapon belül lehetséges.' },
      { pattern: /invalid opening hours|slot policy/i, hu: 'Az étterem nyitvatartása vagy foglalási szabálya hibás.' },
      { pattern: /missing or invalid reservation time range/i, hu: 'Hiányzó vagy érvénytelen foglalási időintervallum.' },
      { pattern: /guestemail is required/i, hu: 'Vendég foglalásnál az email cím kötelező.' },
      { pattern: /invalid guestemail format/i, hu: 'Érvénytelen email cím.' },
      { pattern: /invalid seatingarea/i, hu: 'Érvénytelen asztalhely preferencia.' },
      { pattern: /reservation time must be inside restaurant opening hours/i, hu: 'A foglalás ideje essen a nyitvatartási időre.' },
      { pattern: /reservation duration must align with the restaurant slot length/i, hu: 'A foglalás időtartama nem illeszkedik az étterem idősávjaihoz.' },
      { pattern: /insufficient capacity|not enough free capacity/i, hu: 'Nincs elegendő szabad kapacitás a választott időpontra.' },
      { pattern: /failed to fetch booking availability/i, hu: 'Nem sikerült betölteni az elérhető időpontokat.' },
      { pattern: /failed to fetch restaurants/i, hu: 'Nem sikerült betölteni az éttermeket.' },
      { pattern: /failed to create reservation|reservation creation failed/i, hu: 'Nem sikerült létrehozni a foglalást.' },
      { pattern: /invalid restaurants payload format/i, hu: 'Hibás étterem adat érkezett a szervertől.' },
      { pattern: /invalid dishes payload format/i, hu: 'Hibás étel adat érkezett a szervertől.' },
      { pattern: /invalid restaurants payload/i, hu: 'Hibás étterem adat érkezett a szervertől.' },
      { pattern: /invalid availability/i, hu: 'Hibás foglalási idősáv adat érkezett a szervertől.' },
    ];

    const found = translations.find(item => item.pattern.test(normalized));
    return found ? found.hu : normalized;
  }

  private toInputDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private extractIsoClock(isoLike: string): string {
    const match = isoLike.match(/T(\d{2}:\d{2})/);
    if (match?.[1]) {
      return match[1];
    }

    const parsed = new Date(isoLike);
    if (Number.isNaN(parsed.getTime())) {
      return '';
    }

    const hours = String(parsed.getUTCHours()).padStart(2, '0');
    const minutes = String(parsed.getUTCMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private serializeDateForApi(value: unknown): string {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return this.toInputDate(value);
    }

    if (typeof value === 'string' && value.trim()) {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) {
        return this.toInputDate(parsed);
      }
    }

    return '';
  }

  getSelectableTimeOptions(): BookingAvailabilitySlot[] {
    // Keep the time selector usable even when restaurant-specific availability is still empty/loading.
    if (this.hasRestaurantSpecificAvailability() && this.availableSlots.length > 0) {
      return this.availableSlots;
    }

    return this.genericTimeSlots;
  }

  hasRestaurantSpecificAvailability(): boolean {
    const selectedRestaurant = this.bookingForm.get('restaurantId')?.value;
    const selectedDate = this.serializeDateForApi(this.bookingForm.get('date')?.value);
    return (
      typeof selectedRestaurant === 'string' &&
      !!selectedRestaurant &&
      !!selectedDate
    );
  }

  validateSelectedTimeCompatibility() {
    const selectedTime = this.bookingForm.get('time')?.value;
    if (!selectedTime || typeof selectedTime !== 'string') {
      this.timeCompatibilityWarning.set('');
      return;
    }

    if (!this.hasRestaurantSpecificAvailability()) {
      this.timeCompatibilityWarning.set('');
      return;
    }

    if (this.availableSlots.length === 0) {
      // Restaurant/date selected but backend has no valid slots for that day/constraints.
      this.timeCompatibilityWarning.set('A kiválasztott étteremhez ezen a napon jelenleg nincs foglalható időpont.');
      return;
    }

    const isAvailable = this.availableSlots.some(
      slot => slot.timeLabel === selectedTime && slot.isAvailable
    );
    this.timeCompatibilityWarning.set(
      isAvailable
        ? ''
        : 'A kiválasztott időpont ennél az étteremnél nem elérhető. Válassz másik időt.'
    );
  }

  private buildGenericTimeSlots(): BookingAvailabilitySlot[] {
    // Generic whole-hour options shown before concrete restaurant availability is loaded.
    const slots: BookingAvailabilitySlot[] = [];
    for (let hour = 8; hour <= 22; hour += 1) {
      const from = `${String(hour).padStart(2, '0')}:00`;
      const to = `${String(hour + 1).padStart(2, '0')}:00`;
      slots.push({
        slotStart: `${from}-generic`,
        slotEnd: `${to}-generic`,
        timeLabel: from,
        maxGuests: 0,
        reservedGuests: 0,
        availableGuests: 0,
        isOpen: true,
        isAvailable: true,
      });
    }

    return slots;
  }
}
