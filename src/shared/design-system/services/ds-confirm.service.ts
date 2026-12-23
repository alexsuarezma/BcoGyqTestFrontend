import { Injectable, inject } from '@angular/core';
import Swal from 'sweetalert2';
import { DsLocalizer } from '../core/ds-localizer';

export interface DsConfirmOptions {
  /** Textos ya localizados. `title` y `message` se muestran como texto plano. */
  title: string;
  message: string;
  confirmText: string;
  /** Acción destructiva: botón rojo. */
  danger?: boolean;
}

/** La promesa resuelve `true` sólo si el usuario confirma. */
@Injectable({ providedIn: 'root' })
export class DsConfirmService {
  private readonly i18n = inject(DsLocalizer);

  async confirm(options: DsConfirmOptions): Promise<boolean> {
    const result = await Swal.fire({
      titleText: options.title,
      text: options.message,
      showCancelButton: true,
      reverseButtons: true,
      // Un Enter de más no debe ejecutar una acción destructiva.
      focusCancel: !!options.danger,
      buttonsStyling: false,
      confirmButtonText: options.confirmText,
      cancelButtonText: this.i18n.l('Cancel'),
      customClass: {
        confirmButton: options.danger ? 'btn btn-danger ms-3' : 'btn btn-primary ms-3',
        cancelButton: 'btn btn-light'
      }
    });
    return result.isConfirmed;
  }
}
