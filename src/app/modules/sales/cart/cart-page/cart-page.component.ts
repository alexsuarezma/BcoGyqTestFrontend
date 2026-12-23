import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { readProblem } from '@shared/api/problem-details';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { DsEmptyStateComponent } from '@shared/design-system/empty-state/ds-empty-state.component';
import { DsMoneyPipe } from '@shared/design-system/format/ds-format.pipes';
import { DsOrderSummaryComponent } from '@shared/design-system/order-summary/ds-order-summary.component';
import { DsQuantityStepperComponent } from '@shared/design-system/quantity-stepper/ds-quantity-stepper.component';
import { DsConfirmService } from '@shared/design-system/services/ds-confirm.service';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { CartItem } from '../cart.models';
import { CartService } from '../cart.service';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [RouterLink, DsEmptyStateComponent, DsMoneyPipe, DsOrderSummaryComponent, DsQuantityStepperComponent],
  templateUrl: './cart-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CartPageComponent {
  private readonly cartService = inject(CartService);
  private readonly confirmService = inject(DsConfirmService);
  private readonly notify = inject(DsNotifyService);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private destroyed = false;
  readonly i18n = inject(DsLocalizer);

  readonly cart = this.cartService.cart;
  readonly loading = signal(true);
  readonly failed = signal(false);
  /** Líneas que se están guardando. */
  readonly saving = signal<ReadonlySet<number>>(new Set());
  readonly clearing = signal(false);
  /** Línea en la que se intentó pasar del stock. */
  readonly atLimit = signal<number | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.cartService.load().subscribe({
      next: () => this.loading.set(false),
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      }
    });
  }

  hasShortage(): boolean {
    return !!this.cart()?.items.some((item) => !item.hasEnoughStock);
  }

  /** Aviso bajo la línea, o vacío. */
  lineMessage(item: CartItem): string {
    const available = item.availableStock;
    if (!item.hasEnoughStock) {
      if (available <= 0) {
        return this.i18n.l('LineStockNone');
      }
      return this.i18n.l(available === 1 ? 'LineStockOneLeft' : 'LineStockManyLeft', available);
    }
    if (this.atLimit() === item.productId) {
      return this.i18n.l(available === 1 ? 'OnlyOneUnitAvailable' : 'OnlyUnitsAvailable', available);
    }
    return '';
  }

  change(item: CartItem, quantity: number): void {
    this.save(item.productId, () => this.cartService.update(item.productId, quantity));
  }

  remove(item: CartItem): void {
    this.save(item.productId, () => this.cartService.remove(item.productId));
  }

  async clear(): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: this.i18n.l('ClearCartTitle'),
      message: this.i18n.l('ClearCartMessage'),
      confirmText: this.i18n.l('ClearCart'),
      danger: true
    });
    if (!confirmed || this.clearing()) {
      return;
    }
    this.clearing.set(true);
    this.cartService
      .clear()
      .pipe(finalize(() => this.clearing.set(false)))
      .subscribe({ error: (error) => this.report(error) });
  }

  private save(productId: number, request: () => Observable<unknown>): void {
    if (this.saving().has(productId)) {
      return;
    }
    this.atLimit.set(null);
    const focused = document.activeElement as HTMLElement | null;
    this.setSaving(productId, true);
    request()
      .pipe(
        finalize(() => {
          this.setSaving(productId, false);
          this.restoreFocus(focused);
        })
      )
      .subscribe({ error: (error) => this.report(error) });
  }

  /** Bloquear los botones de la línea quita el foco de teclado: se devuelve al desbloquearlos. */
  private restoreFocus(element: HTMLElement | null): void {
    if (this.destroyed || !element) {
      return;
    }
    afterNextRender(
      () => {
        // Si mientras tanto el usuario pasó a otro control, no se le mueve.
        if (document.activeElement !== document.body && document.activeElement !== element) {
          return;
        }
        // La línea se quitó: pasa a la lista o, si quedó vacía, al enlace a Productos.
        if (!element.isConnected) {
          this.host.nativeElement.querySelector<HTMLElement>('.ds-lines, ds-empty-state a')?.focus();
          return;
        }
        // En el mínimo "−" queda deshabilitado: pasa al otro botón de la cantidad.
        const target = element.matches(':disabled') ? element.parentElement?.querySelector<HTMLElement>('button:enabled') : element;
        target?.focus();
      },
      { injector: this.injector }
    );
  }

  /** Avisa y vuelve a pedir el carrito: la pantalla debe mostrar lo que tiene la API. */
  private report(error: unknown): void {
    const problem = readProblem(error);
    void this.notify.error(problem.detail || this.i18n.l('UnexpectedError'), { title: problem.title || undefined });
    this.cartService.load().subscribe({ error: () => undefined });
  }

  private setSaving(id: number, saving: boolean): void {
    this.saving.update((current) => {
      const next = new Set(current);
      if (saving) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }
}
