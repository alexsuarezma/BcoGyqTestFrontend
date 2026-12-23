import { ChangeDetectorRef, Component, OnInit, Injector } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppComponentBase } from '@shared/app-component-base';
import { LocalizePipe } from '@shared/pipes/localize.pipe';
import { AbpModalHeaderComponent } from '@shared/components/modal/abp-modal-header.component';
import { AbpModalFooterComponent } from '@shared/components/modal/abp-modal-footer.component';
import { AbpValidationSummaryComponent } from '@shared/components/validation/abp-validation.summary.component';
import {
  UserServiceProxy,
  ResetPasswordDto
} from '@shared/service-proxies/service-proxies';
import { BsModalRef } from 'ngx-bootstrap/modal';

import { generatePassword } from '@shared/helpers/user-validation';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    FormsModule,
    LocalizePipe,
    AbpModalHeaderComponent,
    AbpModalFooterComponent,
    AbpValidationSummaryComponent
  ],
  templateUrl: './reset-password.component.html'
})
export class ResetPasswordDialogComponent extends AppComponentBase
  implements OnInit {
  public isLoading = false;
  public resetPasswordDto: ResetPasswordDto;
  id: number;

  constructor(
    injector: Injector,
    private _userService: UserServiceProxy,
    public bsModalRef: BsModalRef,
    private cd: ChangeDetectorRef
  ) {
    super(injector);
  }

  ngOnInit() {
    this.isLoading = true;
    this.resetPasswordDto = new ResetPasswordDto();
    this.resetPasswordDto.userId = this.id;
    // Contraseña aleatoria que cumple las reglas de la prueba
    this.resetPasswordDto.newPassword = generatePassword();
    this.isLoading = false;
  }

  public resetPassword(): void {
    this.isLoading = true;
    this._userService.resetPassword(this.resetPasswordDto).subscribe(
      () => {
        this.notify.success(this.l('PasswordUpdated'));
        this.bsModalRef.hide();
      },
      () => {
        this.isLoading = false;
        this.cd.markForCheck();
      }
    );
  }
}
