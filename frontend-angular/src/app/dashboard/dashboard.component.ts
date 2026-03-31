import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, HttpClientModule, FormsModule],
    template: `
    <div [style]="styles.container">
        <!-- Unified Nav -->
        <div [style]="styles.nav">
            <h2 style="margin: 0;">🛡️ Angular Victim Station</h2>
            <div>
                <span style="margin-right: 20px;">Logged in as: <strong>{{user}}</strong></span>
                <button (click)="logout.emit()" style="background: transparent; border: 1px solid white; color: white; padding: 5px 15px; border-radius: 6px; cursor: pointer;">Logout</button>
            </div>
        </div>

        <div [style]="styles.grid">
            <!-- Asset Summary -->
            <div [style]="styles.card">
                <h3 style="margin-top: 0; border-bottom: 2px solid #eee; padding-bottom: 10px;">📋 Account Status</h3>
                <div *ngIf="userData">
                    <div style="font-size: 32px; font-weight: bold; color: #16a085; margin: 20px 0;">
                        \${{userData.balance}}
                    </div>
                    <div style="color: #666; fontSize: 14px;">
                        Security Alert Email:<br/>
                        <strong style="color: #333;">{{userData.email}}</strong>
                    </div>
                </div>

                <h3 style="margin-top: 40px; border-bottom: 2px solid #eee; padding-bottom: 10px;">Security Health</h3>
                <div style="margin-top: 10px;">
                    <div style="margin-bottom: 10px;">
                        <span [style]="styles.tag" style="background: #fbefcc; color: #d35400;">XSS: PERSISTENT THREAT</span>
                    </div>
                    <div>
                        <span [style]="styles.tag" style="background: #f8d7da; color: #c0392b;">CSRF: UNPROTECTED</span>
                    </div>
                </div>
            </div>

            <!-- Main Interaction Desk -->
            <div [style]="styles.card">
                <div style="margin-bottom: 20px; display: flex; gap: 10px; border-bottom: 2px solid #eee; padding-bottom: 15px;">
                    <button (click)="activeTab = 'chat'" [style.background]="activeTab === 'chat' ? '#16a085' : '#ccc'" [style]="styles.tabBtn">💬 Live Feed</button>
                    <button (click)="activeTab = 'bank'" [style.background]="activeTab === 'bank' ? '#16a085' : '#ccc'" [style]="styles.tabBtn">🏦 Fast-Pay</button>
                    <button (click)="activeTab = 'security'" [style.background]="activeTab === 'security' ? '#16a085' : '#ccc'" [style]="styles.tabBtn">🔐 Identity</button>
                </div>

                <div *ngIf="activeTab === 'chat'">
                    <h3 style="margin-top: 0;">Global Activity (Vulnerable to Stored XSS)</h3>
                    <div [style]="styles.messageBox">
                        <div *ngFor="let m of messages" style="padding: 10px; border-bottom: 1px solid #eee;">
                            <strong style="color: #16a085;">{{m.user}}:</strong>
                            <!-- SECURITY VULNERABILITY: Stored XSS using bypassSecurityTrustHtml -->
                            <div [innerHTML]="sanitize(m.text)" style="margin-top: 5px; padding-left: 10px;"></div>
                            <div style="font-size: 10px; color: #999; text-align: right;">{{m.time | date:'shortTime'}}</div>
                        </div>
                    </div>
                    <form (submit)="postMessage()">
                        <textarea name="newMsg" [(ngModel)]="newMessage" style="width: 100%; height: 80px; padding: 10px; border: 1px solid #ddd; border-radius: 8px; resize: none;" placeholder="Post to global feed..."></textarea>
                        <button type="submit" [style]="styles.actionBtn">Push Message</button>
                    </form>
                </div>

                <div *ngIf="activeTab === 'bank'">
                    <h3>One-Click Fund Transfer (CSRF Vulnerable)</h3>
                    <form #transferForm="ngForm" (submit)="handleTransfer(transferForm.value)">
                        <input name="to" ngModel style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #ddd; border-radius: 8px;" placeholder="Target Account Name" />
                        <input name="amount" ngModel type="number" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #ddd; border-radius: 8px;" placeholder="Transfer Amount ($)" />
                        <button type="submit" [style]="styles.actionBtn">Execute Transfer</button>
                    </form>
                </div>

                <div *ngIf="activeTab === 'security'">
                    <h3>Account Security Settings</h3>
                    <form #emailForm="ngForm" (submit)="updateEmail(emailForm.value)">
                        <input name="email" ngModel type="email" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #ddd; border-radius: 8px;" placeholder="Enter new recovery email" />
                        <button type="submit" [style]="styles.actionBtn">Confirm Update</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
    `
})
export class DashboardComponent implements OnInit {
    @Input() user: string = '';
    @Output() logout = new EventEmitter<void>();

    userData: any;
    messages: any[] = [];
    newMessage: string = '';
    activeTab: string = 'chat';

    constructor(private sanitizer: DomSanitizer, private http: HttpClient) { }

    ngOnInit() {
        this.fetchUser();
        this.fetchMessages();
        setInterval(() => this.fetchMessages(), 3000);
    }

    sanitize(html: string): SafeHtml {
        return this.sanitizer.bypassSecurityTrustHtml(html);
    }

    fetchUser() {
        this.http.get<any>(`http://localhost:5000/api/user/${this.user}`)
            .subscribe(data => this.userData = data);
    }

    fetchMessages() {
        this.http.get<any[]>('http://localhost:5000/api/messages')
            .subscribe(data => this.messages = data);
    }

    postMessage() {
        if (!this.newMessage) return;
        this.http.post('http://localhost:5000/api/messages', { user: this.user, text: this.newMessage })
            .subscribe(() => { this.newMessage = ''; this.fetchMessages(); });
    }

    handleTransfer(val: any) {
        this.http.post('http://localhost:5000/api/transfer', val, { withCredentials: true })
            .subscribe(() => this.fetchUser());
    }

    updateEmail(val: any) {
        this.http.post('http://localhost:5000/api/update-profile', val, { withCredentials: true })
            .subscribe(() => this.fetchUser());
    }

    styles: any = {
        container: { minHeight: '100vh', background: '#f8fafc', padding: '20px', fontFamily: 'Segoe UI, sans-serif' },
        nav: { background: '#10b981', color: 'white', padding: '15px 30px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
        grid: { display: 'grid', gridTemplateColumns: 'minmax(250px, 300px) 1fr', gap: '20px' },
        card: { background: 'white', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' },
        tag: { padding: '5px 12px', borderRadius: '15px', fontSize: '11px', fontWeight: 'bold' },
        tabBtn: { padding: '8px 16px', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' },
        messageBox: { height: '300px', overflowY: 'auto', background: '#f1f5f9', borderRadius: '10px', padding: '15px', marginBottom: '20px' },
        actionBtn: { padding: '10px 20px', background: '#059669', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }
    };
}
