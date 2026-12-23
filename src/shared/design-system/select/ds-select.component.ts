import { ChangeDetectionStrategy, Component, forwardRef, input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { DsValueAccessor } from '../core/ds-value-accessor';

export interface DsOption {
  value: number | string;
  /** Texto ya localizado. */
  label: string;
}

/** Lista desplegable nativa. La primera opción (`placeholder`) equivale a `null`. */
@Component({
  selector: 'ds-select',
  standalone: true,
  templateUrl: './ds-select.component.html',
  styleUrl: './ds-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DsSelectComponent), multi: true }]
})
export class DsSelectComponent extends DsValueAccessor<number | string> {
  readonly options = input<DsOption[]>([]);
  readonly inputId = input.required<string>();
  /** Texto ya localizado de la opción vacía. */
  readonly placeholder = input('');

  onSelect(event: Event): void {
    const index = (event.target as HTMLSelectElement).selectedIndex - 1;
    this.emit(index >= 0 ? this.options()[index].value : null);
  }
}
