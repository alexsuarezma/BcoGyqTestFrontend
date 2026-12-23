import { provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule, provideRouter } from '@angular/router';
import { PermissionCheckerService } from 'abp-ng2-module';
import { CartService } from '@app/modules/sales/cart/cart.service';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { AppSessionService } from '@shared/session/app-session.service';
import { LocalizePipe } from '@shared/pipes/localize.pipe';
import { SidebarMenuComponent } from './sidebar-menu.component';

describe('SidebarMenuComponent', () => {
  const count = signal(0);

  const render = async (permissions: string[]) => {
    TestBed.configureTestingModule({
      declarations: [SidebarMenuComponent],
      imports: [LocalizePipe, RouterModule],
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideRouter([]),
        LayoutStoreService,
        { provide: AppSessionService, useValue: {} },
        { provide: DsLocalizer, useValue: { l: (key: string) => key } },
        { provide: CartService, useValue: { totalQuantity: count } },
        { provide: PermissionCheckerService, useValue: { isGranted: (name: string) => permissions.includes(name) } }
      ]
    });
    const fixture = TestBed.createComponent(SidebarMenuComponent);
    await fixture.whenStable();
    return fixture;
  };
  const links = (element: HTMLElement) => Array.from(element.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  beforeEach(() => count.set(0));

  it('a un cliente le muestra sólo la tienda', async () => {
    const fixture = await render([]);
    expect(links(fixture.nativeElement)).toEqual(['/app/products', '/app/cart', '/app/orders']);
  });

  it('al administrador le muestra además sus opciones', async () => {
    const fixture = await render(['Pages.Catalog.Products', 'Pages.Users', 'Pages.Roles']);
    expect(links(fixture.nativeElement).slice(3)).toEqual(['/app/admin/products', '/app/users', '/app/roles']);
  });

  it('actualiza el contador del carrito', async () => {
    const fixture = await render([]);
    expect(fixture.nativeElement.querySelector('.ds-cart-count')).toBeNull();

    count.set(4);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.ds-cart-count').textContent.trim()).toBe('4');
  });

  it('en la confirmación deja activo "Mi carrito" y pone su título', async () => {
    const fixture = await render([]);
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: '**', children: [] }]);
    await router.navigateByUrl('/app/checkout');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('a.active').getAttribute('href')).toBe('/app/cart');
    expect(TestBed.inject(LayoutStoreService).pageTitle()).toBe('ConfirmPurchase');
  });

  it('en el detalle de una compra ofrece volver a Mis compras', async () => {
    const fixture = await render([]);
    const router = TestBed.inject(Router);
    const layout = TestBed.inject(LayoutStoreService);
    router.resetConfig([{ path: '**', children: [] }]);
    await router.navigateByUrl('/app/orders/15');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('a.active').getAttribute('href')).toBe('/app/orders');
    expect(layout.pageTitle()).toBe('OrderDetail');
    expect(layout.backLink()?.route).toBe('/app/orders');

    await router.navigateByUrl('/app/orders');
    expect(layout.backLink()).toBeNull();
    expect(layout.pageTitle()).toBe('MyOrders');
  });
});
