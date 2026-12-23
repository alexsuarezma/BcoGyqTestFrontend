import { Injectable, inject } from '@angular/core';
import Swal from 'sweetalert2';
import { DsLocalizer } from '../core/ds-localizer';

export interface DsErrorOptions {
  /** Texto ya localizado. */
  title?: string;
  /** Enlace del aviso, p. ej. "Ver carrito". */
  action?: { label: string; run: () => void };
}

/** Avisos flotantes. Los textos se muestran como texto plano. */
@Injectable({ providedIn: 'root' })
export class DsNotifyService {
  private readonly i18n = inject(DsLocalizer);

  success(message: string): void {
    void Swal.fire({ toast: true, position: 'top-end', titleText: message, showConfirmButton: false, timer: 3000 });
  }

  async error(message: string, options: DsErrorOptions = {}): Promise<void> {
    const result = await Swal.fire({
      toast: true,
      position: 'top-end',
      titleText: options.title,
      text: message,
      showCloseButton: true,
      closeButtonAriaLabel: this.i18n.l('Close'),
      showConfirmButton: !!options.action,
      confirmButtonText: options.action?.label,
      buttonsStyling: false,
      customClass: { popup: 'ds-toast-error', confirmButton: 'btn btn-link text-primary p-0 m-0 fw-semibold' },
      timer: options.action ? undefined : 8000
    });
    if (result.isConfirmed) {
      options.action?.run();
    }
  }
}
