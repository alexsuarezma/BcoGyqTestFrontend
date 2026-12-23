import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { enableProdMode } from '@angular/core';
import { environment } from './environments/environment';
import { RootModule } from './root.module';
import { setTheme } from 'ngx-bootstrap/utils';

import 'moment/min/locales.min';
import 'moment-timezone';

if (environment.production) {
    enableProdMode();
}

// Metronic 8 corre sobre Bootstrap 5: ngx-bootstrap debe generar markup de BS5 (modales, tabs, dropdowns)
setTheme('bs5');

platformBrowserDynamic().bootstrapModule(RootModule, { ngZone: 'noop' });
