import { useCallback, useEffect, useState } from 'react';
import * as api from '../services/api';

const review = 'https://walidchyboub.com/demos/security-lab/';

export default function Dashboard({ user, onLogout }) {
  const [account, setAccount] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    try {
      setAccount(await api.getUserData(user));
    } catch {
      setNotice({ kind: 'error', text: 'The lab service does not answer on port 5000. Start it and reload the page.' });
    }
  }, [user]);
  const loadMessages = useCallback(() => api.getMessages().then(setMessages, () => {}), []);

  useEffect(() => {
    load();
    loadMessages();
    const timer = setInterval(loadMessages, 3000);
    return () => clearInterval(timer);
  }, [load, loadMessages]);

  // Send a form, say how it went and show the new state.
  const send = async (event, request, done) => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await request(Object.fromEntries(new FormData(form)));
      setNotice({ kind: 'done', text: done });
      form.reset();
      await load();
    } catch {
      setNotice({ kind: 'error', text: 'The lab service refused this request.' });
    }
  };
  const post = async event => {
    event.preventDefault();
    if (!text) return;
    await api.postMessage(user, text);
    setText('');
    loadMessages();
  };

  return (
    <>
      <header className="bar">
        <strong><img src="/mark.svg" alt="" />Security Lab, React client</strong>
        <p>Signed in as {user} <button onClick={onLogout}>Sign out</button></p>
      </header>
      <main className="account">
        {notice && <p className={`note ${notice.kind}`} role="status">{notice.text}</p>}
        <section className="sheet" aria-labelledby="balance">
          <h1 id="balance">Your account</h1>
          <p className="amount">{account ? `$${account.balance}` : '…'}</p>
          <p className="email">{account?.email}</p>
          <form onSubmit={event => send(event, ({ amount, to }) => api.transferFunds(amount, to), 'The transfer is done.')}>
            <h2>Send money</h2>
            <a className="pen" href={`${review}#other-origins`}>Findings 05 and 11</a>
            <div className="pair">
              <div><label htmlFor="to">Recipient</label><input id="to" name="to" required /></div>
              <div><label htmlFor="amount">Amount in dollars</label><input id="amount" name="amount" type="number" step="0.01" required /></div>
            </div>
            <button>Send</button>
          </form>
          <form onSubmit={event => send(event, ({ email }) => api.updateProfile(email), 'The new address is saved.')}>
            <h2>Change your email address</h2>
            <div><label htmlFor="email">New address</label><input id="email" name="email" type="email" required /></div>
            <button>Save</button>
          </form>
        </section>
        <section className="sheet" aria-labelledby="board">
          <h2 id="board">Messages for everyone</h2>
          <a className="pen" href={`${review}#messages`}>Finding 02</a>
          <ul className="messages">
            {messages.map(message => (
              <li key={message.id}>
                <p><strong>{message.user}</strong><time>{new Date(message.time).toLocaleTimeString()}</time></p>
                <div dangerouslySetInnerHTML={{ __html: message.text }} />
              </li>
            ))}
          </ul>
          <form onSubmit={post}>
            <div><label htmlFor="message">Your message</label><textarea id="message" rows="2" value={text} onChange={event => setText(event.target.value)} /></div>
            <button>Post</button>
          </form>
        </section>
      </main>
    </>
  );
}
