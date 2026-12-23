import { TestBed } from '@angular/core/testing';
import Swal, { SweetAlertResult } from 'sweetalert2';
import { dsTestProviders } from '../core/testing';
import { DsConfirmService } from './ds-confirm.service';

describe('DsConfirmService', () => {
  const options = { title: 'Vaciar carrito', message: '¿Continuar?', confirmText: 'Vaciar' };

  const confirm = (isConfirmed: boolean, danger?: boolean) => {
    TestBed.configureTestingModule({ providers: dsTestProviders() });
    const fire = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed } as SweetAlertResult);
    return { fire, result: TestBed.inject(DsConfirmService).confirm({ ...options, danger }) };
  };

  it('en una acción destructiva el foco empieza en Cancelar', async () => {
    const { fire, result } = confirm(true, true);

    expect(await result).toBeTrue();
    expect(fire.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ focusCancel: true }));
  });

  it('cerrar o cancelar no confirma', async () => {
    expect(await confirm(false).result).toBeFalse();
  });
});
