import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { readProblem } from '@shared/api/problem-details';
import { AuthService } from '@shared/auth/auth.service';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsFormFieldComponent } from '@shared/design-system/form-field/ds-form-field.component';
import { DsInputComponent } from '@shared/design-system/input/ds-input.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, DsFormFieldComponent, DsInputComponent],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  readonly i18n = inject(DsLocalizer);

  readonly form = inject(NonNullableFormBuilder).group({
    userNameOrEmail: ['', Validators.required],
    password: ['', Validators.required]
  });
  readonly submitting = signal(false);
  readonly errorMessage = signal('');

  login(): void {
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      // Sigue "enviando": la aplicación se recarga.
      next: () => this.auth.redirectAfterLogin(this.route.snapshot.queryParamMap.get('returnUrl')),
      error: (error) => {
        this.submitting.set(false);
        this.errorMessage.set(readProblem(error).detail || this.i18n.l('UnexpectedError'));
      }
    });
  }
}
