import { render, screen } from '@testing-library/react';
import App from './App';

test('the signed-out screen has labelled fields and masks the password', () => {
  render(<App />);
  expect(screen.getByLabelText('Username')).toHaveValue('');
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  expect(screen.getByLabelText('Password')).toHaveValue('');
});
