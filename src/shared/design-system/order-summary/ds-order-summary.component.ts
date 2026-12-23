import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';
import { DsMoneyPipe } from '../format/ds-format.pipes';

/** Subtotal, descuento y total tal como los calcula el backend. */
@Component({
  selector: 'ds-order-summary',
  standalone: true,
  imports: [DsMoneyPipe],
  templateUrl: './ds-order-summary.component.html',
  styleUrl: './ds-order-summary.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsOrderSummaryComponent {
  readonly i18n = inject(DsLocalizer);

  readonly subtotal = input.required<number>();
  readonly discountRate = input.required<number>();
  readonly discount = input.required<number>();
  readonly total = input.required<number>();

  readonly discountLabel = computed(() => this.i18n.l('DiscountPercent', Math.round(this.discountRate() * 100)));
}
