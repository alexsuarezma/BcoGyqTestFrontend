import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';

/** Unidades a partir de las cuales el stock se muestra como disponible. */
const LOW_STOCK_LIMIT = 5;

/** Unidades disponibles, con color según cuántas quedan. */
@Component({
  selector: 'ds-badge',
  standalone: true,
  templateUrl: './ds-badge.component.html',
  styleUrl: './ds-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsBadgeComponent {
  private readonly i18n = inject(DsLocalizer);

  readonly stock = input.required<number>();

  readonly color = computed(() => {
    const stock = this.stock();
    if (stock <= 0) {
      return 'danger';
    }
    return stock <= LOW_STOCK_LIMIT ? 'warning' : 'success';
  });

  readonly text = computed(() => {
    const stock = this.stock();
    if (stock <= 0) {
      return this.i18n.l('SoldOut');
    }
    if (stock === 1) {
      return this.i18n.l('OneUnitLeft', stock);
    }
    return this.i18n.l(stock <= LOW_STOCK_LIMIT ? 'UnitsLeft' : 'UnitsInStock', stock);
  });
}
