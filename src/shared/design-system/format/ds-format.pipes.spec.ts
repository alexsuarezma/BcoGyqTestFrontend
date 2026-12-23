import { DsDatePipe, DsMoneyPipe } from './ds-format.pipes';

describe('pipes del design system', () => {
  it('formatea el dinero con punto decimal y miles', () => {
    const pipe = new DsMoneyPipe();
    expect(pipe.transform(1234.5)).toBe('$1,234.50');
    expect(pipe.transform(0)).toBe('$0.00');
    expect(pipe.transform(null)).toBe('');
  });

  it('formatea la fecha en hora local', () => {
    const pipe = new DsDatePipe();
    const local = new Date(2026, 11, 2, 9, 5);
    expect(pipe.transform(local.toISOString())).toBe('2 dic 2026, 09:05');
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform('no es fecha')).toBe('');
  });
});
