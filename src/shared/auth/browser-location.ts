import { Injectable } from '@angular/core';

/** Acceso a `location`, separado para poder probar las redirecciones con recarga. */
@Injectable({ providedIn: 'root' })
export class BrowserLocation {
  path(): string {
    return location.pathname + location.search;
  }

  assign(url: string): void {
    location.href = url;
  }

  reload(): void {
    location.reload();
  }
}
