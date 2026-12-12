import React, { useState, useEffect, useCallback } from 'react';
import * as api from '../services/api';

const Dashboard = ({ user, onLogout }) => {
    const [userData, setUserData] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [activeTab, setActiveTab] = useState('chat');
    const [alert, setAlert] = useState(null);

    const refreshData = useCallback(async () => {
        try {
            const data = await api.getUserData(user);
            setUserData(data);
        } catch (e) {
            console.error("Failed to fetch user data", e);
        }
    }, [user]);

    const refreshMessages = useCallback(async () => {
        try {
            const msgs = await api.getMessages();
            setMessages(msgs);
        } catch (e) {
            console.error("Failed to fetch messages", e);
        }
    }, []);

    useEffect(() => {
        refreshData();
        const interval = setInterval(refreshMessages, 3000);
        return () => clearInterval(interval);
    }, [refreshData, refreshMessages]);

    const handlePostMessage = async (e) => {
        e.preventDefault();
        if (!newMessage) return;
        try {
            await api.postMessage(user, newMessage);
            setNewMessage('');
            refreshMessages();
        } catch (e) { }
    };

    const handleTransfer = async (e) => {
        e.preventDefault();
        const amount = e.target.amount.value;
        const to = e.target.to.value;
        try {
            await api.transferFunds(amount, to);
            setAlert({ type: 'success', msg: `Successfully transferred $${amount} to ${to}` });
            refreshData();
        } catch (e) {
            setAlert({ type: 'error', msg: 'Transfer failed' });
        }
    };

    const handleUpdateEmail = async (e) => {
        e.preventDefault();
        const email = e.target.email.value;
        try {
            await api.updateProfile(email);
            setAlert({ type: 'success', msg: 'Email updated successfully' });
            refreshData();
        } catch (e) {
            setAlert({ type: 'error', msg: 'Update failed' });
        }
    };

    // 🛡️ UI GUARD: Ensure we have data before rendering, but don't block with an annoying sync screen
    if (!userData || typeof userData !== 'object') {
        return <div style={{ padding: '20px', textAlign: 'center' }}>Connecting to Security Feed...</div>;
    }

    const styles = {
        container: { minHeight: '100vh', background: '#f0f2f5', padding: 'clamp(12px, 3vw, 20px)', fontFamily: 'Segoe UI, sans-serif' },
        nav: { background: '#1e3c72', color: 'white', padding: '15px clamp(16px, 3vw, 30px)', borderRadius: '12px', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
        card: { background: 'white', padding: 'clamp(16px, 3vw, 20px)', borderRadius: '12px', overflowWrap: 'anywhere', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
        tag: { padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' },
        message: { padding: '12px', borderBottom: '1px solid #eee', position: 'relative' },
        input: { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '10px', boxSizing: 'border-box' },
        btn: { padding: '10px 20px', background: '#1e3c72', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.nav}>
                <h2 style={{ margin: 0 }}>🛡️ Victim Console</h2>
                <div>
                    <span style={{ marginRight: '20px' }}>Logged in as: <strong>{String(user)}</strong></span>
                    <button onClick={onLogout} style={{ background: 'transparent', border: '1px solid white', color: 'white', padding: '5px 15px', borderRadius: '6px', cursor: 'pointer' }}>Logout</button>
                </div>
            </div>

            <div className="dashboard-grid">
                <div style={styles.card}>
                    <h3 style={{ marginTop: 0, borderBottom: '2px solid #eee', paddingBottom: '10px' }}>💰 Wallet</h3>
                    <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#2ecc71', margin: '20px 0' }}>
                        ${userData.balance || '0.00'}
                    </div>
                    <div style={{ color: '#666', fontSize: '14px' }}>
                        Primary Email:<br />
                        <strong style={{ color: '#333' }}>{userData.email || 'N/A'}</strong>
                    </div>

                    <h3 style={{ marginTop: '40px', borderBottom: '2px solid #eee', paddingBottom: '10px' }}>Security Metrics</h3>
                    <div style={{ marginTop: '10px' }}>
                        <div style={{ marginBottom: '10px' }}>
                            <span style={{ ...styles.tag, background: '#ffeaa7', color: '#d35400' }}>XSS: VULNERABLE</span>
                        </div>
                        <div>
                            <span style={{ ...styles.tag, background: '#fab1a0', color: '#c0392b' }}>CSRF: VULNERABLE</span>
                        </div>
                    </div>
                </div>

                <div style={{ minWidth: 0 }}>
                    <div style={{ marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                        <button onClick={() => setActiveTab('chat')} style={{ ...styles.btn, background: activeTab === 'chat' ? '#1e3c72' : '#ccc' }}>💬 Global Live Feed</button>
                        <button onClick={() => setActiveTab('bank')} style={{ ...styles.btn, background: activeTab === 'bank' ? '#1e3c72' : '#ccc' }}>🏦 Quick Transfer</button>
                        <button onClick={() => setActiveTab('security')} style={{ ...styles.btn, background: activeTab === 'security' ? '#1e3c72' : '#ccc' }}>🔐 Account Security</button>
                    </div>

                    <div style={styles.card}>
                        {activeTab === 'chat' && (
                            <div>
                                <h3 style={{ marginTop: 0 }}>Community Wall (Vulnerable to Stored XSS)</h3>
                                <p style={{ color: '#7f8c8d', fontSize: '14px' }}>Send a message to everyone. Careful: HTML is allowed! 😉</p>

                                <div style={{ height: '300px', overflowY: 'auto', border: '1px solid #eee', padding: '10px', borderRadius: '8px', marginBottom: '20px', background: '#f9f9f9' }}>
                                    {Array.isArray(messages) && messages.map(m => (
                                        <div key={m.id} style={styles.message}>
                                            <strong style={{ color: '#1e3c72' }}>{m.user}:</strong>
                                            <div dangerouslySetInnerHTML={{ __html: String(m.text || '') }} style={{ marginTop: '5px', paddingLeft: '10px' }} />
                                            <div style={{ fontSize: '10px', color: '#999', textAlign: 'right' }}>{m.time ? new Date(m.time).toLocaleTimeString() : 'Unknown'}</div>
                                        </div>
                                    ))}
                                </div>

                                <form onSubmit={handlePostMessage}>
                                    <textarea
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        style={{ ...styles.input, height: '80px', resize: 'none' }}
                                        placeholder="Type a public message..."
                                    />
                                    <button type="submit" style={styles.btn}>Post Message</button>
                                </form>
                            </div>
                        )}

                        {activeTab === 'bank' && (
                            <div>
                                <h3 style={{ marginTop: 0 }}>Unauthorized Action Simulator (CSRF Target)</h3>
                                {alert && <div style={{ padding: '10px', background: alert.type === 'success' ? '#d4edda' : '#f8d7da', borderRadius: '8px', marginBottom: '15px' }}>{alert.msg}</div>}
                                <form onSubmit={handleTransfer}>
                                    <label>Recipient Name</label>
                                    <input name="to" style={styles.input} placeholder="e.g. Walid Chy" />
                                    <label>Amount ($)</label>
                                    <input name="amount" type="number" style={styles.input} placeholder="0.00" />
                                    <button type="submit" style={styles.btn}>Authorize Transfer</button>
                                </form>
                            </div>
                        )}

                        {activeTab === 'security' && (
                            <div>
                                <h3 style={{ marginTop: 0 }}>Update Security Email</h3>
                                <form onSubmit={handleUpdateEmail}>
                                    <label>New Recovery Email</label>
                                    <input name="email" type="email" style={styles.input} placeholder="new@email.com" />
                                    <button type="submit" style={styles.btn}>Save Settings</button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
