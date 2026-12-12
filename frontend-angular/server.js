const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3002;

app.use(express.json());
app.use(cors({
    origin: (origin, callback) => callback(null, true),
    credentials: true
}));

const state = {
    users: {
        'walid': { username: 'walid', password: 'walid', email: 'walid@angular.com', balance: 5000 }
    },
    messages: [
        { id: 1, user: 'Admin', text: 'Angular Live Feed is Active', time: new Date().toISOString() }
    ]
};

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (state.users[username] && state.users[username].password === password) {
        res.json({ success: true, user: state.users[username] });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

app.post('/api/messages', (req, res) => {
    const { user, text } = req.body;
    const msg = { id: state.messages.length + 1, user, text, time: new Date().toISOString() };
    state.messages.push(msg);
    res.json(msg);
});

app.get('/api/messages', (req, res) => res.json(state.messages));

app.post('/api/update-profile', (req, res) => {
    state.users['walid'].email = req.body.email;
    res.json({ message: 'Profile updated', email: state.users['walid'].email });
});

app.post('/api/transfer', (req, res) => {
    const { amount, to } = req.body;
    state.users['walid'].balance -= parseInt(amount);
    console.log(`[ATTACK SUCCESS] $${amount} transferred to ${to}`);
    res.json({ message: 'Transfer complete', balance: state.users['walid'].balance });
});

app.get('/api/user/:username', (req, res) => res.json(state.users[req.params.username] || {}));

app.post('/api/reset', (req, res) => {
    state.messages = [{ id: 1, user: 'Admin', text: 'Angular Live Feed Reset', time: new Date().toISOString() }];
    state.users['walid'] = { username: 'walid', password: 'walid', email: 'walid@angular.com', balance: 5000 };
    console.log('[SYSTEM] Database Reset triggered');
    res.json({ success: true, message: 'System state reset' });
});

app.listen(PORT, '127.0.0.1', () => console.log(`Victim Angular Backend: http://127.0.0.1:${PORT}`));
