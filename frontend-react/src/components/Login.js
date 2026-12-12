import React, { useState, useEffect } from 'react';
import { login } from '../services/api';

const Login = ({ onLogin }) => {
    const [username, setUsername] = useState('walid');
    const [password, setPassword] = useState('walid');
    const [error, setError] = useState(null);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const preload = params.get('u');
        if (preload) {
            setUsername(preload);
            setPassword('any_password');
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            const res = await login(username, password);
            if (res.success && res.user && res.user.username) {
                // FORCE use of backend username to avoid payload contamination
                onLogin(String(res.user.username));
            } else {
                setError('Login succeeded but user data is missing (Check server console).');
            }
        } catch (err) {
            setError('Invalid credentials.');
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            boxSizing: 'border-box',
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
            fontFamily: 'Segoe UI, sans-serif'
        }}>
            <div style={{
                background: 'white',
                boxSizing: 'border-box',
                padding: 'clamp(20px, 6vw, 40px)',
                borderRadius: '20px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                width: '100%',
                maxWidth: '400px'
            }}>
                <h2 style={{ textAlign: 'center', color: '#1e3c72', marginBottom: '30px' }}>React Victim App</h2>
                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '20px' }}>
                        <label htmlFor="username" style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#425aab' }}>Username</label>
                        <input
                            type="text"
                            id="username"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            style={{ width: '100%', padding: '12px', border: '2px solid #ddd', borderRadius: '8px', boxSizing: 'border-box' }}
                        />
                    </div>
                    <div style={{ marginBottom: '25px' }}>
                        <label htmlFor="password" style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#425aab' }}>Password</label>
                        <input
                            type="password"
                            id="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={{ width: '100%', padding: '12px', border: '2px solid #ddd', borderRadius: '8px', boxSizing: 'border-box' }}
                        />
                    </div>
                    <button type="submit" style={{
                        width: '100%',
                        padding: '12px',
                        background: '#2a5298',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                    }}>Sign In</button>
                    {error && <p role="alert" style={{ color: '#b91c1c', marginTop: '15px', textAlign: 'center' }}>{error}</p>}
                </form>
            </div>
        </div>
    );
};

export default Login;
