import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  it('starts signed out and masks the password', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('app-login')).not.toBeNull();
    expect(root.querySelector('app-dashboard')).toBeNull();
    await fixture.whenStable();
    expect(root.querySelector<HTMLInputElement>('#username')?.value).toBe('');
    expect(root.querySelector<HTMLInputElement>('#password')?.value).toBe('');
    expect(root.querySelector<HTMLInputElement>('#password')?.type).toBe('password');
  });
});
