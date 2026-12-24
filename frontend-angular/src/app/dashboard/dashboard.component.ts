import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

interface Account { balance: string; email: string }
interface Message { id: number; user: string; text: string; time: string }

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe],
  template: `
    <header class="bar">
      <strong><img src="mark.svg" alt="">Security Lab, Angular client</strong>
      <p>Signed in as {{ user() }} <button (click)="logout.emit()">Sign out</button></p>
    </header>
    <main class="account">
      @if (notice(); as note) {
        <p class="note {{ note.kind }}" role="status">{{ note.text }}</p>
      }
      <section class="sheet" aria-labelledby="balance">
        <h1 id="balance">Your account</h1>
        <p class="amount">{{ account() ? '$' + account()?.balance : '…' }}</p>
        <p class="email">{{ account()?.email }}</p>
        <form (submit)="send($event, 'transfer', 'The transfer is done.')">
          <h2>Send money</h2>
          <a class="pen" [href]="review + '#other-origins'">Findings 05 and 11</a>
          <div class="pair">
            <div><label for="to">Recipient</label><input id="to" name="to" required></div>
            <div><label for="amount">Amount in dollars</label><input id="amount" name="amount" type="number" step="0.01" required></div>
          </div>
          <button>Send</button>
        </form>
        <form (submit)="send($event, 'update-profile', 'The new address is saved.')">
          <h2>Change your email address</h2>
          <div><label for="email">New address</label><input id="email" name="email" type="email" required></div>
          <button>Save</button>
        </form>
      </section>
      <section class="sheet" aria-labelledby="board">
        <h2 id="board">Messages for everyone</h2>
        <a class="pen" [href]="review + '#messages'">Finding 02</a>
        <ul class="messages">
          @for (message of messages(); track message.id) {
            <li>
              <p><strong>{{ message.user }}</strong><time>{{ message.time | date: 'mediumTime' }}</time></p>
              <div [innerHTML]="sanitize(message.text)"></div>
            </li>
          }
        </ul>
        <form (submit)="post($event, text)">
          <div><label for="message">Your message</label><textarea id="message" rows="2" #text></textarea></div>
          <button>Post</button>
        </form>
      </section>
    </main>
  `,
})
export class DashboardComponent implements OnInit {
  readonly user = input.required<string>();
  readonly logout = output<void>();
  protected readonly review = 'https://walidchyboub.com/demos/security-lab/';
  protected readonly account = signal<Account | null>(null);
  protected readonly messages = signal<Message[]>([]);
  protected readonly notice = signal<{ kind: string; text: string } | null>(null);
  private readonly api = 'http://localhost:5000/api/';
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyed = inject(DestroyRef);

  ngOnInit() {
    this.load();
    this.loadMessages();
    const timer = setInterval(() => this.loadMessages(), 3000);
    this.destroyed.onDestroy(() => clearInterval(timer));
  }

  protected sanitize(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  protected send(event: Event, path: string, done: string) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    this.http.post(this.api + path, Object.fromEntries(new FormData(form)), { withCredentials: true }).subscribe({
      next: () => {
        this.notice.set({ kind: 'done', text: done });
        form.reset();
        this.load();
      },
      error: () => this.notice.set({ kind: 'error', text: 'The lab service refused this request.' }),
    });
  }

  protected post(event: Event, field: HTMLTextAreaElement) {
    event.preventDefault();
    if (!field.value) return;
    this.http.post(this.api + 'messages', { user: this.user(), text: field.value }).subscribe(() => {
      field.value = '';
      this.loadMessages();
    });
  }

  private load() {
    this.http.get<Account>(this.api + 'user/' + this.user()).subscribe({
      next: account => this.account.set(account),
      error: () => this.notice.set({ kind: 'error', text: 'The lab service does not answer on port 5000. Start it and reload the page.' }),
    });
  }

  private loadMessages() {
    this.http.get<Message[]>(this.api + 'messages').subscribe({ next: messages => this.messages.set(messages), error: () => undefined });
  }
}
