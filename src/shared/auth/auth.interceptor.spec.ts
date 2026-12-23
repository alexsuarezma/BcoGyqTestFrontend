import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AbpHttpInterceptor } from 'abp-ng2-module';
import { AppConsts } from '@shared/AppConsts';
import { AuthInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('AuthInterceptor', () => {
  const api = 'https://api.test';
  let client: HttpClient;
  let http: HttpTestingController;
  let auth: jasmine.SpyObj<AuthService>;
  let abpInterceptor: jasmine.Spy;

  beforeEach(() => {
    AppConsts.remoteServiceBaseUrl = api;
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['expireSession']);
    auth.expireSession.and.returnValue(true);
    spyOn(abp.auth, 'getToken').and.returnValue('abc');

    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        AbpHttpInterceptor,
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
        { provide: AuthService, useValue: auth }
      ]
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    abpInterceptor = spyOn(TestBed.inject(AbpHttpInterceptor), 'intercept').and.callFake((request, next) => next.handle(request));
  });

  afterEach(() => http.verify());

  it('añade el Bearer a las rutas del contrato sin pasar por ABP', () => {
    client.get(`${api}/api/products`).subscribe();
    const request = http.expectOne(`${api}/api/products`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer abc');
    expect(abpInterceptor).not.toHaveBeenCalled();
    request.flush({});
  });

  it('no envía el token a otros destinos ni al login', () => {
    client.get('https://otro.test/api/products').subscribe();
    client.post(`${api}/api/auth/login`, {}).subscribe();

    [http.expectOne('https://otro.test/api/products'), http.expectOne(`${api}/api/auth/login`)].forEach((request) => {
      expect(request.request.headers.has('Authorization')).toBeFalse();
      request.flush({});
    });
  });

  it('delega en ABP las rutas de sus servicios y de su configuración', () => {
    client.get(`${api}/api/services/app/User/GetAll`).subscribe();
    client.get(`${api}/AbpUserConfiguration/GetAll`).subscribe();

    expect(abpInterceptor).toHaveBeenCalledTimes(2);
    http.expectOne(`${api}/api/services/app/User/GetAll`).flush({});
    http.expectOne(`${api}/AbpUserConfiguration/GetAll`).flush({});
  });

  ['/api/cart', '/api/services/app/User/GetAll'].forEach((path) => {
    it(`ante un 401 en ${path} cierra la sesión sin propagar el error`, () => {
      const error = jasmine.createSpy('error');
      client.get(api + path).subscribe({ error });
      http.expectOne(api + path).flush(null, { status: 401, statusText: 'Unauthorized' });

      expect(auth.expireSession).toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
    });
  });

  it('un 401 del login llega a la pantalla', () => {
    const error = jasmine.createSpy('error');
    client.post(`${api}/api/auth/login`, {}).subscribe({ error });
    http.expectOne(`${api}/api/auth/login`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(error).toHaveBeenCalled();
    expect(auth.expireSession).not.toHaveBeenCalled();
  });

  it('los demás errores llegan a la pantalla', () => {
    const error = jasmine.createSpy('error');
    client.get(`${api}/api/cart`).subscribe({ error });
    http.expectOne(`${api}/api/cart`).flush(null, { status: 409, statusText: 'Conflict' });

    expect(error).toHaveBeenCalled();
    expect(auth.expireSession).not.toHaveBeenCalled();
  });
});
