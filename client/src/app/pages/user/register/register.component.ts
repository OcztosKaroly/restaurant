import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import {
  LegalDocumentDialogComponent,
  LegalDocumentDialogData,
} from '../../../components/legal-document-dialog/legal-document-dialog.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatCheckboxModule,
    MatDialogModule,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent {
  private readonly passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

  registerForm: FormGroup;
  hidePassword = true;
  hideConfirmPassword = true;
  submitted = false;
  isSubmitting = false;
  submitError = '';
  submitSuccess = '';

  constructor(
    private formBuilder: FormBuilder,
    private readonly dialog: MatDialog,
    private readonly router: Router
  ) {
    this.registerForm = this.formBuilder.group(
      {
        firstName: ['', [Validators.required, Validators.minLength(2)]],
        lastName: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        password: [
          '',
          [Validators.required, Validators.minLength(8), Validators.pattern(this.passwordPattern)],
        ],
        confirmPassword: ['', [Validators.required]],
        agreeTerms: [false, [Validators.requiredTrue]],
        phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s\-\(\)]+$/)]],
      },
      { validators: this.passwordMatchValidator }
    );
  }

  passwordMatchValidator(group: FormGroup): { [key: string]: any } | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;

    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  togglePasswordVisibility() {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility() {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  onResetForm() {
    this.registerForm.reset({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeTerms: false,
      phone: '',
    });

    this.submitted = false;
    this.submitError = '';
    this.submitSuccess = '';
    this.hidePassword = true;
    this.hideConfirmPassword = true;
  }

  async onSubmit() {
    this.submitted = true;
    this.submitError = '';
    this.submitSuccess = '';

    const emailControl = this.registerForm.get('email');
    if (emailControl?.hasError('emailTaken')) {
      const errors = { ...(emailControl.errors || {}) };
      delete errors['emailTaken'];
      emailControl.setErrors(Object.keys(errors).length ? errors : null);
    }

    if (!this.registerForm.valid) {
      return;
    }

    this.isSubmitting = true;

    try {
      const formValue = this.registerForm.value;
      const payload = {
        firstName: String(formValue.firstName || '').trim(),
        lastName: String(formValue.lastName || '').trim(),
        email: String(formValue.email || '').trim().toLowerCase(),
        phone: String(formValue.phone || '').trim(),
        password: String(formValue.password || ''),
      };

      const response = await fetch('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const responseBody = await response.json().catch(() => null);
      const apiErrorMessage =
        responseBody && typeof responseBody.error === 'string' ? responseBody.error : null;

      if (!response.ok) {
        if (response.status === 409) {
          const control = this.registerForm.get('email');
          if (control) {
            control.setErrors({ ...(control.errors || {}), emailTaken: true });
            control.markAsTouched();
            control.markAsDirty();
          }
          this.submitError = 'Ez az email cím már foglalt.';
          return;
        }

        this.submitError = apiErrorMessage || 'A regisztráció nem sikerült. Kérlek próbáld újra.';
        return;
      }

      this.submitSuccess = 'Sikeres regisztráció! Most már be tudsz jelentkezni.';
      const registeredEmail = payload.email;
      this.registerForm.reset({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: '',
        agreeTerms: false,
        phone: '',
      });
      this.submitted = false;
      this.hidePassword = true;
      this.hideConfirmPassword = true;

      await this.router.navigate(['/login'], {
        queryParams: { email: registeredEmail },
      });
    } catch (err) {
      this.submitError = 'Hálózati hiba történt, kérlek próbáld újra később.';
    } finally {
      this.isSubmitting = false;
    }
  }

  openRegisterDocument(documentType: 'terms' | 'privacy', event?: Event) {
    event?.preventDefault();
    event?.stopPropagation();

    const documentData: Record<'terms' | 'privacy', LegalDocumentDialogData> = {
      terms: {
        title: 'Felhasználási feltételek',
        sections: [
          {
            heading: 'Szolgáltatás célja',
            paragraphs: [
              'A regisztrációval felhasználói fiók jön létre, amely éttermi böngészésre és foglaláskezelésre használható.'
            ],
          },
          {
            heading: 'Felhasználói kötelezettségek',
            paragraphs: [
              'Valós és pontos adatokat kell megadni a regisztráció során.',
              'A fiók adatait bizalmasan kell kezelni, más személynek átadni nem szabad.',
            ],
          },
          {
            heading: 'Felelősség',
            paragraphs: [
              'A rendszerben megjelenő adatok tájékoztató jellegűek.',
              'A szolgáltató fenntartja a jogot a funkciók módosítására vagy megszüntetésére.',
            ],
          },
        ],
      },
      privacy: {
        title: 'Adatvédelmi szabályzat',
        sections: [
          {
            heading: 'Kezelt adatok köre',
            paragraphs: [
              'Regisztráció során a rendszer név, email cím, telefonszám és jelszó adatokat kezel.'
            ],
          },
          {
            heading: 'Adatkezelés célja',
            paragraphs: [
              'A megadott adatok célja a fiók létrehozása, a bejelentkezés biztosítása és a kapcsolattartás.',
              'Az adatok kizárólag a szolgáltatás működtetéséhez szükséges mértékben kerülnek felhasználásra.',
            ],
          },
          {
            heading: 'Felhasználói jogok',
            paragraphs: [
              'A felhasználó kérheti az adatai helyesbítését vagy törlését.',
              'A kérelmek feldolgozása a szolgáltatás aktuális technikai lehetőségei szerint történik.',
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

  getFirstNameErrorMessage() {
    const control = this.registerForm.get('firstName');
    if (control?.hasError('required')) return 'A keresztnév kötelezö.';
    return control?.hasError('minlength') ? 'Legalább 2 karakter szükséges' : '';
  }

  getLastNameErrorMessage() {
    const control = this.registerForm.get('lastName');
    if (control?.hasError('required')) return 'A vezetéknév kötelezö.';
    return control?.hasError('minlength') ? 'Legalább 2 karakter szükséges' : '';
  }

  getEmailErrorMessage() {
    const control = this.registerForm.get('email');
    if (control?.hasError('required')) return 'Az email kötelezö.';
    if (control?.hasError('emailTaken')) return 'Ez az email cím már foglalt.';
    return control?.hasError('email') ? 'Érvénytelen email' : '';
  }

  getPhoneErrorMessage() {
    const control = this.registerForm.get('phone');
    if (control?.hasError('required')) return 'A telefonszám kötelezö.';
    return control?.hasError('pattern') ? 'Érvénytelen telefonszám' : '';
  }

  getPasswordErrorMessage() {
    const control = this.registerForm.get('password');
    if (control?.hasError('required')) return 'A jelszó kötelezö.';
    if (control?.hasError('minlength')) return 'Legalább 8 karakter szükséges';
    if (control?.hasError('pattern')) {
      return 'A jelszónak tartalmaznia kell kisbetűt, nagybetűt és számot.';
    }
    return '';
  }

  getConfirmPasswordErrorMessage() {
    const control = this.registerForm.get('confirmPassword');
    if (control?.hasError('required')) return 'A jelszó megerösítése kötelezö.';
    if (this.registerForm.hasError('passwordMismatch')) return 'A jelszavak nem egyeznek';
    return '';
  }
}
