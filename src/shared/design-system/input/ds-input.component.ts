import { ChangeDetectionStrategy, Component, computed, forwardRef, inject, input, signal } from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { DsLocalizer } from '../core/ds-localizer';
import { DsValueAccessor } from '../core/ds-value-accessor';

/** Campo de texto, búsqueda, número o contraseña (con botón para mostrarla). */
@Component({
  selector: 'ds-input',
  standalone: true,
  templateUrl: './ds-input.component.html',
  styleUrl: './ds-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DsInputComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => DsInputComponent), multi: true }
  ]
})
export class DsInputComponent extends DsValueAccessor<string | number> implements Validator {
  readonly i18n = inject(DsLocalizer);

  readonly type = input<'text' | 'search' | 'number' | 'password'>('text');
  readonly inputId = input.required<string>();
  readonly placeholder = input('');
  readonly maxlength = input<number | null>(null);
  readonly autocomplete = input('off');
  /** Texto ya localizado, para un campo sin etiqueta visible (búsqueda). */
  readonly ariaLabel = input<string | null>(null);

  readonly revealed = signal(false);
  readonly inputType = computed(() => (this.type() === 'password' && this.revealed() ? 'text' : this.type()));

  private badInput = false;
  private onValidatorChange: () => void = () => {};

  /** Con `type="number"` emite `number` o `null`; en el resto, `string`. */
  onInput(event: Event): void {
    const element = event.target as HTMLInputElement;
    if (this.type() !== 'number') {
      this.emit(element.value);
      return;
    }
    // Un número a medio escribir ("1.") no se emite, para no borrar lo tecleado: el campo queda inválido.
    this.badInput = element.validity.badInput;
    if (this.badInput) {
      this.onValidatorChange();
    } else {
      this.emit(element.value === '' ? null : Number(element.value));
    }
  }

  override writeValue(value: string | number | null): void {
    this.badInput = false;
    super.writeValue(value);
  }

  validate(): ValidationErrors | null {
    return this.badInput ? { badInput: true } : null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
}
