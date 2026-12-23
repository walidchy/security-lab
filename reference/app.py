"""Petty Cash, the lab's small service written safely. The review in ../review explains each protection."""
import os
import secrets
import sqlite3
from decimal import Decimal, InvalidOperation
from functools import wraps
from pathlib import Path

import click
from flask import Flask, current_app, flash, g, redirect, render_template, request, session, url_for
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_wtf.csrf import CSRFProtect
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

LARGEST_TRANSFER = 100_000  # In cents.


def create_app(**settings):
    app = Flask(__name__)
    app.config.update(
        # Without a key in the environment, each start creates a new one and signs everybody out.
        SECRET_KEY=os.environ.get('SECRET_KEY') or secrets.token_hex(32),
        SESSION_COOKIE_NAME='__Host-session',
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SECURE=True,
        SESSION_COOKIE_SAMESITE='Strict',
        MAX_CONTENT_LENGTH=16 * 1024,
        DATABASE=str(Path(app.instance_path) / 'petty-cash.db'),
    )
    app.config.update(settings)
    CSRFProtect(app)
    limiter = Limiter(get_remote_address, app=app, default_limits=['120 per minute'], storage_uri='memory://')
    # Hashing this one for unknown names keeps both answers equally slow.
    app.extensions['unknown'] = generate_password_hash(secrets.token_hex(16))

    @app.teardown_appcontext
    def close(_error):
        if 'db' in g:
            g.pop('db').close()

    @app.after_request
    def protect(response):
        response.headers['Content-Security-Policy'] = (
            "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; "
            "form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
        )
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['Referrer-Policy'] = 'same-origin'
        if request.endpoint != 'static':
            response.headers['Cache-Control'] = 'no-store'
        return response

    @app.errorhandler(HTTPException)
    def refuse(error):
        return render_template('error.html', code=error.code), error.code

    @app.errorhandler(Exception)
    def fail(error):
        app.logger.exception('Request failed', exc_info=error)
        return render_template('error.html', code=500), 500

    @app.get('/')
    def home():
        return redirect(url_for('account' if member() else 'sign_in'))

    @app.route('/sign-in', methods=['GET', 'POST'])
    @limiter.limit('5 per minute', methods=['POST'])
    def sign_in():
        if request.method != 'POST':
            return render_template('sign-in.html')
        name, password = request.form.get('name', ''), request.form.get('password', '')
        user = database().execute('SELECT id, password FROM users WHERE name = ?', (name,)).fetchone()
        stored = user['password'] if user else app.extensions['unknown']
        if not check_password_hash(stored, password) or not user:
            return render_template('sign-in.html', name=name, error='The name or the password is wrong.'), 401
        session.clear()
        session['user'] = user['id']
        return redirect(url_for('account'))

    @app.post('/sign-out')
    def sign_out():
        session.clear()
        return redirect(url_for('sign_in'))

    @app.get('/account')
    @members_only
    def account():
        db = database()
        return render_template(
            'account.html',
            others=db.execute('SELECT name FROM users WHERE id != ? ORDER BY name', (g.user['id'],)).fetchall(),
            transfers=db.execute(
                'SELECT amount, sent, payer.name AS payer, payee.name AS payee, payer = ? AS outgoing FROM transfers '
                'JOIN users AS payer ON payer.id = payer JOIN users AS payee ON payee.id = payee '
                'WHERE ? IN (payer, payee) ORDER BY transfers.id DESC LIMIT 5',
                (g.user['id'], g.user['id']),
            ).fetchall(),
            messages=db.execute(
                'SELECT name, text, sent FROM messages JOIN users ON users.id = author ORDER BY messages.id DESC LIMIT 20'
            ).fetchall(),
        )

    @app.post('/transfers')
    @members_only
    def transfer():
        db = database()
        amount = cents(request.form.get('amount', ''))
        payee = db.execute('SELECT id, name FROM users WHERE name = ?', (request.form.get('to', ''),)).fetchone()
        if not amount:
            return answer('Enter an amount between 0.01 and 1,000.00 MAD.', 'error')
        if not payee or payee['id'] == g.user['id']:
            return answer('Choose another member.', 'error')
        with db:
            paid = db.execute(
                'UPDATE users SET balance = balance - ? WHERE id = ? AND balance >= ?', (amount, g.user['id'], amount)
            ).rowcount
            if paid:
                db.execute('UPDATE users SET balance = balance + ? WHERE id = ?', (amount, payee['id']))
                db.execute('INSERT INTO transfers (payer, payee, amount) VALUES (?, ?, ?)', (g.user['id'], payee['id'], amount))
        if not paid:
            return answer('Your balance is too low.', 'error')
        return answer(f'{money(amount)} sent to {payee["name"]}.')

    @app.post('/messages')
    @members_only
    def message():
        text = request.form.get('text', '').strip()
        if not 0 < len(text) <= 280:
            return answer('Write between 1 and 280 characters.', 'error')
        with database() as db:
            db.execute('INSERT INTO messages (author, text) VALUES (?, ?)', (g.user['id'], text))
        return answer('Your note is on the board.')

    @app.cli.command('demo')
    def demo():
        """Start again with three fictional members and print their new passwords."""
        with database() as db:
            db.executescript((Path(app.root_path) / 'schema.sql').read_text())
            for name, balance in (('amina', 84_000), ('walid', 126_550), ('yassine', 39_900)):
                password = secrets.token_urlsafe(9)
                add_member(db, name, password, balance)
                click.echo(f'{name:8} {password}')

    app.jinja_env.filters['money'] = money
    return app


def database():
    if 'db' not in g:
        path = Path(current_app.config['DATABASE'])
        path.parent.mkdir(parents=True, exist_ok=True)
        g.db = sqlite3.connect(path)
        g.db.row_factory = sqlite3.Row
        g.db.execute('PRAGMA foreign_keys = ON')
    return g.db


def add_member(db, name, password, balance=0):
    hashed = generate_password_hash(password)
    db.execute('INSERT INTO users (name, password, balance) VALUES (?, ?, ?)', (name, hashed, balance))


def member():
    """The signed-in member without the password, or None."""
    return database().execute('SELECT id, name, balance FROM users WHERE id = ?', (session.get('user'),)).fetchone()


def members_only(view):
    @wraps(view)
    def guarded(*args, **kwargs):
        g.user = member()
        if not g.user:
            return redirect(url_for('sign_in'))
        return view(*args, **kwargs)
    return guarded


def cents(text):
    """A positive amount with at most two decimals, in cents. Anything else is None."""
    try:
        amount = Decimal(text.strip()) * 100
    except InvalidOperation:
        return None
    if not amount.is_finite() or amount != amount.to_integral_value() or not 0 < amount <= LARGEST_TRANSFER:
        return None
    return int(amount)


def money(amount):
    return f'{Decimal(amount) / 100:,.2f} MAD'


def answer(text, kind='done'):
    flash(text, kind)
    return redirect(url_for('account'))


app = create_app()
