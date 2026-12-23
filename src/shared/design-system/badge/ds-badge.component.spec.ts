import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dsTestProviders } from '../core/testing';
import { DsBadgeComponent } from './ds-badge.component';

describe('DsBadgeComponent', () => {
  let fixture: ComponentFixture<DsBadgeComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: dsTestProviders() });
    fixture = TestBed.createComponent(DsBadgeComponent);
  });

  const cases: [number, string, string][] = [
    [0, 'danger', 'SoldOut'],
    [1, 'warning', 'OneUnitLeft|1'],
    [5, 'warning', 'UnitsLeft|5'],
    [6, 'success', 'UnitsInStock|6']
  ];

  cases.forEach(([stock, tone, text]) => {
    it(`con stock ${stock} usa el color ${tone}`, async () => {
      fixture.componentRef.setInput('stock', stock);
      await fixture.whenStable();
      const badge = fixture.nativeElement.querySelector('.badge') as HTMLElement;
      expect(badge.classList).toContain(`ds-badge--${tone}`);
      expect(badge.textContent!.trim()).toBe(text);
    });
  });
});
