import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';

@Component({
  selector: 'app-login',
  template: `
    <main class="desk">
      <form class="sheet" (submit)="submit($event, username.value, password.value)">
        <p class="print"><span>Security Lab</span><span>Angular client</span></p>
        <h1>Sign in</h1>
        <p>Vulnerable on purpose. Use it on your own computer, with fictional data.</p>
        <div>
          <label for="username">Username</label>
          <input id="username" autocomplete="username" autocapitalize="none" required #username>
        </div>
        <div>
          <label for="password">Password</label>
          <div class="secret">
            <input id="password" [type]="visible() ? 'text' : 'password'" autocomplete="current-password" required #password>
            <button type="button" [attr.aria-pressed]="visible()" aria-label="Show password" (click)="visible.set(!visible())">{{ visible() ? 'Hide' : 'Show' }}</button>
          </div>
        </div>
        @if (error()) {
          <p class="note error" role="alert">{{ error() }}</p>
        }
        <button [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
      </form>
    </main>
  `,
})
export class LoginComponent {
  readonly loginSuccess = output<string>();
  protected readonly visible = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  private readonly http = inject(HttpClient);

  protected submit(event: Event, username: string, password: string) {
    event.preventDefault();
    this.error.set('');
    this.busy.set(true);
    this.http.post<{ user: { username: string } }>('http://localhost:5000/api/login', { username, password }, { withCredentials: true }).subscribe({
      next: ({ user }) => this.loginSuccess.emit(user.username),
      error: (problem: HttpErrorResponse) => {
        this.error.set(problem.status === 401
          ? 'The username or the password is wrong.'
          : 'The lab service does not answer on port 5000. Start it and try again.');
        this.busy.set(false);
      },
    });
  }
}
