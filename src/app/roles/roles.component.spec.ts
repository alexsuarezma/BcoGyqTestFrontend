import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AbpModule } from 'abp-ng2-module';
import { BsModalService } from 'ngx-bootstrap/modal';
import { EMPTY, NEVER, of } from 'rxjs';
import { RoleDto, RoleServiceProxy } from '@shared/service-proxies/service-proxies';
import { AppSessionService } from '@shared/session/app-session.service';
import { RolesComponent } from './roles.component';

describe('RolesComponent', () => {
  const role = { id: 2, displayName: 'Customer' } as RoleDto;
  let service: jasmine.SpyObj<RoleServiceProxy>;
  let success: jasmine.Spy;

  const remove = () => {
    TestBed.configureTestingModule({
      imports: [RolesComponent, NoopAnimationsModule, AbpModule],
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: RoleServiceProxy, useValue: service },
        { provide: BsModalService, useValue: {} },
        { provide: AppSessionService, useValue: {} }
      ]
    });
    TestBed.createComponent(RolesComponent).componentInstance.delete(role);
  };

  beforeEach(() => {
    service = jasmine.createSpyObj<RoleServiceProxy>('RoleServiceProxy', ['getAll', 'delete']);
    service.getAll.and.returnValue(NEVER);
    success = spyOn(abp.notify, 'success');
    spyOn(abp.message, 'confirm').and.callFake(((_message: string, _title: string, callback: (result: boolean) => void) => callback(true)) as any);
  });

  it('avisa y recarga cuando el rol se elimina', () => {
    service.delete.and.returnValue(of(undefined));
    remove();
    expect(success).toHaveBeenCalledTimes(1);
    expect(service.getAll).toHaveBeenCalled();
  });

  it('no dice que lo eliminó si el servidor no lo confirma', () => {
    // Termina sin respuesta: el aviso no puede depender de que la petición acabe
    service.delete.and.returnValue(EMPTY);
    remove();
    expect(success).not.toHaveBeenCalled();
  });
});
