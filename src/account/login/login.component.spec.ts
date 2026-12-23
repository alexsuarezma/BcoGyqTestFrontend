import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { Subject } from 'rxjs';
import { AuthService } from '@shared/auth/auth.service';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let auth: jasmine.SpyObj<AuthService>;
  let response: Subject<unknown>;
  let component: LoginComponent;

  beforeEach(() => {
    response = new Subject();
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['login', 'redirectAfterLogin']);
    auth.login.and.returnValue(response as never);
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        { provide: AuthService, useValue: auth },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ returnUrl: '/app/cart' }) } } }
      ]
    });
    component = TestBed.createComponent(LoginComponent).componentInstance;
  });

  const fill = () => component.form.setValue({ userNameOrEmail: 'cliente.demo01', password: 'x' });

  it('no envía con campos vacíos', () => {
    component.login();
    expect(auth.login).not.toHaveBeenCalled();
    expect(component.form.controls.password.touched).toBeTrue();
  });

  it('envía una sola vez y vuelve a la ruta que se intentaba abrir', () => {
    fill();
    component.login();
    component.login();
    response.next({});
    expect(auth.login).toHaveBeenCalledTimes(1);
    expect(auth.redirectAfterLogin).toHaveBeenCalledWith('/app/cart');
  });

  it('con 401 muestra el mensaje y conserva el usuario', () => {
    fill();
    component.login();
    response.error(new HttpErrorResponse({ status: 401, error: { detail: 'Usuario o contraseña incorrectos.' } }));
    expect(component.errorMessage()).toBe('Usuario o contraseña incorrectos.');
    expect(component.submitting()).toBeFalse();
    expect(component.form.controls.userNameOrEmail.value).toBe('cliente.demo01');
  });
});
