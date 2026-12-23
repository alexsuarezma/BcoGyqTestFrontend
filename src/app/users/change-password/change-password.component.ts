import { ChangeDetectorRef, Component, Injector, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { AppComponentBase } from '@shared/app-component-base';
import { LocalizePipe } from '@shared/pipes/localize.pipe';
import { AbpValidationSummaryComponent } from '@shared/components/validation/abp-validation.summary.component';
import { EqualValidator } from '@shared/directives/equal-validator.directive';
import { PasswordRequirementsComponent } from '@shared/components/password-requirements/password-requirements.component';
import {
  ChangePasswordDto,
  UserServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AbpValidationError } from '@shared/components/validation/abp-validation.api';
import { PASSWORD_MAX_LENGTH, PASSWORD_PATTERN } from '@shared/helpers/user-validation';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    LocalizePipe,
    AbpValidationSummaryComponent,
    EqualValidator,
    PasswordRequirementsComponent
  ],
  templateUrl: './change-password.component.html',
  animations: [appModuleAnimation()]
})
export class ChangePasswordComponent extends AppComponentBase {
  private readonly cd = inject(ChangeDetectorRef);
  saving = false;
  changePasswordDto = new ChangePasswordDto();
  readonly passwordMaxLength = PASSWORD_MAX_LENGTH;
  readonly passwordPattern = PASSWORD_PATTERN;

  newPasswordValidationErrors: Partial<AbpValidationError>[] = [
    {
      name: 'pattern',
      localizationKey:
        'PasswordRulesMessage',
    },
  ];
  confirmNewPasswordValidationErrors: Partial<AbpValidationError>[] = [
    {
      name: 'validateEqual',
      localizationKey: 'PasswordsDoNotMatch',
    },
  ];

  constructor(
    injector: Injector,
    private userServiceProxy: UserServiceProxy,
    private router: Router
  ) {
    super(injector);
  }

  changePassword() {
    this.saving = true;

    this.userServiceProxy
      .changePassword(this.changePasswordDto)
      .pipe(
        finalize(() => {
          this.saving = false;
          // Sin zone.js, la respuesta no repinta sola el botón.
          this.cd.markForCheck();
        })
      )
      .subscribe((success) => {
        if (success) {
          this.notify.success(this.l('PasswordUpdated'));
          this.router.navigate(['/']);
        }
      });
  }
}
