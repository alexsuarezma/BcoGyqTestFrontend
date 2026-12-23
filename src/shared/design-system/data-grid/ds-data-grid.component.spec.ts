import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dsTestProviders } from '../core/testing';
import { DsDataGridComponent } from './ds-data-grid.component';
import { DsColumn } from './ds-data-grid.models';

describe('DsDataGridComponent', () => {
  let fixture: ComponentFixture<DsDataGridComponent<{ name: string; code: string }>>;
  const el = () => fixture.nativeElement as HTMLElement;
  const columns: DsColumn[] = [
    { field: 'name', header: 'Product' },
    { field: 'code', header: 'Code' }
  ];
  const set = async (inputs: Record<string, unknown>) => {
    Object.entries(inputs).forEach(([key, value]) => fixture.componentRef.setInput(key, value));
    await fixture.whenStable();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: dsTestProviders() });
    fixture = TestBed.createComponent(DsDataGridComponent<{ name: string; code: string }>);
    fixture.componentRef.setInput('columns', columns);
  });

  it('muestra el estado vacío', async () => {
    await set({ rows: [] });
    expect(el().textContent).toContain('NoRecordsFound');
  });

  it('muestra filas de carga sin datos', async () => {
    await set({ loading: true });
    expect(el().querySelectorAll('tbody tr.ds-skeleton').length).toBe(5);
  });

  it('muestra el error y emite retry', async () => {
    let retried = false;
    fixture.componentInstance.retry.subscribe(() => (retried = true));
    await set({ error: true });
    el().querySelector<HTMLButtonElement>('.ds-retry')!.click();
    expect(retried).toBeTrue();
  });

  it('pinta las filas con la primera columna como encabezado', async () => {
    await set({ rows: [{ name: 'Mouse', code: 'PER-002' }], total: 1 });
    expect(el().querySelector('tbody th')!.textContent!.trim()).toBe('Mouse');
    expect(el().querySelector('tbody td')!.textContent!.trim()).toBe('PER-002');
  });

  it('al recargar conserva la fila del mismo id, y con ella el foco', async () => {
    await set({ rows: [{ id: 7, name: 'Mouse', code: 'PER-002' }], total: 1 });
    const row = el().querySelector('tbody tr');
    await set({ rows: [{ id: 7, name: 'Mouse óptico', code: 'PER-002' }] });
    expect(el().querySelector('tbody tr')).toBe(row);
    expect(row!.textContent).toContain('Mouse óptico');
  });
});

