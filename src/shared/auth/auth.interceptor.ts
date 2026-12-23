import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable, Injector, inject } from '@angular/core';
import { AbpHttpInterceptor } from 'abp-ng2-module';
import { EMPTY, Observable, catchError, throwError } from 'rxjs';
import { AppConsts } from '@shared/AppConsts';
import { AuthService } from './auth.service';

/**
 * - Rutas de ABP (`/api/services/…`, `/AbpUserConfiguration`): las atiende `AbpHttpInterceptor`, que desenvuelve
 *   la respuesta que esperan los proxies NSwag.
 * - Rutas del contrato: sólo se añade el Bearer; los errores llegan tal cual a la pantalla.
 * - Un 401 (salvo el del login) cierra la sesión.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly abpInterceptor = inject(AbpHttpInterceptor);
  // AuthService usa HttpClient: se resuelve al necesitarlo para evitar la dependencia circular.
  private readonly injector = inject(Injector);

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const base = AppConsts.remoteServiceBaseUrl;
    if (!base || !request.url.startsWith(base + '/')) {
      return next.handle(request);
    }

    const path = request.url.substring(base.length);
    if (path === '/api/auth/login') {
      return next.handle(request);
    }

    const guarded: HttpHandler = {
      handle: (outgoing) =>
        next.handle(outgoing).pipe(
          catchError((error: HttpErrorResponse) =>
            error.status === 401 && this.injector.get(AuthService).expireSession() ? EMPTY : throwError(() => error)
          )
        )
    };

    if (path.startsWith('/api/services/') || path.startsWith('/AbpUserConfiguration')) {
      return this.abpInterceptor.intercept(request, guarded);
    }

    const token = abp.auth.getToken();
    return guarded.handle(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request);
  }
}
