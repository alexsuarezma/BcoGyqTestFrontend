import { NgModule } from '@angular/core';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { DsBrandMarkComponent } from '@shared/design-system/brand-mark/ds-brand-mark.component';
import { LocalizePipe } from '@shared/pipes/localize.pipe';
// layout
import { HeaderComponent } from './layout/header.component';
import { FooterComponent } from './layout/footer.component';
import { SidebarComponent } from './layout/sidebar.component';
import { SidebarMenuComponent } from './layout/sidebar-menu.component';

@NgModule({
    declarations: [
        AppComponent,
        // layout
        HeaderComponent,
        FooterComponent,
        SidebarComponent,
        SidebarMenuComponent
    ],
    imports: [
        AppRoutingModule,
        DsBrandMarkComponent,
        LocalizePipe
    ]
})
export class AppModule {}
