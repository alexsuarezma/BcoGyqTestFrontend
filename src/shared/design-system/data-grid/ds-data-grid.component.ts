import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, contentChildren, inject, input, output } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';
import { DsEmptyStateComponent } from '../empty-state/ds-empty-state.component';
import { DsPaginationComponent } from '../pagination/ds-pagination.component';
import { DsCellDirective, DsColumn, DsRowActionsDirective } from './ds-data-grid.models';

/**
 * Tabla paginada en el servidor con estados de carga, error y vacío.
 * La primera columna es el encabezado de cada fila.
 */
@Component({
  selector: 'ds-data-grid',
  standalone: true,
  imports: [NgTemplateOutlet, DsEmptyStateComponent, DsPaginationComponent],
  templateUrl: './ds-data-grid.component.html',
  styleUrl: './ds-data-grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsDataGridComponent<T extends object> {
  readonly i18n = inject(DsLocalizer);

  readonly columns = input.required<DsColumn[]>();
  readonly rows = input<T[]>([]);
  readonly loading = input(false);
  readonly error = input(false);
  /** Textos ya localizados. */
  readonly errorTitle = input('');
  readonly emptyTitle = input('');
  readonly page = input(1);
  readonly pageSize = input(12);
  readonly total = input(0);
  readonly summaryKey = input('');

  readonly pageChange = output<number>();
  readonly retry = output<void>();

  private readonly cells = contentChildren(DsCellDirective);
  readonly actions = contentChild(DsRowActionsDirective);

  readonly cellMap = computed(() => new Map(this.cells().map((cell) => [cell.field(), cell.template])));
  readonly showSkeleton = computed(() => this.loading() && this.rows().length === 0);

  /** Con el id, al recargar se conservan las filas y el foco que haya en ellas. */
  key(row: T): unknown {
    return (row as { id?: unknown }).id ?? row;
  }

  value(row: T, field: string): unknown {
    return (row as Record<string, unknown>)[field];
  }
}
