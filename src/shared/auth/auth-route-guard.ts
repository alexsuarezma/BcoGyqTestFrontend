import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { PermissionCheckerService } from 'abp-ng2-module';
import { AppSessionService } from '../session/app-session.service';
import { HOME_PATH } from './home-path';

@Injectable({ providedIn: 'root' })
export class AppRouteGuard {
    constructor(
        private _permissionChecker: PermissionCheckerService,
        private _router: Router,
        private _sessionService: AppSessionService,
    ) { }

    canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
        if (!this._sessionService.user) {
            return this._router.createUrlTree(['/account/login'], { queryParams: { returnUrl: state.url } });
        }

        const permission = route.data?.['permission'];
        if (!permission || this._permissionChecker.isGranted(permission)) {
            return true;
        }

        return this._router.parseUrl(this.selectBestRoute());
    }

    canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
        return this.canActivate(route, state);
    }

    selectBestRoute(): string {
        return this._sessionService.user ? HOME_PATH : '/account/login';
    }
}
