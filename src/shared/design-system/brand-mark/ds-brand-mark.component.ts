import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Ícono de la marca: carrito sobre el color primario. */
@Component({
  selector: 'ds-brand-mark',
  standalone: true,
  templateUrl: './ds-brand-mark.component.html',
  styleUrl: './ds-brand-mark.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsBrandMarkComponent {
  readonly size = input<'sm' | 'lg'>('sm');
}
