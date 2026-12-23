import { InjectionToken, Signal } from '@angular/core';

/** Lo que `ds-form-field` ofrece a `ds-input` y `ds-select` para enlazar el mensaje de error. */
export interface DsFieldContext {
  readonly hasError: Signal<boolean>;
  readonly errorId: Signal<string>;
}

export const DS_FIELD_CONTEXT = new InjectionToken<DsFieldContext>('DS_FIELD_CONTEXT');
