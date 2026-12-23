"""One test for each finding of the review, and two for everyday use."""
import re

import pytest

import app as reference

PASSWORD = 'a long passphrase'


@pytest.fixture
def app(tmp_path):
    app = reference.create_app(DATABASE=str(tmp_path / 'test.db'), TESTING=True)
    with app.app_context(), reference.database() as db:
        db.executescript(open(app.root_path + '/schema.sql').read())
        for name in ('amina', 'walid', "o'brien"):
            reference.add_member(db, name, PASSWORD, 10_000)
    return app


@pytest.fixture
def client(app):
    return app.test_client()


def send(client, path, token=True, **form):
    """Submit a form the way a browser does, with the token from the page."""
    if token:
        page = client.get('/', follow_redirects=True, base_url='https://localhost').text
        form['csrf_token'] = re.search(r'name="csrf_token" value="([^"]+)"', page).group(1)
    headers = {'Referer': 'https://localhost/'}
    return client.post(path, data=form, base_url='https://localhost', headers=headers, follow_redirects=True)


def sign_in(client, name='walid', password=PASSWORD):
    return send(client, '/sign-in', name=name, password=password)


def balances(app):
    with app.app_context():
        return dict(tuple(row) for row in reference.database().execute('SELECT name, balance FROM users'))


def test_a_member_signs_in_sends_money_and_leaves(app, client):
    assert '100.00 MAD' in sign_in(client).text
    page = send(client, '/transfers', to='amina', amount='25.50').text
    assert '25.50 MAD sent to amina.' in page and '74.50 MAD' in page
    assert balances(app) == {'amina': 12_550, 'walid': 7_450, "o'brien": 10_000}
    assert 'Sign in' in send(client, '/sign-out').text
    assert client.get('/account', base_url='https://localhost').location == '/sign-in'


def test_every_error_has_a_page(client):
    page = client.get('/ledger', base_url='https://localhost')
    assert page.status_code == 404 and 'This page is not in the book.' in page.text


def test_a_quote_in_a_name_stays_text(client):
    assert sign_in(client, "nobody's name").status_code == 401
    assert 'Signed in as' in sign_in(client, "o'brien").text


def test_markup_in_a_note_is_shown_as_text(client):
    sign_in(client)
    page = send(client, '/messages', text='<b>Lunch</b> is on me')
    assert '&lt;b&gt;Lunch&lt;/b&gt; is on me' in page.text
    assert "default-src 'none'" in page.headers['Content-Security-Policy']


def test_an_account_opens_only_for_its_owner(client):
    assert client.get('/account', base_url='https://localhost').location == '/sign-in'
    sign_in(client)
    assert client.get('/api/user/amina', base_url='https://localhost').status_code == 404


def test_passwords_are_stored_as_salted_hashes(app):
    with app.app_context():
        stored = [row['password'] for row in reference.database().execute('SELECT password FROM users')]
    assert all(value.startswith('scrypt:') for value in stored)
    assert len(set(stored)) == 3


def test_a_form_without_the_token_is_refused(app, client):
    sign_in(client)
    page = send(client, '/transfers', token=False, to='amina', amount='10')
    assert page.status_code == 400 and 'This form has expired.' in page.text
    assert balances(app)['walid'] == 10_000


def test_other_origins_are_not_invited(client):
    page = client.get('/sign-in', base_url='https://localhost', headers={'Origin': 'https://elsewhere.example'})
    assert not [name for name, _ in page.headers if name.startswith('Access-Control-')]


def test_the_signing_key_stays_out_of_the_source(monkeypatch):
    monkeypatch.delenv('SECRET_KEY', raising=False)
    assert reference.create_app().secret_key != reference.create_app().secret_key
    monkeypatch.setenv('SECRET_KEY', 'from the environment')
    assert reference.create_app().secret_key == 'from the environment'


def test_scripts_cannot_read_the_session_cookie(client):
    cookie = client.get('/sign-in', base_url='https://localhost').headers['Set-Cookie']
    assert cookie.startswith('__Host-session=')
    assert {'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/'} <= set(cookie.split('; '))


def test_the_sixth_try_in_a_minute_waits(client):
    codes = [sign_in(client, password='wrong').status_code for _ in range(6)]
    assert codes == [401] * 5 + [429]


@pytest.mark.parametrize('amount', ['-5', '0', '0.001', 'NaN', 'Infinity', '1e9', 'five', '100.01', ''])
def test_a_transfer_needs_a_positive_amount_that_is_there(app, client, amount):
    sign_in(client)
    assert 'class="note error"' in send(client, '/transfers', to='amina', amount=amount).text
    assert balances(app) == {'amina': 10_000, 'walid': 10_000, "o'brien": 10_000}


def test_error_details_stay_in_the_log(app, client, caplog):
    app.view_functions['home'] = lambda: 1 / 0
    page = client.get('/', base_url='https://localhost')
    assert page.status_code == 500
    assert 'division' not in page.text and 'division' in caplog.text


def test_no_route_can_weaken_the_service(app):
    routes = {rule.rule for rule in app.url_map.iter_rules()}
    assert routes == {'/', '/sign-in', '/sign-out', '/account', '/transfers', '/messages', '/static/<path:filename>'}
