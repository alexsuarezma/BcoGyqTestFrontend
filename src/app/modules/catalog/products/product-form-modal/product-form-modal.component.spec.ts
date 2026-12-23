import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { Subject } from 'rxjs';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { Product } from '../product.models';
import { ProductsService } from '../products.service';
import { ProductFormModalComponent } from './product-form-modal.component';

describe('ProductFormModalComponent', () => {
  const product: Product = {
    id: 7, code: 'PER-002', name: 'Mouse', description: null, price: 18.5, stock: 3, category: { id: 1, name: 'Audio' }
  };
  const valid = { code: ' tec-1 ', name: ' Teclado ', description: ' ', price: 45.9, stock: 0, categoryId: 1 };

  let products: jasmine.SpyObj<ProductsService>;
  let notify: jasmine.SpyObj<DsNotifyService>;
  let modal: jasmine.SpyObj<BsModalRef>;
  let response: Subject<Product>;

  const create = (current: Product | null = null) => {
    const component = TestBed.createComponent(ProductFormModalComponent).componentInstance;
    component.product = current;
    component.ngOnInit();
    return component;
  };
  const fail = (status: number, error: object = {}) => response.error(new HttpErrorResponse({ status, error }));

  beforeEach(() => {
    response = new Subject();
    products = jasmine.createSpyObj<ProductsService>('ProductsService', ['create', 'update']);
    products.create.and.returnValue(response);
    products.update.and.returnValue(response);
    notify = jasmine.createSpyObj<DsNotifyService>('DsNotifyService', ['error']);
    modal = jasmine.createSpyObj<BsModalRef>('BsModalRef', ['hide']);
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        { provide: ProductsService, useValue: products },
        { provide: DsNotifyService, useValue: notify },
        { provide: BsModalRef, useValue: modal }
      ]
    });
  });

  it('valida los campos antes de llamar a la API', () => {
    const component = create();
    component.form.patchValue({ code: '  ', name: 'a'.repeat(121), price: 0, stock: 1.5 });
    component.save();

    const { code, categoryId, name, price, stock } = component.form.controls;
    expect(code.errors).toEqual({ required: true });
    expect(categoryId.hasError('required')).toBeTrue();
    expect(name.hasError('maxlength')).toBeTrue();
    expect(price.hasError('min')).toBeTrue();
    expect(stock.errors).toEqual({ integer: true });
    expect(products.create).not.toHaveBeenCalled();

    price.setValue(1.005);
    expect(price.errors).toEqual({ decimals: true });
    stock.setValue(-1);
    expect(stock.hasError('min')).toBeTrue();
  });

  it('crea una sola vez, sin tocar el código, y cierra', () => {
    const component = create();
    const saved: Product[] = [];
    component.saved.subscribe((p) => saved.push(p));
    component.form.setValue(valid);
    component.save();
    component.save();
    component.close();

    expect(products.create.calls.allArgs()).toEqual([
      [{ code: 'tec-1', name: 'Teclado', description: null, price: 45.9, stock: 0, categoryId: 1 }]
    ]);
    expect(modal.hide).not.toHaveBeenCalled();

    response.next(product);
    expect(saved).toEqual([product]);
    expect(modal.hide).toHaveBeenCalled();
  });

  it('al editar parte del producto y lo actualiza', () => {
    const component = create(product);
    expect(component.form.getRawValue()).toEqual({
      code: 'PER-002', name: 'Mouse', description: '', price: 18.5, stock: 3, categoryId: 1
    });

    component.save();
    expect(products.update).toHaveBeenCalledWith(7, jasmine.objectContaining({ code: 'PER-002' }));
  });

  it('con 409 marca el código, sigue abierto y deja reintentar', () => {
    const component = create();
    component.form.setValue(valid);
    component.save();
    fail(409, { detail: 'Ya existe un producto con este código.' });

    expect(component.form.controls.code.errors).toEqual({ server: 'Ya existe un producto con este código.' });
    expect(modal.hide).not.toHaveBeenCalled();
    expect(component.saving()).toBeFalse();

    response = new Subject();
    products.create.and.returnValue(response);
    component.save();
    expect(products.create).toHaveBeenCalledTimes(2);
  });

  it('con 400 pone cada error bajo su campo', () => {
    const component = create();
    component.form.setValue(valid);
    component.save();
    fail(400, { errors: { price: ['Precio inválido.'], categoryId: ['La categoría no existe.'] } });

    expect(component.form.controls.price.errors).toEqual({ server: 'Precio inválido.' });
    expect(component.form.controls.categoryId.errors).toEqual({ server: 'La categoría no existe.' });
    expect(notify.error).not.toHaveBeenCalled();
  });

  it('con 404 avisa que ya no existe y cierra', () => {
    const component = create(product);
    const missing: string[] = [];
    component.missing.subscribe((m) => missing.push(m));
    component.save();
    fail(404, { detail: 'El producto no existe.' });

    expect(missing).toEqual(['El producto no existe.']);
    expect(modal.hide).toHaveBeenCalled();
  });

  it('con otro error sólo avisa', () => {
    const component = create(product);
    component.save();
    fail(500);

    expect(notify.error).toHaveBeenCalledWith('UnexpectedError');
    expect(modal.hide).not.toHaveBeenCalled();
  });
});
