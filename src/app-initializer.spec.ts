import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserLocation } from '@shared/auth/browser-location';
import { AppInitializer } from './app-initializer';

describe('AppInitializer', () => {
  let notice: HTMLElement;
  let location: jasmine.SpyObj<BrowserLocation>;

  beforeEach(() => {
    notice = document.createElement('div');
    notice.id = 'app-load-error';
    notice.hidden = true;
    notice.appendChild(document.createElement('button'));
    document.body.appendChild(notice);
    location = jasmine.createSpyObj<BrowserLocation>('BrowserLocation', ['reload']);
    spyOn(abp.ui, 'setBusy');
    spyOn(abp.ui, 'clearBusy');
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BrowserLocation, useValue: location }
      ]
    });
  });

  afterEach(() => notice.remove());

  it('si no carga la configuración muestra el aviso y "Reintentar" recarga', () => {
    let finished = false;
    TestBed.inject(AppInitializer).init()().then(() => (finished = true));

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.includes('appconfig'))
      .flush(null, { status: 500, statusText: 'Error' });

    expect(notice.hidden).toBeFalse();
    expect(abp.ui.clearBusy).toHaveBeenCalled();
    expect(finished).toBeFalse();
    notice.querySelector('button')!.click();
    expect(location.reload).toHaveBeenCalled();
  });
});
