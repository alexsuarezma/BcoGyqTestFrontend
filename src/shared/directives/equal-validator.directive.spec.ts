import { FormControl, FormGroup } from '@angular/forms';
import { EqualValidator } from './equal-validator.directive';

describe('EqualValidator', () => {
  // `password` lleva reverse: su error se muestra en `confirm`
  const form = () => new FormGroup({ password: new FormControl('Clave.2026'), confirm: new FormControl('Clave.2026') });
  const password = new EqualValidator('confirm', 'true');

  it('con valores iguales y sin errores previos no falla', () => {
    const { controls } = form();
    expect(password.validate(controls.password)).toBeNull();
    expect(controls.confirm.errors).toBeNull();
  });

  it('marca la confirmación al cambiar la contraseña y la limpia al coincidir', () => {
    const { controls } = form();
    controls.password.setValue('Otra.2026');
    password.validate(controls.password);
    expect(controls.confirm.errors).toEqual({ validateEqual: true });

    controls.password.setValue('Clave.2026');
    password.validate(controls.password);
    expect(controls.confirm.errors).toBeNull();
  });
});
