import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoginComponent } from './login/login.component';
import { DashboardComponent } from './dashboard/dashboard.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, LoginComponent, DashboardComponent],
  template: `
    <app-login *ngIf="!user" (loginSuccess)="handleLogin($event)"></app-login>
    <app-dashboard *ngIf="user" [user]="user" (logout)="handleLogout()"></app-dashboard>
  `,
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'angular-app';
  user: string | null = null;

  handleLogin(username: string) {
    this.user = username;
  }

  handleLogout() {
    this.user = null;
  }
}
