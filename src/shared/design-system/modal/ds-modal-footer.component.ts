import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';

/** Cancelar y guardar. "Guardar" es `submit`: el modal envuelve el contenido en un `<form>`. */
@Component({
  selector: 'ds-modal-footer',
  standalone: true,
  templateUrl: './ds-modal-footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsModalFooterComponent {
  readonly i18n = inject(DsLocalizer);

  /** Clave de localización del botón de guardar. */
  readonly saveKey = input('Save');
  readonly saving = input(false);
  readonly cancelled = output<void>();
}
