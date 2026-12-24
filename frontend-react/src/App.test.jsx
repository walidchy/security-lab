import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import * as api from './services/api';

vi.mock('./services/api');

beforeEach(() => localStorage.clear());
afterEach(cleanup);

async function signIn() {
  render(<App />);
  await userEvent.type(screen.getByLabelText('Username'), 'student');
  await userEvent.type(screen.getByLabelText('Password'), 'a fictional password');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

test('the signed-out screen has labelled, empty fields and masks the password', async () => {
  render(<App />);
  expect(screen.getByLabelText('Username').value).toBe('');
  const password = screen.getByLabelText('Password');
  expect([password.type, password.value]).toEqual(['password', '']);
  await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(password.type).toBe('text');
});

test('a wrong password and a missing service have their own message', async () => {
  api.login.mockRejectedValueOnce({ response: { status: 401 } });
  await signIn();
  expect((await screen.findByRole('alert')).textContent).toContain('password is wrong');
  api.login.mockRejectedValueOnce(new Error('Network Error'));
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect((await screen.findByText(/does not answer/)).getAttribute('role')).toBe('alert');
});

test('signing in opens the account and signing out closes it', async () => {
  api.login.mockResolvedValue({ user: { username: 'student' } });
  api.getUserData.mockResolvedValue({ balance: 5000, email: 'student@example.com' });
  api.getMessages.mockResolvedValue([{ id: 1, user: 'teacher', text: 'Welcome', time: '2026-01-05T09:00:00Z' }]);
  await signIn();
  expect(await screen.findByText('$5000')).toBeTruthy();
  expect(await screen.findByText('Welcome')).toBeTruthy();
  expect(api.login).toHaveBeenLastCalledWith('student', 'a fictional password');
  await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  expect(screen.getByLabelText('Username')).toBeTruthy();
});
