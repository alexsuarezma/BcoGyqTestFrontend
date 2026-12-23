import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { DsLocalizer } from './ds-localizer';

/** Proveedores de los specs: zoneless y un localizador que devuelve `clave|args`. */
export const dsTestProviders = () => [
  provideExperimentalZonelessChangeDetection(),
  { provide: DsLocalizer, useValue: { l: (key: string, ...args: unknown[]) => [key, ...args].join('|') } }
];
