import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, switchMap, tap } from 'rxjs';
import { Paged } from '@shared/api/paged';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsEmptyStateComponent } from '@shared/design-system/empty-state/ds-empty-state.component';
import { DsDatePipe, DsMoneyPipe } from '@shared/design-system/format/ds-format.pipes';
import { DsPaginationComponent } from '@shared/design-system/pagination/ds-pagination.component';
import { OrderSummary } from '../order.models';
import { OrdersService } from '../orders.service';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [RouterLink, DsDatePipe, DsEmptyStateComponent, DsMoneyPipe, DsPaginationComponent],
  templateUrl: './order-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderListComponent {
  private readonly orders = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly i18n = inject(DsLocalizer);

  readonly pageSize = PAGE_SIZE;
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly result = signal<Paged<OrderSummary> | null>(null);
  readonly items = computed(() => this.result()?.items ?? []);
  readonly total = computed(() => this.result()?.totalCount ?? 0);

  private readonly reload$ = new BehaviorSubject<void>(undefined);

  constructor() {
    combineLatest([this.route.queryParamMap, this.reload$])
      .pipe(
        map(([params]) => Number(params.get('page'))),
        // Una página escrita a mano que no se entiende es la primera.
        map((page) => (Number.isInteger(page) && page > 0 ? page : 1)),
        tap((page) => {
          this.page.set(page);
          this.loading.set(true);
          this.failed.set(false);
        }),
        switchMap((page) => this.orders.list(page, PAGE_SIZE).pipe(catchError(() => of(null)))),
        takeUntilDestroyed()
      )
      .subscribe((result) => this.show(result));
  }

  retry(): void {
    this.reload$.next();
  }

  goTo(page: number, replaceUrl = false): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: page > 1 ? { page } : {}, replaceUrl });
  }

  units(order: OrderSummary): string {
    return this.i18n.l(order.totalQuantity === 1 ? 'OneUnit' : 'UnitsCount', order.totalQuantity);
  }

  countLabel(): string {
    return this.i18n.l(this.total() === 1 ? 'OneOrder' : 'OrdersCount', this.total());
  }

  private show(result: Paged<OrderSummary> | null): void {
    // Una página que ya no existe (enlace viejo) lleva a la última.
    if (result && !result.items.length && result.totalCount > 0 && this.page() > 1) {
      this.goTo(Math.ceil(result.totalCount / PAGE_SIZE), true);
      return;
    }
    this.result.set(result);
    this.failed.set(!result);
    this.loading.set(false);
  }
}
