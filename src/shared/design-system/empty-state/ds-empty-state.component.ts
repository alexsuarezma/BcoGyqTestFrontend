import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Estado vacío o de error. El contenido proyectado es la acción (botón o enlace). */
@Component({
  selector: 'ds-empty-state',
  standalone: true,
  templateUrl: './ds-empty-state.component.html',
  styleUrl: './ds-empty-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsEmptyStateComponent {
  /** Texto ya localizado. */
  readonly title = input.required<string>();
  readonly message = input('');
  /** Anuncia el bloque como error a los lectores de pantalla. */
  readonly alert = input(false);
}
