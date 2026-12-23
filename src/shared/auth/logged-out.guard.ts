import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AppSessionService } from '../session/app-session.service';
import { HOME_PATH } from './home-path';

/** Rutas sólo para quien no ha ingresado: con sesión activa llevan al inicio. */
export const loggedOutGuard: CanActivateFn = () =>
  inject(AppSessionService).user ? inject(Router).parseUrl(HOME_PATH) : true;
