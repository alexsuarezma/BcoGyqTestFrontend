import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LayoutStoreService } from '../shared/layout/layout-store.service';
import { AppSessionService } from '../shared/session/app-session.service';
import { AppComponent } from './app.component';
import { CartService } from './modules/sales/cart/cart.service';

describe('AppComponent', () => {
  it('carga el carrito al entrar para el contador del menú', () => {
    const cart = jasmine.createSpyObj<CartService>('CartService', ['load']);
    cart.load.and.returnValue(of());

    TestBed.configureTestingModule({
      declarations: [AppComponent],
      providers: [
        provideExperimentalZonelessChangeDetection(),
        LayoutStoreService,
        { provide: AppSessionService, useValue: {} },
        { provide: CartService, useValue: cart }
      ]
    }).overrideComponent(AppComponent, { set: { template: '' } });

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(cart.load).toHaveBeenCalled();
    fixture.destroy();
  });
});
