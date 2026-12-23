import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { dsTestProviders } from '../core/testing';
import { DsInputComponent } from '../input/ds-input.component';
import { DsSelectComponent } from '../select/ds-select.component';
import { DsFormFieldComponent } from './ds-form-field.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DsFormFieldComponent, DsInputComponent, DsSelectComponent],
  templateUrl: './ds-form-field.component.spec.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
class HostComponent {
  readonly code = new FormControl('', Validators.required);
  readonly price = new FormControl<number | null>(null, Validators.min(1));
  readonly category = new FormControl<number | null>(null);
  readonly categories = [{ value: 3, label: 'Audio' }];
}

describe('ds-form-field con ds-input y ds-select', () => {
  const render = async () => {
    TestBed.configureTestingModule({ providers: dsTestProviders() });
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const type = async (selector: string, value: string) => {
      const input = element.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
      await fixture.whenStable();
    };
    return { fixture, element, type, host: fixture.componentInstance };
  };

  it('muestra el error al tocar el campo y lo enlaza con el control', async () => {
    const { fixture, element, host } = await render();
    expect(element.querySelector('[role="alert"]')).toBeNull();

    host.code.markAsTouched();
    await fixture.whenStable();

    expect(element.querySelector('[role="alert"]')!.textContent!.trim()).toBe('ThisFieldIsRequired');
    expect(element.querySelector('#code')!.getAttribute('aria-describedby')).toBe('code-error');
  });

  it('usa la clave propia del error y muestra el del servidor', async () => {
    const { fixture, element, type, host } = await render();

    await type('#price', '0');
    expect(element.textContent).toContain('PriceMustBePositive');
    expect(host.price.value).toBe(0);

    host.code.setErrors({ server: 'Ya existe un producto con este código.' });
    await fixture.whenStable();
    expect(element.textContent).toContain('Ya existe un producto con este código.');
  });

  it('un número mal escrito deja el campo inválido hasta corregirlo', async () => {
    const { element, type, host } = await render();
    const input = element.querySelector<HTMLInputElement>('#price')!;
    await type('#price', '45.9');
    expect(host.price.valid).toBeTrue();

    // El navegador marca `badInput` cuando el texto tecleado no es un número.
    const validity = spyOnProperty(input, 'validity').and.returnValue({ badInput: true } as ValidityState);
    input.dispatchEvent(new Event('input'));
    expect(host.price.hasError('badInput')).toBeTrue();

    validity.and.returnValue({ badInput: false } as ValidityState);
    await type('#price', '45.95');
    expect(host.price.valid).toBeTrue();
    expect(host.price.value).toBe(45.95);
  });

  it('ds-select entrega el valor con su tipo', async () => {
    const { element, host, fixture } = await render();
    const select = element.querySelector('select')!;

    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(host.category.value).toBe(3);
  });
});
