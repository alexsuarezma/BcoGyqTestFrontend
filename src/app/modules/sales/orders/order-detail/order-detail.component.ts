import { ChangeDetectionStrategy, Component, afterNextRender, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, switchMap, tap, throwError } from 'rxjs';
import { readProblem } from '@shared/api/problem-details';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsEmptyStateComponent } from '@shared/design-system/empty-state/ds-empty-state.component';
import { DsDatePipe } from '@shared/design-system/format/ds-format.pipes';
import { DsOrderLinesComponent } from '@shared/design-system/order-lines/ds-order-lines.component';
import { DsOrderSummaryComponent } from '@shared/design-system/order-summary/ds-order-summary.component';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { Order } from '../order.models';
import { OrdersService } from '../orders.service';

type State = 'loading' | 'ready' | 'notFound' | 'failed';

/** El id de la URL, o `null` si no puede ser el de una compra. */
const orderId = (value: string | null) =>
  value && /^\d+$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [RouterLink, DsDatePipe, DsEmptyStateComponent, DsOrderLinesComponent, DsOrderSummaryComponent],
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderDetailComponent {
  private readonly orders = inject(OrdersService);
  private readonly layoutStore = inject(LayoutStoreService);
  readonly i18n = inject(DsLocalizer);

  readonly state = signal<State>('loading');
  readonly order = signal<Order | null>(null);
  /** Se llega desde "Confirmar compra"; no se repite al recargar ni al volver. */
  readonly justPurchased = signal(!!inject(Router).getCurrentNavigation()?.extras.state?.['justPurchased']);

  private readonly reload$ = new BehaviorSubject<void>(undefined);

  constructor() {
    // El navegador guarda el estado de navegación en el historial: se consume al mostrarlo.
    afterNextRender(() => history.replaceState({ ...history.state, justPurchased: false }, ''));

    combineLatest([inject(ActivatedRoute).paramMap, this.reload$])
      .pipe(
        map(([params]) => orderId(params.get('id'))),
        tap(() => this.state.set('loading')),
        switchMap((id) =>
          (id === null ? throwError(() => null) : this.orders.get(id)).pipe(
            catchError((error) => of(id === null || readProblem(error).status === 404 ? 'notFound' : 'failed'))
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe((result) => {
        if (typeof result === 'string') {
          this.state.set(result as State);
          return;
        }
        this.order.set(result);
        this.state.set('ready');
        this.layoutStore.setPageTitle(this.i18n.l('OrderTitle', result.number));
      });
  }

  retry(): void {
    this.reload$.next();
  }

  units(quantity: number): string {
    return this.i18n.l(quantity === 1 ? 'OneUnit' : 'UnitsCount', quantity);
  }
}
