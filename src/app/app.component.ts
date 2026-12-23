import { AfterViewInit, Component, Injector, OnDestroy, OnInit, Renderer2, inject } from '@angular/core';
import { AppComponentBase } from '@shared/app-component-base';
import { applyBodyLayout, BACKOFFICE_BODY_LAYOUT } from '@shared/layout/body-layout';
import { initMetronicComponents } from '@shared/layout/metronic-init';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { CartService } from './modules/sales/cart/cart.service';

/** Layout del backoffice (Metronic demo27): header, sidebar, contenido y footer. */
@Component({
  templateUrl: './app.component.html'
})
export class AppComponent extends AppComponentBase implements OnInit, AfterViewInit, OnDestroy {
  private _removeBodyLayout: () => void = () => {};
  private readonly _cartService = inject(CartService);
  readonly pageTitle = inject(LayoutStoreService).pageTitle;
  readonly backLink = inject(LayoutStoreService).backLink;

  constructor(
    injector: Injector,
    private renderer: Renderer2
  ) {
    super(injector);
  }

  ngOnInit(): void {
    this._removeBodyLayout = applyBodyLayout(this.renderer, BACKOFFICE_BODY_LAYOUT);

    // Para el contador del menú. Si falla, la pantalla del carrito muestra el error.
    this._cartService.load().subscribe({ error: () => undefined });
  }

  ngAfterViewInit(): void {
    initMetronicComponents();
  }

  ngOnDestroy(): void {
    this._removeBodyLayout();
  }
}
