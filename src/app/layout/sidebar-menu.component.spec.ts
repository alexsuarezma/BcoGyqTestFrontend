import { provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';
import { PermissionCheckerService } from 'abp-ng2-module';
import { CartService } from '@app/modules/sales/cart/cart.service';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { AppSessionService } from '@shared/session/app-session.service';
import { SharedModule } from '@shared/shared.module';
import { SidebarMenuComponent } from './sidebar-menu.component';

describe('SidebarMenuComponent', () => {
  const count = signal(0);

  const render = async (permissions: string[]) => {
    TestBed.configureTestingModule({
      declarations: [SidebarMenuComponent],
      imports: [SharedModule, RouterModule],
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
});
