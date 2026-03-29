import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { AuthService, AuthUser } from '../../services/auth.service';

@Component({
  selector: 'app-login',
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
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  loginForm: FormGroup;
  hidePassword = true;
  submitted = false;
  isSubmitting = false;
  submitError = '';

  constructor(
    private formBuilder: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      rememberMe: [false],
    });

    const emailFromQuery = this.route.snapshot.queryParamMap.get('email');
    if (typeof emailFromQuery === 'string' && emailFromQuery.trim()) {
      this.loginForm.patchValue({ email: emailFromQuery.trim() });
    }
  }

  togglePasswordVisibility() {
    this.hidePassword = !this.hidePassword;
  }

  async onSubmit() {
    if (this.isSubmitting) {
      return;
    }

    this.submitted = true;
    this.submitError = '';

    if (!this.loginForm.valid) {
      return;
    }

    this.isSubmitting = true;
    this.cdr.markForCheck();

    try {
      const formValue = this.loginForm.value;
      const rememberMe = Boolean(formValue.rememberMe);
      const payload = {
        email: String(formValue.email || '').trim().toLowerCase(),
        password: String(formValue.password || ''),
        rememberMe,
      };

      const response = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const responseBody = await response.json().catch(() => null);
      const apiErrorMessage =
        responseBody && typeof responseBody.error === 'string' ? responseBody.error : null;

      if (!response.ok) {
        this.submitError = response.status === 401
          ? 'Hibás email cím vagy jelszó.'
          : (apiErrorMessage || 'A bejelentkezés nem sikerült.');
        this.cdr.markForCheck();
        return;
      }

      if (!responseBody || typeof responseBody !== 'object' || !('user' in responseBody) || !('token' in responseBody)) {
        this.submitError = 'Érvénytelen válasz érkezett a szervertől.';
        this.cdr.markForCheck();
        return;
      }

      const user = (responseBody as { user?: AuthUser }).user;
      const token = (responseBody as { token?: string }).token;
      if (!user || typeof token !== 'string' || !token.trim()) {
        this.submitError = 'Érvénytelen válasz érkezett a szervertől.';
        this.cdr.markForCheck();
        return;
      }

      this.authService.setSession(user, token, rememberMe);

      if (user.role === 'superadmin') {
        await this.router.navigate(['/superadmin/dashboard']);
        return;
      }

      if (user.role === 'admin') {
        await this.router.navigate(['/admin/dashboard']);
        return;
      }

      await this.router.navigate(['/']);
    } catch {
      this.submitError = 'Hálózati hiba történt, kérlek próbáld újra később.';
      this.cdr.markForCheck();
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }

  getEmailErrorMessage() {
    const control = this.loginForm.get('email');
    if (control?.hasError('required')) return 'Az email kötelezö.';
    return control?.hasError('email') ? 'Érvénytelen email' : '';
  }

  getPasswordErrorMessage() {
    const control = this.loginForm.get('password');
    if (control?.hasError('required')) return 'A jelszó kötelezö.';
    return control?.hasError('minlength') ? 'Legalább 8 karakter szükséges' : '';
  }
}
