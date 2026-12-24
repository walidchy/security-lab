import { Component, signal } from '@angular/core';
import { DashboardComponent } from './dashboard/dashboard.component';
import { LoginComponent } from './login/login.component';

@Component({
  selector: 'app-root',
  imports: [LoginComponent, DashboardComponent],
  template: `
    @if (user(); as name) {
      <app-dashboard [user]="name" (logout)="user.set('')" />
    } @else {
      <app-login (loginSuccess)="user.set($event)" />
    }
  `,
})
export class AppComponent {
  protected readonly user = signal('');
}
