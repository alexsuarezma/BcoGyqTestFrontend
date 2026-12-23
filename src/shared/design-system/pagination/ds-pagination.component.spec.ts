import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dsTestProviders } from '../core/testing';
import { DsPaginationComponent } from './ds-pagination.component';

describe('DsPaginationComponent', () => {
  let fixture: ComponentFixture<DsPaginationComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const set = async (inputs: Record<string, unknown>) => {
    Object.entries(inputs).forEach(([key, value]) => fixture.componentRef.setInput(key, value));
    await fixture.whenStable();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: dsTestProviders() });
    fixture = TestBed.createComponent(DsPaginationComponent);
  });

  it('muestra el resumen del rango', async () => {
    await set({ total: 24, pageSize: 12, page: 2, summaryKey: 'ProductsRange' });
    expect(el().textContent).toContain('ProductsRange|13|24|24');
  });

  it('no muestra botones con una sola página', async () => {
    await set({ total: 4, pageSize: 12 });
    expect(el().querySelector('nav')).toBeNull();
  });

  it('omite las páginas intermedias', async () => {
    await set({ total: 200, pageSize: 10, page: 10 });
    expect(fixture.componentInstance.items()).toEqual([1, null, 9, 10, 11, null, 20]);
  });

  it('emite la página pedida y deshabilita los extremos', async () => {
    const pages: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => pages.push(p));
    await set({ total: 30, pageSize: 10, page: 1 });

    expect(el().querySelector<HTMLButtonElement>('.ds-previous')!.disabled).toBeTrue();
    el().querySelector<HTMLButtonElement>('.ds-next')!.click();
    fixture.componentInstance.go(1);
    fixture.componentInstance.go(9);

    expect(pages).toEqual([2]);
  });
});
