import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { PermissionCheckerService } from 'abp-ng2-module';
import { AppSessionService } from '../session/app-session.service';
import { AppRouteGuard } from './auth-route-guard';

describe('AppRouteGuard', () => {
  let session: { user: object | null };
  let granted: boolean;

  const check = (permission?: string) => {
    const route = { data: permission ? { permission } : {} } as unknown as ActivatedRouteSnapshot;
    return TestBed.inject(AppRouteGuard).canActivate(route, { url: '/app/admin/products' } as RouterStateSnapshot);
  };
  const url = (result: boolean | UrlTree) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  beforeEach(() => {
    session = { user: {} };
    granted = false;
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideRouter([]),
        AppRouteGuard,
        { provide: AppSessionService, useValue: session },
        { provide: PermissionCheckerService, useValue: { isGranted: () => granted } }
      ]
    });
  });

  it('sin sesión lleva al login y recuerda la ruta', () => {
    session.user = null;
    expect(url(check())).toBe('/account/login?returnUrl=%2Fapp%2Fadmin%2Fproducts');
  });

  it('sin permiso lleva a la página de inicio', () => {
    expect(url(check('Pages.Catalog.Products'))).toBe('/app/products');
  });

  it('deja pasar con permiso o si la ruta no lo pide', () => {
    expect(check()).toBeTrue();
    granted = true;
    expect(check('Pages.Catalog.Products')).toBeTrue();
  });
});
