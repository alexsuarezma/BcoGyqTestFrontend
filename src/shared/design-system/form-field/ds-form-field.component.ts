import { ChangeDetectionStrategy, Component, computed, effect, forwardRef, inject, input, signal } from '@angular/core';
import { AbstractControl, ValidationErrors } from '@angular/forms';
import { DS_FIELD_CONTEXT, DsFieldContext } from '../core/ds-field-context';
import { DsLocalizer } from '../core/ds-localizer';

/** Error del validador → [clave de localización, propiedad del error usada como `{0}`]. */
const ERROR_KEYS: Record<string, [string, string?]> = {
  required: ['ThisFieldIsRequired'],
  maxlength: ['PleaseEnterNoMoreThanNCharacter', 'requiredLength'],
  min: ['MinValueError', 'min'],
  max: ['MaxValueError', 'max']
};

/**
 * Etiqueta, control proyectado y primer error del `control`.
 * Un error del servidor se pone con `control.setErrors({ server: 'mensaje' })`.
 */
@Component({
  selector: 'ds-form-field',
  standalone: true,
  templateUrl: './ds-form-field.component.html',
  styleUrl: './ds-form-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: DS_FIELD_CONTEXT, useExisting: forwardRef(() => DsFormFieldComponent) }]
})
export class DsFormFieldComponent implements DsFieldContext {
  private readonly i18n = inject(DsLocalizer);

  /** Clave de localización de la etiqueta. */
  readonly label = input.required<string>();
  /** `id` del control proyectado (el mismo que su `inputId`). */
  readonly forId = input.required<string>();
  readonly control = input<AbstractControl | null>(null);
  /** Claves propias por código de error, p. ej. `{ min: 'PriceMustBePositive' }`. */
  readonly messages = input<Record<string, string>>({});

  // Se incrementa con cada evento del control para recalcular el error.
  private readonly version = signal(0);

  readonly labelText = computed(() => this.i18n.l(this.label()));
  readonly errorId = computed(() => `${this.forId()}-error`);
  readonly errorMessage = computed(() => {
    this.version();
    const control = this.control();
    // El error del servidor llega tras enviar: se muestra aunque el campo no se haya tocado.
    if (!control?.errors || !(control.touched || control.dirty || control.errors['server'])) {
      return '';
    }
    return this.firstError(control.errors);
  });
  readonly hasError = computed(() => !!this.errorMessage());

  constructor() {
    effect((onCleanup) => {
      const subscription = this.control()?.events.subscribe(() => this.version.update((v) => v + 1));
      onCleanup(() => subscription?.unsubscribe());
    }, { allowSignalWrites: true });
  }

  private firstError(errors: ValidationErrors): string {
    const code = 'required' in errors ? 'required' : Object.keys(errors)[0];
    const custom = this.messages()[code];
    if (custom) {
      return this.i18n.l(custom);
    }

    const mapping = ERROR_KEYS[code];
    if (!mapping) {
      return typeof errors[code] === 'string' ? errors[code] : this.i18n.l('InvalidPattern');
    }

    const [key, property] = mapping;
    return property ? this.i18n.l(key, errors[code]?.[property]) : this.i18n.l(key);
  }
}
