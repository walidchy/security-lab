import { useState } from 'react';
import Dashboard from './components/Dashboard';
import Login from './components/Login';

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem('user'));

  const signIn = username => {
    localStorage.setItem('user', username);
    setUser(username);
  };
  const signOut = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  return user ? <Dashboard user={user} onLogout={signOut} /> : <Login onLogin={signIn} />;
}
