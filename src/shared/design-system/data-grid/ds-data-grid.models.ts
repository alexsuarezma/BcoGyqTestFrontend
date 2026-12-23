import { Directive, TemplateRef, inject, input } from '@angular/core';

export interface DsColumn {
  /** Propiedad de la fila; también identifica la plantilla `dsCell`. */
  field: string;
  /** Clave de localización del encabezado. */
  header: string;
  align?: 'start' | 'end';
}

/** `<ng-template dsCell="price" let-row>…</ng-template>` */
@Directive({ selector: 'ng-template[dsCell]', standalone: true })
export class DsCellDirective {
  readonly field = input.required<string>({ alias: 'dsCell' });
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** `<ng-template dsRowActions let-row>…</ng-template>` */
@Directive({ selector: 'ng-template[dsRowActions]', standalone: true })
export class DsRowActionsDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
