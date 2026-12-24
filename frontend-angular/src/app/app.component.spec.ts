import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

const api = 'http://localhost:5000/api/';
let fixture: ComponentFixture<AppComponent>;
let server: HttpTestingController;
let page: HTMLElement;

const field = (id: string) => page.querySelector<HTMLInputElement>('#' + id)!;
const button = (label: string) => [...page.querySelectorAll('button')].find(item => (item.ariaLabel ?? item.textContent).trim() === label)!;

beforeEach(async () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  fixture = TestBed.createComponent(AppComponent);
  server = TestBed.inject(HttpTestingController);
  page = fixture.nativeElement;
  await fixture.whenStable();
});
afterEach(() => server.verify());

async function signIn() {
  field('username').value = 'student';
  field('password').value = 'a fictional password';
  button('Sign in').click();
  await fixture.whenStable();
  return server.expectOne(api + 'login');
}

it('starts with labelled, empty fields and masks the password', async () => {
  expect([...page.querySelectorAll('label')].map(label => [label.textContent, label.htmlFor])).toEqual([['Username', 'username'], ['Password', 'password']]);
  expect([field('username').value, field('password').value, field('password').type]).toEqual(['', '', 'password']);
  button('Show password').click();
  await fixture.whenStable();
  expect(field('password').type).toBe('text');
});

it('explains a wrong password and a missing service', async () => {
  (await signIn()).flush({}, { status: 401, statusText: 'Unauthorized' });
  await fixture.whenStable();
  expect(page.querySelector('[role=alert]')?.textContent).toContain('password is wrong');
  (await signIn()).error(new ProgressEvent('error'));
  await fixture.whenStable();
  expect(page.querySelector('[role=alert]')?.textContent).toContain('does not answer');
});

it('opens the account after sign-in and closes it again', async () => {
  const request = await signIn();
  expect(request.request.body).toEqual({ username: 'student', password: 'a fictional password' });
  request.flush({ user: { username: 'student' } });
  await fixture.whenStable();
  server.expectOne(api + 'user/student').flush({ balance: '5000.00', email: 'student@example.com' });
  server.expectOne(api + 'messages').flush([{ id: 1, user: 'teacher', text: 'Welcome', time: '2026-01-05T09:00:00Z' }]);
  await fixture.whenStable();
  expect(page.querySelector('.amount')?.textContent).toBe('$5000.00');
  expect(page.querySelector('.messages')?.textContent).toContain('Welcome');
  button('Sign out').click();
  await fixture.whenStable();
  expect(field('username')).toBeTruthy();
});
