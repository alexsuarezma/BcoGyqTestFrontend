import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DsLocalizer } from '../core/ds-localizer';

/** Paginador (páginas desde 1). No se muestran botones si sólo hay una página. */
@Component({
  selector: 'ds-pagination',
  standalone: true,
  templateUrl: './ds-pagination.component.html',
  styleUrl: './ds-pagination.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsPaginationComponent {
  readonly i18n = inject(DsLocalizer);

  readonly page = input(1);
  readonly pageSize = input(12);
  readonly total = input(0);
  /** Clave del resumen con `{0}` desde, `{1}` hasta y `{2}` total; vacía para no mostrarlo. */
  readonly summaryKey = input('');

  readonly pageChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / Math.max(1, this.pageSize()))));
  readonly current = computed(() => Math.min(Math.max(1, this.page()), this.totalPages()));

  readonly summary = computed(() => {
    if (!this.summaryKey() || this.total() === 0) {
      return '';
    }
    const from = (this.current() - 1) * this.pageSize() + 1;
    const to = Math.min(this.current() * this.pageSize(), this.total());
    return this.i18n.l(this.summaryKey(), from, to, this.total());
  });

  /** Primera, última y vecinas de la actual; `null` representa las páginas omitidas. */
  readonly items = computed<(number | null)[]>(() => {
    const last = this.totalPages();
    const current = this.current();
    const visible = Array.from({ length: last }, (_, i) => i + 1).filter(
      (p) => last <= 7 || p === 1 || p === last || Math.abs(p - current) <= 1
    );

    return visible.reduce<(number | null)[]>((items, page, index) => {
      if (index > 0 && page - visible[index - 1] > 1) {
        items.push(null);
      }
      items.push(page);
      return items;
    }, []);
  });

  go(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.current()) {
      this.pageChange.emit(page);
    }
  }
}
