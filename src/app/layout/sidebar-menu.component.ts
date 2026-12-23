import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { PermissionCheckerService } from 'abp-ng2-module';
import { filter } from 'rxjs';
import { CartService } from '@app/modules/sales/cart/cart.service';
import { DsLocalizer } from '@shared/design-system/core/ds-localizer';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { DrawerComponent } from '_metronic/kt/components';

export interface MenuEntry {
  /** Clave de localización. */
  label: string;
  route: string;
  icon: string;
  permission?: string;
  showsCartCount?: boolean;
}

const SHOP_MENU: MenuEntry[] = [
  { label: 'Products', route: '/app/products', icon: 'ki-element-11' },
  { label: 'MyCart', route: '/app/cart', icon: 'ki-handcart', showsCartCount: true },
  { label: 'MyOrders', route: '/app/orders', icon: 'ki-bill' }
];

const ADMIN_MENU: MenuEntry[] = [
  { label: 'ProductManagement', route: '/app/admin/products', icon: 'ki-package', permission: 'Pages.Catalog.Products' },
  { label: 'Users', route: '/app/users', icon: 'ki-people', permission: 'Pages.Users' },
  { label: 'Roles', route: '/app/roles', icon: 'ki-shield-tick', permission: 'Pages.Roles' }
];

/** Pantallas sin opción propia: tienen su título y dejan activa la opción de la que salen. */
const SUB_PAGES = [
  { label: 'ConfirmPurchase', route: '/app/checkout', parent: '/app/cart' },
  { label: 'UpdatePassword', route: '/app/update-password', parent: '' }
];

const isUnder = (path: string, route: string) => path === route || path.startsWith(route + '/');

@Component({
  selector: 'sidebar-menu',
  templateUrl: './sidebar-menu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarMenuComponent {
  private readonly router = inject(Router);
  private readonly layoutStore = inject(LayoutStoreService);
  private readonly i18n = inject(DsLocalizer);

  readonly cartCount = inject(CartService).totalQuantity;
  readonly shopItems = SHOP_MENU;
  readonly adminItems: MenuEntry[];
  private readonly path = signal('');

  constructor() {
    const permissions = inject(PermissionCheckerService);
    this.adminItems = ADMIN_MENU.filter((item) => permissions.isGranted(item.permission!));

    this.setTitle(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((event) => {
        this.setTitle(event.urlAfterRedirects);
        // En móvil el menú es un panel: se cierra al elegir una opción.
        DrawerComponent.hideAll();
      });
  }

  isActive(item: MenuEntry): boolean {
    const path = this.path();
    return isUnder(path, item.route) || SUB_PAGES.some((page) => page.parent === item.route && isUnder(path, page.route));
  }

  /** El título de la cabecera sale de la pantalla activa (incluidas sus rutas hijas). */
  private setTitle(url: string): void {
    const path = url.split('?')[0];
    this.path.set(path);
    // El detalle de una compra pone su número al cargar; hasta entonces, un título genérico.
    const isOrderDetail = /^\/app\/orders\/[^/]+$/.test(path);
    this.layoutStore.backLink.set(isOrderDetail ? { route: '/app/orders', label: this.i18n.l('BackToOrders') } : null);
    if (isOrderDetail) {
      this.layoutStore.setPageTitle(this.i18n.l('OrderDetail'));
      return;
    }
    const active = [...SUB_PAGES, ...SHOP_MENU, ...ADMIN_MENU].find((item) => isUnder(path, item.route));
    this.layoutStore.setPageTitle(active ? this.i18n.l(active.label) : '');
  }
}
