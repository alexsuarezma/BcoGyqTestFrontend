import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';

@Component({
  selector: 'ds-modal-header',
  standalone: true,
  templateUrl: './ds-modal-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsModalHeaderComponent {
  readonly i18n = inject(DsLocalizer);

  /** Texto ya localizado. */
  readonly title = input.required<string>();
  /** `id` del título, para el `aria-labelledby` del modal. */
  readonly titleId = input<string | null>(null);
  readonly closed = output<void>();
}
