import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { apiUrl } from '@shared/api/api-url';
import { AppConsts } from '@shared/AppConsts';
import { LoginInput, LoginResult } from './auth.models';
import { BrowserLocation } from './browser-location';
import { HOME_PATH } from './home-path';

const LOGIN_PATH = '/account/login';

/**
 * Sesión con token JWT. Entrar y salir recargan la aplicación porque ABP lee permisos y configuración al arrancar.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly location = inject(BrowserLocation);

  login(input: LoginInput): Observable<LoginResult> {
    return this.http
      .post<LoginResult>(apiUrl('auth/login'), input)
      .pipe(tap((result) => abp.auth.setToken(result.accessToken)));
  }

  /** Tras ingresar: vuelve a la ruta que se intentaba abrir, sólo si es interna. */
  redirectAfterLogin(returnUrl: string | null): void {
    const isInternal = !!returnUrl && /^\/(?![/\\])/.test(returnUrl) && !returnUrl.startsWith(LOGIN_PATH);
    this.location.assign(this.appUrl(isInternal ? returnUrl : HOME_PATH));
  }

  logout(): void {
    abp.auth.clearToken();
    this.location.assign(this.appUrl(LOGIN_PATH));
  }

  /**
   * La API respondió 401. Devuelve `false` si no hay nada que cerrar (sin token y ya en el login),
   * para no recargar en bucle.
   */
  expireSession(): boolean {
    const current = '/' + this.location.path().substring((AppConsts.appBaseHref || '/').length);
    const onLogin = current.startsWith(LOGIN_PATH);
    if (onLogin && !abp.auth.getToken()) {
      return false;
    }

    abp.auth.clearToken();
    const query = onLogin ? '' : `?returnUrl=${encodeURIComponent(current)}`;
    this.location.assign(this.appUrl(LOGIN_PATH + query));
    return true;
  }

  private appUrl(path: string): string {
    return (AppConsts.appBaseUrl ?? '').replace(/\/$/, '') + path;
  }
}
