import { Component, EventEmitter, Output } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  template: `
    <main class="login-page">
      <section class="login-card" aria-label="Angular sign in">
        <h2 style="text-align: center; color: #00b09b; margin-bottom: 30px;">Angular Victim App</h2>
        <form (submit)="handleLogin()">
          <div style="margin-bottom: 20px;">
            <label for="username">Username</label>
            <input id="username" name="username" autocomplete="username" [(ngModel)]="username" />
          </div>
          <div style="margin-bottom: 25px;">
            <label for="password">Password</label>
            <input id="password" name="password" type="password" autocomplete="current-password" [(ngModel)]="password" />
          </div>
          <button type="submit" style="width: 100%; padding: 12px; background: #00b09b; color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer;">Sign In</button>
          <p *ngIf="error" role="alert" style="color: #b91c1c; margin-top: 15px; text-align: center;">{{error}}</p>
        </form>
      </section>
    </main>
  `,
  styleUrl: './login.component.css',
})
export class LoginComponent {
  username = 'walid';
  password = 'walid';
  error: string | null = null;
  @Output() loginSuccess = new EventEmitter<string>();

  constructor(private http: HttpClient) { }

  handleLogin() {
    this.http.post<any>('http://localhost:5000/api/login', {
      username: this.username,
      password: this.password,
    }, { withCredentials: true }).subscribe({
      next: (res) => { if (res.success) this.loginSuccess.emit(res.user.username); },
      error: () => { this.error = 'Invalid credentials'; }
    });
  }
}
