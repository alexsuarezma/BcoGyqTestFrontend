import { Injectable, signal } from '@angular/core';

/**
 * Estado compartido del layout del backoffice.
 */
@Injectable({ providedIn: 'root' })
export class LayoutStoreService {
  /** Título que muestra el header; lo publica el menú lateral según el ítem activo. */
  readonly pageTitle = signal('');

  /** Flecha para volver junto al título (pantallas de detalle). */
  readonly backLink = signal<{ route: string; label: string } | null>(null);

  setPageTitle(title: string): void {
    this.pageTitle.set(title);
  }
}
