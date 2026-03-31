import { Component, EventEmitter, Output } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  template: `
    <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #00b09b 0%, #96c93d 100%); font-family: Segoe UI, sans-serif;">
      <div style="background: white; padding: 40px; borderRadius: 20px; boxShadow: 0 10px 30px rgba(0,0,0,0.2); width: 100%; maxWidth: 400px;">
        <h2 style="text-align: center; color: #00b09b; margin-bottom: 30px;">Angular Victim App</h2>
        <form (submit)="handleLogin()">
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: bold; color: #2ecc71;">Username</label>
            <input name="username" [(ngModel)]="username" style="width: 100%; padding: 12px; border: 2px solid #ddd; border-radius: 8px; box-sizing: border-box;" />
          </div>
          <div style="margin-bottom: 25px;">
            <label style="display: block; margin-bottom: 8px; font-weight: bold; color: #2ecc71;">Password</label>
            <input name="password" type="password" [(ngModel)]="password" style="width: 100%; padding: 12px; border: 2px solid #ddd; border-radius: 8px; box-sizing: border-box;" />
          </div>
          <button type="submit" style="width: 100%; padding: 12px; background: #00b09b; color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer;">Sign In</button>
          <p *ngIf="error" style="color: red; margin-top: 15px; text-align: center;">{{error}}</p>
        </form>
      </div>
    </div>
  `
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
