import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AppRouteGuard } from '@shared/auth/auth-route-guard';
import { AppComponent } from './app.component';
import { CATALOG_ROUTES } from './modules/catalog/catalog.routes';
import { SALES_ROUTES } from './modules/sales/sales.routes';

@NgModule({
    imports: [
        RouterModule.forChild([
            {
                path: '',
                component: AppComponent,
                canActivateChild: [AppRouteGuard],
                children: [
                    { path: '', pathMatch: 'full', redirectTo: 'products' },
                    ...CATALOG_ROUTES,
                    ...SALES_ROUTES,
                    {
                        path: 'users',
                        loadComponent: () => import('./users/users.component').then((m) => m.UsersComponent),
                        data: { permission: 'Pages.Users' }
                    },
                    {
                        path: 'roles',
                        loadComponent: () => import('./roles/roles.component').then((m) => m.RolesComponent),
                        data: { permission: 'Pages.Roles' }
                    },
                    {
                        path: 'update-password',
                        loadComponent: () => import('./users/change-password/change-password.component').then((m) => m.ChangePasswordComponent),
                        data: { permission: 'Pages.Users' }
                    },
                    { path: '**', redirectTo: 'products' }
                ]
            }
        ])
    ],
    exports: [RouterModule]
})
export class AppRoutingModule { }
