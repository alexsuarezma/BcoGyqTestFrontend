import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AppSessionService } from '../session/app-session.service';
import { loggedOutGuard } from './logged-out.guard';

describe('loggedOutGuard', () => {
  const session: { user: object | null } = { user: null };
  const check = () =>
    TestBed.runInInjectionContext(() => loggedOutGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  beforeEach(() => {
    session.user = null;
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideRouter([]),
        { provide: AppSessionService, useValue: session }
      ]
    });
  });

  it('sin sesión deja ver el login', () => {
    expect(check()).toBeTrue();
  });

  it('con sesión lleva a Productos', () => {
    session.user = {};
    expect(TestBed.inject(Router).serializeUrl(check() as UrlTree)).toBe('/app/products');
  });
});
