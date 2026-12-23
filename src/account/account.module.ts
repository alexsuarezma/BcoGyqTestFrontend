import { NgModule } from '@angular/core';
import { AccountRoutingModule } from './account-routing.module';
import { DsBrandMarkComponent } from '@shared/design-system/brand-mark/ds-brand-mark.component';
import { AccountComponent } from './account.component';
import { AccountHeaderComponent } from './layout/account-header.component';

@NgModule({
    imports: [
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
