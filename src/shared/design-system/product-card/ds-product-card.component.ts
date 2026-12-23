import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DsBadgeComponent } from '../badge/ds-badge.component';
import { DsLocalizer } from '../core/ds-localizer';
import { DsMoneyPipe } from '../format/ds-format.pipes';

export interface DsProduct {
  code: string;
  name: string;
  price: number;
  stock: number;
  category: { name: string };
}

/** No hay fotos: la tarjeta muestra el ícono de la categoría. */
const CATEGORY_ICONS: Record<string, string> = {
  'Periféricos': 'ki-keyboard',
  Audio: 'ki-speaker',
  Almacenamiento: 'ki-external-drive',
  Accesorios: 'ki-electricity'
};

@Component({
  selector: 'ds-product-card',
  standalone: true,
  imports: [DsBadgeComponent, DsMoneyPipe],
  templateUrl: './ds-product-card.component.html',
  styleUrl: './ds-product-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsProductCardComponent {
  readonly i18n = inject(DsLocalizer);

  readonly product = input.required<DsProduct>();
  /** Bloquea el botón mientras se agrega. Sin `disabled`, que le quitaría el foco de teclado. */
  readonly adding = input(false);
  readonly add = output<void>();

  readonly icon = computed(() => CATEGORY_ICONS[this.product().category.name] ?? 'ki-package');

  onAdd(): void {
    if (!this.adding()) {
      this.add.emit();
    }
  }
}
