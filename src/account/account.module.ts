import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { AccountRoutingModule } from './account-routing.module';
import { SharedModule } from '@shared/shared.module';
import { DsBrandMarkComponent } from '@shared/design-system/brand-mark/ds-brand-mark.component';
import { AccountComponent } from './account.component';
import { AccountHeaderComponent } from './layout/account-header.component';

@NgModule({
    imports: [
        CommonModule,
        SharedModule,
        DsBrandMarkComponent,
        AccountRoutingModule
    ],
    declarations: [
        AccountComponent,
        AccountHeaderComponent,
    ]
})
export class AccountModule {

}
