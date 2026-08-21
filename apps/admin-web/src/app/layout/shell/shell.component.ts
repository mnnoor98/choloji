import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <div class="layout-container">
      <app-sidebar />
      <div class="main-content">
        <app-topbar />
        <main class="page-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellComponent {}
