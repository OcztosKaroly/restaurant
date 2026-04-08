import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import {
  AccountDeleteWarningDialogComponent,
  AccountDeleteWarningDialogData,
} from '../../../components/account-delete-warning-dialog/account-delete-warning-dialog.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatDialogModule,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  private readonly passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

  profileForm: FormGroup;
  submitted = false;
  isSubmitting = false;
  hideCurrentPassword = true;
  hideNewPassword = true;
  hideConfirmNewPassword = true;
  submitError = '';
  submitSuccess = '';

  private readonly initialFormState: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly dialog: MatDialog,
    private readonly cdr: ChangeDetectorRef
  ) {
    const currentUser = this.authService.currentUser();

    this.initialFormState = {
      firstName: currentUser?.firstName || '',
      lastName: currentUser?.lastName || '',
      email: currentUser?.email || '',
      phone: currentUser?.phone || '',
    };

    this.profileForm = this.formBuilder.group({
      firstName: [this.initialFormState.firstName, [Validators.required, Validators.minLength(2)]],
      lastName: [this.initialFormState.lastName, [Validators.required, Validators.minLength(2)]],
      email: [{ value: this.initialFormState.email, disabled: true }],
      phone: [this.initialFormState.phone, [Validators.required, Validators.pattern(/^\+?[\d\s\-()]{7,25}$/)]],
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.pattern(this.passwordPattern)]],
      confirmNewPassword: [''],
    });
  }

  onResetForm() {
    this.profileForm.reset({
      firstName: this.initialFormState.firstName,
      lastName: this.initialFormState.lastName,
      email: this.initialFormState.email,
      phone: this.initialFormState.phone,
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    });
    this.submitted = false;
    this.submitError = '';
    this.submitSuccess = '';
  }

  toggleCurrentPasswordVisibility() {
    this.hideCurrentPassword = !this.hideCurrentPassword;
  }

  toggleNewPasswordVisibility() {
    this.hideNewPassword = !this.hideNewPassword;
  }

  toggleConfirmNewPasswordVisibility() {
    this.hideConfirmNewPassword = !this.hideConfirmNewPassword;
  }

  canDeleteAccount(): boolean {
    return this.authService.currentUser()?.role === 'user';
  }

  private clearNewPasswordConsistencyErrors() {
    const control = this.profileForm.get('newPassword');
    if (!control?.errors) {
      return;
    }

    const errors = { ...control.errors };
    delete errors['passwordMismatch'];
    delete errors['sameAsCurrent'];
    control.setErrors(Object.keys(errors).length ? errors : null);
  }

  private setNewPasswordConsistencyError(errorKey: 'passwordMismatch' | 'sameAsCurrent') {
    const control = this.profileForm.get('newPassword');
    if (!control) {
      return;
    }

    control.setErrors({ ...(control.errors || {}), [errorKey]: true });
    control.markAsTouched();
    control.markAsDirty();
  }

  private async fetchWithAuthRetry(
    url: string,
    init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> }
  ): Promise<Response> {
    const createRequest = () => fetch(url, {
      ...init,
      headers: {
        ...(init.headers || {}),
        ...this.authService.getAuthorizationHeader(),
      },
    });

    const initialResponse = await createRequest();
    if (initialResponse.status !== 401) {
      return initialResponse;
    }

    const refreshed = await this.authService.refreshSession();
    if (!refreshed) {
      return initialResponse;
    }

    return createRequest();
  }

  async onSubmit() {
    if (this.isSubmitting) {
      return;
    }

    this.submitted = true;
    this.submitError = '';
    this.submitSuccess = '';
    this.clearNewPasswordConsistencyErrors();

    if (!this.profileForm.valid) {
      return;
    }

    const newPassword = String(this.profileForm.value.newPassword || '');
    const confirmNewPassword = String(this.profileForm.value.confirmNewPassword || '');
    const currentPassword = String(this.profileForm.value.currentPassword || '');

    if (newPassword && newPassword !== confirmNewPassword) {
      this.setNewPasswordConsistencyError('passwordMismatch');
      this.cdr.markForCheck();
      return;
    }

    if (newPassword && newPassword === currentPassword) {
      this.setNewPasswordConsistencyError('sameAsCurrent');
      this.cdr.markForCheck();
      return;
    }

    const currentUser = this.authService.currentUser();
    if (!currentUser) {
      this.submitError = 'A munkamenet lejárt. Kérlek jelentkezz be újra.';
      return;
    }

    this.isSubmitting = true;
    this.cdr.markForCheck();

    try {
      const payload = {
        firstName: String(this.profileForm.value.firstName || '').trim(),
        lastName: String(this.profileForm.value.lastName || '').trim(),
        phone: String(this.profileForm.value.phone || '').trim(),
        currentPassword,
        ...(newPassword ? { newPassword } : {}),
      };

      const response = await this.fetchWithAuthRetry('http://localhost:3000/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const responseBody = await response.json().catch(() => null);
      const apiErrorMessage = responseBody && typeof responseBody.error === 'string'
        ? responseBody.error
        : null;

      if (!response.ok) {
        if (response.status === 400 && apiErrorMessage === 'Az új jelszó nem lehet azonos a jelenlegi jelszóval.') {
          this.setNewPasswordConsistencyError('sameAsCurrent');
        }
        this.submitError = response.status === 401
          ? (apiErrorMessage || 'A munkamenet lejárt vagy a jelenlegi jelszó hibás.')
          : (apiErrorMessage || 'A profil mentése nem sikerült.');
        this.cdr.markForCheck();
        return;
      }

      if (!responseBody || typeof responseBody !== 'object' || !('user' in responseBody)) {
        this.submitError = 'Érvénytelen válasz érkezett a szervertől.';
        this.cdr.markForCheck();
        return;
      }

      const updatedUser = (responseBody as { user: { id: string; firstName: string; lastName: string; email: string; phone: string; role: 'user' | 'admin' | 'superadmin' } }).user;
      this.authService.setUser(updatedUser);
      this.initialFormState.firstName = updatedUser.firstName;
      this.initialFormState.lastName = updatedUser.lastName;
      this.initialFormState.email = updatedUser.email;
      this.initialFormState.phone = updatedUser.phone;
      this.submitSuccess = newPassword
        ? 'A profil és a jelszó sikeresen frissült.'
        : 'A profil adatai sikeresen frissültek.';
      this.profileForm.patchValue({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
      this.submitted = false;
      this.cdr.markForCheck();
    } catch {
      this.submitError = 'Hálózati hiba történt, kérlek próbáld újra később.';
      this.cdr.markForCheck();
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }

  async onDeleteAccount() {
    if (this.isSubmitting || !this.canDeleteAccount()) {
      return;
    }

    this.submitted = true;
    this.submitError = '';
    this.submitSuccess = '';

    const currentUser = this.authService.currentUser();
    if (!currentUser) {
      this.submitError = 'A munkamenet lejárt. Kérlek jelentkezz be újra.';
      return;
    }

    const password = String(this.profileForm.get('currentPassword')?.value || '');
    if (!password) {
      this.submitError = 'A fiók törléséhez add meg a jelenlegi jelszavad.';
      this.profileForm.get('currentPassword')?.markAsTouched();
      this.cdr.markForCheck();
      return;
    }

    const dialogData: AccountDeleteWarningDialogData = {
      title: 'Fiók végleges törlése',
      message: 'Ez egy visszafordíthatatlan művelet. Kérlek csak akkor folytasd, ha biztos vagy benne.',
      consequences: [
        'A felhasználói fiókod véglegesen törlődik.',
        'Az aktív foglalásaid automatikusan lemondásra kerülnek.',
        'A törölt fiók nem állítható vissza.',
      ],
    };

    const confirmed = await firstValueFrom(
      this.dialog
        .open(AccountDeleteWarningDialogComponent, {
          width: 'min(92vw, 680px)',
          maxWidth: '92vw',
          data: dialogData,
          restoreFocus: false,
        })
        .afterClosed()
    );

    (document.activeElement as HTMLElement | null)?.blur();

    if (!confirmed) {
      return;
    }

    this.isSubmitting = true;
    this.cdr.markForCheck();
    try {
      const response = await this.fetchWithAuthRetry('http://localhost:3000/api/auth/profile', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ currentPassword: password }),
      });

      const responseBody = await response.json().catch(() => null);
      const apiErrorMessage = responseBody && typeof responseBody.error === 'string'
        ? responseBody.error
        : null;

      if (!response.ok) {
        this.submitError = response.status === 401
          ? (apiErrorMessage || 'A munkamenet lejárt vagy a jelenlegi jelszó hibás.')
          : (apiErrorMessage || 'A fiók törlése nem sikerült.');
        this.cdr.markForCheck();
        return;
      }

      await this.authService.logout();
      await this.router.navigate(['/']);
    } catch {
      this.submitError = 'Hálózati hiba történt, kérlek próbáld újra később.';
      this.cdr.markForCheck();
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }

  getFirstNameErrorMessage() {
    const control = this.profileForm.get('firstName');
    if (control?.hasError('required')) return 'A keresztnév kötelező.';
    return control?.hasError('minlength') ? 'Legalább 2 karakter szükséges.' : '';
  }

  getLastNameErrorMessage() {
    const control = this.profileForm.get('lastName');
    if (control?.hasError('required')) return 'A vezetéknév kötelező.';
    return control?.hasError('minlength') ? 'Legalább 2 karakter szükséges.' : '';
  }

  getEmailErrorMessage() {
    return '';
  }

  getPhoneErrorMessage() {
    const control = this.profileForm.get('phone');
    if (control?.hasError('required')) return 'A telefonszám kötelező.';
    return control?.hasError('pattern') ? 'Érvénytelen telefonszám.' : '';
  }

  getCurrentPasswordErrorMessage() {
    const control = this.profileForm.get('currentPassword');
    if (control?.hasError('required')) return 'A jelenlegi jelszó megadása kötelező.';
    return '';
  }

  getNewPasswordErrorMessage() {
    const control = this.profileForm.get('newPassword');
    if (control?.hasError('passwordMismatch')) {
      return 'Az új jelszó és a megerősítése nem egyezik.';
    }
    if (control?.hasError('sameAsCurrent')) {
      return 'Az új jelszó nem lehet azonos a jelenlegi jelszóval.';
    }
    if (control?.hasError('pattern')) {
      return 'Az új jelszónak tartalmaznia kell kisbetűt, nagybetűt és számot.';
    }
    return '';
  }
}
