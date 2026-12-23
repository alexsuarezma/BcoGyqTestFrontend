import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';
import { DsMoneyPipe } from '../format/ds-format.pipes';

export interface DsOrderLine {
  productId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

/** Productos de una compra (confirmación y detalle). */
@Component({
  selector: 'ds-order-lines',
  standalone: true,
  imports: [DsMoneyPipe],
  templateUrl: './ds-order-lines.component.html',
  styleUrl: './ds-order-lines.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsOrderLinesComponent {
  readonly i18n = inject(DsLocalizer);

  readonly lines = input.required<DsOrderLine[]>();
}
