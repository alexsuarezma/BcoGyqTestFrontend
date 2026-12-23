import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dsTestProviders } from '../core/testing';
import { DsQuantityStepperComponent } from './ds-quantity-stepper.component';

describe('DsQuantityStepperComponent', () => {
  let fixture: ComponentFixture<DsQuantityStepperComponent>;
  let changes: number[];
  let maxReached: number;

  const button = (name: 'decrease' | 'increase') => fixture.nativeElement.querySelector(`.ds-${name}`) as HTMLButtonElement;
  const set = async (inputs: Record<string, unknown>) => {
    Object.entries(inputs).forEach(([key, value]) => fixture.componentRef.setInput(key, value));
    await fixture.whenStable();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: dsTestProviders() });
    fixture = TestBed.createComponent(DsQuantityStepperComponent);
    changes = [];
    maxReached = 0;
    fixture.componentInstance.valueChange.subscribe((v) => changes.push(v));
    fixture.componentInstance.maxReached.subscribe(() => maxReached++);
  });

  it('suma y resta una unidad', async () => {
    await set({ value: 2, max: 5, itemName: 'Mouse' });
    button('increase').click();
    button('decrease').click();
    expect(changes).toEqual([3, 1]);
    expect(button('increase').getAttribute('aria-label')).toBe('IncreaseQuantity|Mouse');
  });

  it('deshabilita "−" en el mínimo', async () => {
    await set({ value: 1 });
    expect(button('decrease').disabled).toBeTrue();
  });

  it('en el tope avisa sin cambiar la cantidad', async () => {
    await set({ value: 5, max: 5 });
    button('increase').click();
    expect(changes).toEqual([]);
    expect(maxReached).toBe(1);
  });

  it('si la cantidad supera el stock, "−" baja al máximo', async () => {
    await set({ value: 5, max: 2 });
    button('decrease').click();
    expect(changes).toEqual([2]);
  });
});
