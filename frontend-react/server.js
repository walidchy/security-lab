const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

// Middleware
app.use(express.json());
app.use(cors({
    origin: (origin, callback) => callback(null, true),
    credentials: true
}));

// In-memory DB
const state = {
    users: {
        'walid': { username: 'walid', password: 'walid', email: 'walid@demo.com', balance: 5000 }
    },
    messages: [
        { id: 1, user: 'System', text: 'Welcome to the Global Chat!', time: new Date().toISOString() }
    ],
    logs: []
};

// Logging
app.use((req, res, next) => {
    console.log(`[REACT-BACKEND] ${req.method} ${req.url}`);
    next();
});

// Auth
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (state.users[username] && state.users[username].password === password) {
        res.json({ success: true, user: state.users[username] });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

/**
 * XSS VECTOR: Public Messages
 * Vulnerable: Stores and returns raw HTML
 */
app.post('/api/messages', (req, res) => {
    const { user, text } = req.body;
    const newMessage = {
        id: state.messages.length + 1,
        user: user || 'Anonymous',
        text: text, // VULNERABLE: No sanitization
        time: new Date().toISOString()
    };
    state.messages.push(newMessage);
    res.json(newMessage);
});

app.get('/api/messages', (req, res) => {
    res.json(state.messages); // VULNERABLE: Returns unsanitized strings
});

/**
 * CSRF VECTOR: Account Updates
 * Vulnerable: No CSRF tokens, relies on cookies (implicitly via credentials: include)
 */
app.post('/api/update-profile', (req, res) => {
    const { email } = req.body;
    // In a real app, we'd check session here
    state.users['walid'].email = email;
    console.log(`[ATTACK SUCCESS] Email changed to: ${email}`);
    res.json({ message: 'Profile updated', email });
});

app.post('/api/transfer', (req, res) => {
    const { amount, to } = req.body;
    state.users['walid'].balance -= parseInt(amount);
    console.log(`[ATTACK SUCCESS] $${amount} transferred to ${to}`);
    res.json({ message: 'Transfer complete', balance: state.users['walid'].balance });
});

// Reset Data (for testing cleanup)
app.post('/api/reset', (req, res) => {
    state.messages = [{ id: 1, user: 'System', text: 'React Global Chat Reset', time: new Date().toISOString() }];
    state.users['walid'] = { username: 'walid', password: 'walid', email: 'walid@react.com', balance: 5000 };
    console.log('[SYSTEM] Database Reset triggered');
    res.json({ success: true, message: 'System state reset' });
});

app.listen(PORT, '127.0.0.1', () => console.log(`Victim React Backend: http://127.0.0.1:${PORT}`));
