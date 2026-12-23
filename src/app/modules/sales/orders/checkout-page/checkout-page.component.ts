import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { ProblemDetails, StockIssue, readProblem } from '@shared/api/problem-details';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsEmptyStateComponent } from '@shared/design-system/empty-state/ds-empty-state.component';
import { DsOrderLinesComponent } from '@shared/design-system/order-lines/ds-order-lines.component';
import { DsOrderSummaryComponent } from '@shared/design-system/order-summary/ds-order-summary.component';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { Cart } from '../../cart/cart.models';
import { CartService } from '../../cart/cart.service';
import { Order } from '../order.models';
import { OrdersService } from '../orders.service';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [RouterLink, DsEmptyStateComponent, DsOrderLinesComponent, DsOrderSummaryComponent],
  templateUrl: './checkout-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CheckoutPageComponent {
  private readonly cartService = inject(CartService);
  private readonly orders = inject(OrdersService);
  private readonly notify = inject(DsNotifyService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(DsLocalizer);

  /** Lo que se va a comprar. No es el carrito compartido, que se vacía al comprar. */
  readonly cart = signal<Cart | null>(null);
  readonly failed = signal(false);
  readonly processing = signal(false);
  /** Mensaje del 409; con él la compra ya no se puede confirmar. */
  readonly conflict = signal('');
  /** El usuario se fue a otra pantalla: el resultado se avisa sin moverlo de ahí. */
  private left = false;

  constructor() {
    this.destroyRef.onDestroy(() => (this.left = true));
    this.load();
  }

  load(): void {
    this.failed.set(false);
    this.cartService
      .load()
      // Si el usuario se va antes de la respuesta, no se le redirige.
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (cart) => {
          if (!cart.items.length || cart.items.some((item) => !item.hasEnoughStock)) {
            this.backToCart();
          } else {
            this.cart.set(cart);
          }
        },
        error: () => this.failed.set(true)
      });
  }

  confirm(): void {
    if (this.processing() || this.conflict()) {
      return;
    }
    this.processing.set(true);
    this.orders.create().subscribe({
      next: (order) => this.completed(order),
      error: (error) => this.handle(readProblem(error))
    });
  }

  private completed(order: Order): void {
    if (this.left) {
      this.notify.success(this.i18n.l('PurchaseCompleted'));
      return;
    }
    // Sigue "procesando" hasta salir de la pantalla.
    void this.router.navigate(['/app/orders', order.id], { state: { justPurchased: true }, replaceUrl: true });
  }

  private handle(problem: ProblemDetails): void {
    const { status } = problem;
    if (status === 409 && !this.left) {
      this.processing.set(false);
      this.conflict.set(this.conflictMessage(problem));
    } else if (status === 400) {
      // El carrito ya está vacío: se compró desde otra pestaña o en un intento que quedó sin respuesta.
      this.reviewOrders();
    } else if (status === 0 || status >= 500) {
      this.checkOutcome(problem);
    } else {
      this.reject(problem);
    }
  }

  /** Sin una respuesta clara la orden pudo crearse. Lo dice el carrito: la compra lo vacía. */
  private checkOutcome(problem: ProblemDetails): void {
    this.cartService.load().subscribe({
      next: ({ items }) => {
        if (!items.length) {
          this.reviewOrders();
        } else if (this.left) {
          // Fuera de esta pantalla pudo agregar otro producto: el carrito ya no lo aclara.
          this.warnUnknown();
        } else {
          this.reject(problem);
        }
      },
      error: () => this.warnUnknown()
    });
  }

  private warnUnknown(): void {
    this.processing.set(false);
    void this.notify.error(this.i18n.l('PurchaseUnknown'), { action: this.linkTo('MyOrders', '/app/orders') });
  }

  /** La compra no se hizo. */
  private reject(problem: ProblemDetails): void {
    this.processing.set(false);
    if (this.left) {
      void this.notify.error(this.conflictMessage(problem), {
        title: this.i18n.l('PurchaseFailed'),
        action: this.linkTo('ViewCart', '/app/cart')
      });
      return;
    }
    void this.notify.error(problem.detail || this.i18n.l('UnexpectedError'), { title: problem.title || undefined });
  }

  private reviewOrders(): void {
    const message = this.i18n.l('PurchaseMaybeRegistered');
    if (this.left) {
      void this.notify.error(message, { action: this.linkTo('MyOrders', '/app/orders') });
      return;
    }
    void this.notify.error(message);
    void this.router.navigateByUrl('/app/orders', { replaceUrl: true });
  }

  private linkTo(key: string, url: string) {
    return { label: this.i18n.l(key), run: () => void this.router.navigateByUrl(url) };
  }

  private conflictMessage({ stockIssues, detail }: ProblemDetails): string {
    if (!stockIssues.length) {
      return detail || this.i18n.l('UnexpectedError');
    }
    const line = ({ name, requested, available }: StockIssue) =>
      this.i18n.l(available === 1 ? 'InsufficientStockOneLeft' : 'InsufficientStockManyLeft', name, requested, available);
    return [...stockIssues.map(line), this.i18n.l('CartUnchanged')].join(' ');
  }

  private backToCart(): void {
    void this.router.navigateByUrl('/app/cart', { replaceUrl: true });
  }
}
