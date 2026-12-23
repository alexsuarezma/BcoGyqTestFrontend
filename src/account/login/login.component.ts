import { Component, Injector, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { readProblem } from '@shared/api/problem-details';
import { AppComponentBase } from '@shared/app-component-base';
import { accountModuleAnimation } from '@shared/animations/routerTransition';
import { AuthService } from '@shared/auth/auth.service';

@Component({
  templateUrl: './login.component.html',
  animations: [accountModuleAnimation()]
})
export class LoginComponent extends AppComponentBase {
  userNameOrEmail = '';
  password = '';
  showPassword = false;
  readonly submitting = signal(false);
  readonly errorMessage = signal('');

  constructor(
    injector: Injector,
    private _authService: AuthService,
    private _route: ActivatedRoute
  ) {
    super(injector);
  }

  login(form: NgForm): void {
    // Validar los datos antes de consumir el servicio
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this._authService
      .login({ userNameOrEmail: this.userNameOrEmail, password: this.password })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => this._authService.redirectAfterLogin(this._route.snapshot.queryParamMap.get('returnUrl')),
        error: (error) => {
          const problem = readProblem(error);
          this.errorMessage.set(problem.detail || this.l('UnexpectedError'));
        }
      });
  }

  forgotPassword(): void {
    this.message.info(this.l('ForgotPasswordInfo'), this.l('ForgotPassword'));
  }
}
