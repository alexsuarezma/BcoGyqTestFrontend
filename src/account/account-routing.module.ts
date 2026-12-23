import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { loggedOutGuard } from '@shared/auth/logged-out.guard';
import { LoginComponent } from './login/login.component';
import { AccountComponent } from './account.component';

@NgModule({
    imports: [
        RouterModule.forChild([
            {
                path: '',
                component: AccountComponent,
                children: [
                    { path: 'login', component: LoginComponent, canActivate: [loggedOutGuard] }
                ]
            }
        ])
    ],
    exports: [
        RouterModule
    ]
})
export class AccountRoutingModule { }
