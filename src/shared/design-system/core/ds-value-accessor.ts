import { ChangeDetectorRef, Directive, computed, inject, signal } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';
import { DS_FIELD_CONTEXT } from './ds-field-context';

/** Base de `ds-input` y `ds-select`. */
@Directive()
export abstract class DsValueAccessor<T> implements ControlValueAccessor {
  private readonly cd = inject(ChangeDetectorRef);
  private readonly field = inject(DS_FIELD_CONTEXT, { optional: true });

  readonly value = signal<T | null>(null);
  readonly disabled = signal(false);
  readonly ariaInvalid = computed(() => (this.field?.hasError() ? 'true' : null));
  readonly ariaDescribedBy = computed(() => (this.field?.hasError() ? this.field.errorId() : null));

  private onChange: (value: T | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: T | null): void {
    this.value.set(value ?? null);
    this.cd.markForCheck();
  }

  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
    this.cd.markForCheck();
  }

  touch(): void {
    this.onTouched();
  }

  protected emit(value: T | null): void {
    this.value.set(value);
    this.onChange(value);
  }
}
