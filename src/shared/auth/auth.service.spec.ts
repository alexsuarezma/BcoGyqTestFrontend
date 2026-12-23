import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppConsts } from '@shared/AppConsts';
import { AuthService } from './auth.service';
import { BrowserLocation } from './browser-location';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let location: jasmine.SpyObj<BrowserLocation>;

  beforeEach(() => {
    AppConsts.remoteServiceBaseUrl = 'https://api.test';
    AppConsts.appBaseUrl = 'https://app.test';
    AppConsts.appBaseHref = '/';
    location = jasmine.createSpyObj<BrowserLocation>('BrowserLocation', ['path', 'assign']);
    spyOn(abp.auth, 'setToken');
    spyOn(abp.auth, 'clearToken');

    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BrowserLocation, useValue: location }
      ]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  it('inicia sesión y guarda el token', () => {
    service.login({ userNameOrEmail: 'cliente.demo01', password: 'x' }).subscribe();

    const request = http.expectOne('https://api.test/api/auth/login');
    expect(request.request.method).toBe('POST');
    request.flush({ accessToken: 'abc', expiresInSeconds: 10, user: {} });

    expect(abp.auth.setToken).toHaveBeenCalledWith('abc');
  });

  it('vuelve a la ruta pedida sólo si es interna', () => {
    service.redirectAfterLogin('/app/users');
    expect(location.assign.calls.mostRecent().args).toEqual(['https://app.test/app/users']);

    ['//malicioso.test', '/\\malicioso.test', 'https://malicioso.test', '/account/login', null].forEach((url) => {
      service.redirectAfterLogin(url);
      expect(location.assign.calls.mostRecent().args).withContext(String(url)).toEqual(['https://app.test/app/products']);
    });
  });

  it('al salir borra el token y va al login', () => {
    service.logout();
    expect(abp.auth.clearToken).toHaveBeenCalled();
    expect(location.assign).toHaveBeenCalledWith('https://app.test/account/login');
  });

  it('al expirar la sesión recuerda la ruta actual', () => {
    location.path.and.returnValue('/app/orders/3');
    expect(service.expireSession()).toBeTrue();
    expect(abp.auth.clearToken).toHaveBeenCalled();
    expect(location.assign).toHaveBeenCalledWith('https://app.test/account/login?returnUrl=%2Fapp%2Forders%2F3');
  });

  it('no recarga en bucle si ya está en el login sin token', () => {
    location.path.and.returnValue('/account/login');
    spyOn(abp.auth, 'getToken').and.returnValue(undefined as unknown as string);
    expect(service.expireSession()).toBeFalse();
    expect(location.assign).not.toHaveBeenCalled();
  });
});
