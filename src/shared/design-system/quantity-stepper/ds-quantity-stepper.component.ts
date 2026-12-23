import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';

/**
 * Restar y sumar unidades. No guarda el valor: emite el pedido y la pantalla pasa el nuevo `value`.
 * En el tope, "+" sigue activo y emite `maxReached` para avisar sin llamar a la API.
 */
@Component({
  selector: 'ds-quantity-stepper',
  standalone: true,
  templateUrl: './ds-quantity-stepper.component.html',
  styleUrl: './ds-quantity-stepper.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsQuantityStepperComponent {
  readonly i18n = inject(DsLocalizer);

  readonly value = input.required<number>();
  readonly min = input(1);
  readonly max = input<number | null>(null);
  /** Nombre del producto, para los `aria-label`. */
  readonly itemName = input('');
  readonly disabled = input(false);
  readonly invalid = input(false);

  readonly valueChange = output<number>();
  readonly maxReached = output<void>();

  decrease(): void {
    if (this.value() <= this.min()) {
      return;
    }
    const next = this.value() - 1;
    const max = this.max();
    // Si la cantidad supera el stock, se baja directo al máximo posible.
    this.valueChange.emit(max !== null && max >= this.min() ? Math.min(next, max) : next);
  }

  increase(): void {
    const max = this.max();
    if (max !== null && this.value() >= max) {
      this.maxReached.emit();
      return;
    }
    this.valueChange.emit(this.value() + 1);
  }
}
