import { Pipe, PipeTransform } from '@angular/core';

// Formato fijo: con el locale es-EC Angular usaría coma decimal.
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const two = (n: number) => String(n).padStart(2, '0');

/** `1234.5` → `$1,234.50` */
@Pipe({ name: 'dsMoney', standalone: true })
export class DsMoneyPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '' : money.format(value);
  }
}

/** Instante ISO (UTC) → `23 dic 2026, 10:04` en hora local. */
@Pipe({ name: 'dsDate', standalone: true })
export class DsDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    const date = value ? new Date(value) : null;
    if (!date || isNaN(date.getTime())) {
      return '';
    }
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${two(date.getHours())}:${two(date.getMinutes())}`;
  }
}
