"""Build review/index.html. Every listing is read from the source files, so the review cannot drift from the code.

python tools/review.py          write the page
python tools/review.py --check  fail if the page is out of date
"""
import re
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / 'review/index.html'
SOURCE = 'https://github.com/walidchy/security-lab/blob/main/'
SHEETS = 'https://cheatsheetseries.owasp.org/cheatsheets/'
LAB, REFERENCE, TESTS = 'backend-flask/app.py', 'reference/app.py', 'reference/tests/test_app.py'

STAGES = {
    'browser': ('Browser', 'What a request may bring'),
    'service': ('Service', 'Who may do what'),
    'database': ('Database', 'How data is asked for and kept'),
    'page': ('Page', 'What goes back to the visitor'),
}

# In a listing, a line is quoted by a part of its text. A tuple marks it with the pen and adds a note.
FINDINGS = [
    dict(
        id='sign-in-query', stage='database', rating='High', cwe=(89, 'SQL injection'),
        sheet=('SQL Injection Prevention', 'SQL_Injection_Prevention'),
        title='The sign-in query is built from text',
        problem='The name and the password are pasted into the query. The database cannot tell where the question ends '
                'and the visitor’s text begins.',
        before=[(LAB, ['def login', ("query = f\"SELECT", 'Text becomes part of the query.'), 'cursor.execute(query)'])],
        fix='The query has fixed words and a placeholder. The value travels beside it and is only compared, so a quote '
            'is just a letter in a name.',
        after=[(REFERENCE, ["name, password = request.form", ('SELECT id, password FROM users', 'The value travels beside the query.')])],
        test='test_a_quote_in_a_name_stays_text',
    ),
    dict(
        id='messages', stage='page', rating='High', cwe=(79, 'Cross-site scripting'),
        sheet=('Cross Site Scripting Prevention', 'Cross_Site_Scripting_Prevention'),
        title='Messages are shown as HTML',
        problem='The page inserts each message as HTML. What one visitor writes can change the page that every other visitor sees.',
        before=[('frontend-react/src/components/Dashboard.jsx', [
            'messages.map(message => (', ('dangerouslySetInnerHTML', 'A message can bring its own markup.')])],
        fix='The template writes every value as text. A content security policy also keeps the browser from running any script, '
            'in case one page forgets.',
        after=[
            ('reference/templates/account.html', ['{% for row in messages %}', ('{{ row.text }}', 'Jinja escapes the value here.')]),
            (REFERENCE, ["response.headers['Content-Security-Policy']", ('"default-src \'none\'', 'No script may run.')]),
        ],
        test='test_markup_in_a_note_is_shown_as_text',
    ),
    dict(
        id='any-account', stage='service', rating='High', cwe=(862, 'Missing authorization'),
        sheet=('Authorization', 'Authorization'),
        title='Anyone can read any account',
        problem='The service returns a full row to whoever knows a name. It never asks who is calling, and the row includes the password.',
        before=[(LAB, ["@app.route('/api/user/<username>')", 'def get_user', ('SELECT * FROM users WHERE username = %s", (username,)', 'No sign-in check, and every column.'), 'return jsonify(user)'])],
        fix='There is no address for other people’s accounts. The service looks up the signed-in member and selects only the '
            'columns that the page needs.',
        after=[(REFERENCE, ['def member():', ("session.get('user'),)", 'The session decides whose row this is.')])],
        test='test_an_account_opens_only_for_its_owner',
    ),
    dict(
        id='passwords', stage='database', rating='High', cwe=(256, 'Plaintext storage of a password'),
        sheet=('Password Storage', 'Password_Storage'),
        title='Passwords are stored as plain text',
        problem='The table keeps passwords as people typed them. One copy of the database gives away every account, here and '
                'wherever the same password is used again.',
        before=[('backend-flask/setup_db.sql', ['CREATE TABLE IF NOT EXISTS users', ('password VARCHAR(50)', 'Readable by anyone with a copy.')])],
        fix='Only a salted scrypt hash is stored. The table refuses anything else, so a mistake in the code cannot save a plain password.',
        after=[
            (REFERENCE, ['def add_member', ('hashed = generate_password_hash', 'Slow, salted and one way.')]),
            ('reference/schema.sql', ['CREATE TABLE users', ("LIKE 'scrypt:%'", 'Plain text is refused.')]),
        ],
        test='test_passwords_are_stored_as_salted_hashes',
    ),
    dict(
        id='other-origins', stage='browser', rating='High', cwe=(352, 'Cross-site request forgery'),
        sheet=('Cross-Site Request Forgery Prevention', 'Cross-Site_Request_Forgery_Prevention'),
        title='Transfers trust requests from elsewhere',
        problem='Any request with the session cookie can move money, also one that another origin on the same host started. '
                'The only check runs in one mode, and it trusts a header that every origin may send.',
        before=[(LAB, ['def transfer', ('if SECURITY_MODE == 1:', 'Skipped in the default mode.'), "request.headers.get('X-Requested-With')"])],
        fix='Each form carries a random token that belongs to the session. Other origins cannot read it, and the strict cookie '
            'stays behind when another site starts the request.',
        after=[
            (REFERENCE, ["SESSION_COOKIE_SAMESITE='Strict'", ('CSRFProtect(app)', 'Checks every form.')]),
            ('reference/templates/account.html', ["url_for('transfer')", ('name="csrf_token"', 'The token travels in the form.')]),
        ],
        test='test_a_form_without_the_token_is_refused',
    ),
    dict(
        id='signing-key', stage='service', rating='High', cwe=(321, 'Hard-coded cryptographic key'),
        sheet=('Secrets Management', 'Secrets_Management'),
        title='The signing key is in the source',
        problem='Flask signs the session cookie with this key. Whoever can read the repository can sign a cookie in any member’s name.',
        before=[(LAB, ['app = Flask(__name__)', ('app.secret_key', 'Published, so no longer a key.')])],
        fix='The key comes from the environment. Without one, each start creates a new random key. That signs everybody out and '
            'exposes nobody.',
        after=[(REFERENCE, [("SECRET_KEY=os.environ.get('SECRET_KEY')", 'Set outside the code.')])],
        test='test_the_signing_key_stays_out_of_the_source',
    ),
    dict(
        id='switch', stage='service', rating='High', cwe=(306, 'Missing authentication for a critical function'),
        sheet=('Secure Product Design', 'Secure_Product_Design'),
        title='Anyone can switch the protections off',
        problem='One request turns the lab’s checks on or off for everybody, and it needs no sign-in. That suits a classroom. '
                'In a service it would undo every other fix.',
        before=[(LAB, [("@app.route('/api/toggle-security'", 'No sign-in, no owner.'), 'def toggle_security', 'SECURITY_MODE = 1 if'])],
        fix='The reference service has no such switch. A test compares its addresses with a fixed list, so a new one cannot slip '
            'in unnoticed.',
        after=[(TESTS, ['def test_no_route_can_weaken', 'app.url_map.iter_rules()', ("assert routes == {", 'The full list of addresses.')])],
        test='test_no_route_can_weaken_the_service',
    ),
    dict(
        id='cross-origin', stage='browser', rating='Medium', cwe=(942, 'Permissive cross-domain policy'),
        sheet=('HTML5 Security', 'HTML5_Security'),
        title='Every origin may use the session',
        problem='The service answers every origin with its own name and allows cookies. A page from elsewhere may then read answers '
                'that were meant for the member.',
        before=[(LAB, ["origin = request.headers.get('Origin')", ("['Access-Control-Allow-Origin'] = origin", 'Repeats whichever origin asks.'), "['Access-Control-Allow-Credentials']"])],
        fix='Pages and service share one origin, so the reference service sends no cross-origin headers at all.',
        after=[(TESTS, ['def test_other_origins', "'Origin': 'https://elsewhere.example'", ("name.startswith('Access-Control-')", 'No header, no invitation.')])],
        test='test_other_origins_are_not_invited',
    ),
    dict(
        id='cookie', stage='browser', rating='Medium', cwe=(1004, 'Sensitive cookie without HttpOnly'),
        sheet=('Session Management', 'Session_Management'),
        title='Scripts can read the session cookie',
        problem='The cookie is open to scripts and also travels over plain HTTP. A single injected script could copy the whole session.',
        before=[(LAB, ['app.config.update(', 'SESSION_COOKIE_SECURE=False', ('SESSION_COOKIE_HTTPONLY=False', 'Open to every script.')])],
        fix='The browser keeps the cookie away from scripts, sends it only over a protected connection and ties it to this one host.',
        after=[(REFERENCE, ["SESSION_COOKIE_NAME='__Host-session'", ('SESSION_COOKIE_HTTPONLY=True', 'Closed to scripts.'), 'SESSION_COOKIE_SECURE=True'])],
        test='test_scripts_cannot_read_the_session_cookie',
    ),
    dict(
        id='tries', stage='service', rating='Medium', cwe=(307, 'Unlimited authentication attempts'),
        sheet=('Authentication', 'Authentication'),
        title='Sign-in can be tried without limit',
        problem='Nothing counts failed attempts. A program can try passwords as fast as the service answers, and keep it busy for '
                'everybody else.',
        before=[(LAB, [("@app.route('/api/login'", 'No limit on this address.'), 'def login'])],
        fix='After five tries in a minute, the service answers 429 without looking at the password. Unknown names take as long as '
            'known ones, so the timing gives nothing away.',
        after=[(REFERENCE, ["@app.route('/sign-in'", ("@limiter.limit('5 per minute'", 'Five tries, then wait.'), 'def sign_in'])],
        test='test_the_sixth_try_in_a_minute_waits',
    ),
    dict(
        id='amounts', stage='service', rating='Medium', cwe=(1284, 'Quantity not validated'),
        sheet=('Input Validation', 'Input_Validation'),
        title='A transfer can be negative',
        problem='The amount becomes a number and is never checked. A negative one adds money to the sender, and nothing compares it '
                'with the balance.',
        before=[(LAB, [('amount = float(amount_str)', 'Any number is accepted.'), 'UPDATE users SET balance = balance - %s'])],
        fix='Only positive amounts with two decimals pass. The database takes the money in one step, and only if the balance covers it.',
        after=[(REFERENCE, [('AND balance >= ?', 'Never below zero.'), 'def cents', ('not 0 < amount <= LARGEST_TRANSFER', 'Positive and finite.')])],
        test='test_a_transfer_needs_a_positive_amount_that_is_there',
    ),
    dict(
        id='errors', stage='page', rating='Low', cwe=(209, 'Error message with sensitive details'),
        sheet=('Error Handling', 'Error_Handling'),
        title='Errors repeat the database’s message',
        problem='The visitor receives the database’s own words. They describe tables and queries that are nobody else’s business.',
        before=[(LAB, ['except Exception as e', ('"error": str(e)', 'Internal details go to the visitor.')])],
        fix='The visitor gets a short, general page. The details go to the server log, where they help.',
        after=[(REFERENCE, ['def fail(error)', ('app.logger.exception', 'Details stay in the log.'), "render_template('error.html', code=500)"])],
        test='test_error_details_stay_in_the_log',
    ),
]

RING = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M24 4C8 5 1 18 1 48 1 80 8 95 30 97 58 100 88 99 96 88 101 78 100 24 93 11 86 1 52 1 10 9"/></svg>'
LOOP = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M9 2C3 2 .5 14 .5 50 .5 88 2 97 7 98 38 102 70 100 95 98 99 97 99.5 84 99.5 48 99.5 13 98 3 93 2 62-2 30 0 4 7"/></svg>'
LINE = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 97C24 92 44 101 62 95 78 91 90 98 100 93"/></svg>'


def excerpt(file, parts):
    """Quote lines of a file by their text, with their real numbers and without comments at the end."""
    lines = (ROOT / file).read_text().splitlines()
    found, at = [], 0
    for part in parts:
        text, note = part if isinstance(part, tuple) else (part, None)
        number = next((i for i in range(at, len(lines)) if text in lines[i]), None)
        if number is None:
            raise SystemExit(f'{file}: no line with {text!r} after line {at}')
        at = number + 1
        found.append((at, re.sub(r'\s{2,}#.*$', '', lines[number]).rstrip(), note))
    indent = min(len(code) - len(code.lstrip()) for _, code, _ in found)
    return [(number, code[indent:], note) for number, code, note in found]


def listing(kind, file, parts):
    rows, last = [], None
    for number, code, note in excerpt(file, parts):
        if last and number > last + 1:
            rows.append('<li class="gap" aria-hidden="true"></li>')
        last = number
        lead = len(code) - len(code.lstrip())
        text = escape(code.lstrip(), quote=False)
        if note:
            text = f'<mark>{text}{LOOP if kind == "before" else LINE}</mark>'
            rows.append(f'<li class="marked"><span class="n">{number}</span><code style="--lead:{lead}">{text}</code><em>{escape(note)}</em></li>')
        else:
            rows.append(f'<li><span class="n">{number}</span><code style="--lead:{lead}">{text}</code></li>')
    start = excerpt(file, parts)[0][0]
    return (f'<figure class="{kind}"><figcaption><a href="{SOURCE}{file}#L{start}">{file}</a></figcaption>'
            f'<ol>{"".join(rows)}</ol></figure>')


def article(number, item):
    tests = (ROOT / TESTS).read_text()
    if f'def {item["test"]}(' not in tests:
        raise SystemExit(f'No test called {item["test"]}')
    line = tests[:tests.index(f'def {item["test"]}(')].count('\n') + 1
    cwe, name = item['cwe']
    sheet, path = item['sheet']
    return f'''
<article class="sheet" id="{item['id']}" aria-labelledby="{item['id']}-title">
  <p class="print"><span>Finding {number:02}</span> <span class="{item['rating'].lower()}">{item['rating']}</span> <span>{STAGES[item['stage']][0]}</span></p>
  <h2 id="{item['id']}-title">{item['title']}</h2>
  <p class="text">{item['problem']}</p>
  <h3 class="red">In the lab</h3>
  {''.join(listing('before', *part) for part in item['before'])}
  <h3 class="blue">In the reference service</h3>
  <p class="text">{item['fix']}</p>
  {''.join(listing('after', *part) for part in item['after'])}
  <dl>
    <div><dt>Proved by</dt><dd><a href="{SOURCE}{TESTS}#L{line}"><code>{item['test']}</code></a></dd></div>
    <div><dt>Weakness</dt><dd><a href="https://cwe.mitre.org/data/definitions/{cwe}.html">CWE-{cwe}</a> {name}</dd></div>
    <div><dt>Read more</dt><dd><a href="{SHEETS}{path}_Cheat_Sheet.html">OWASP: {sheet}</a></dd></div>
  </dl>
</article>'''


def build():
    index = ''.join(
        f'<li><a href="#{item["id"]}"><span>{number:02}</span> {item["title"]}</a></li>' for number, item in enumerate(FINDINGS, 1))
    route = ''.join(
        f'<li><h3>{name}</h3><p>{role}</p><ul>' + ''.join(
            f'<li><a href="#{item["id"]}"><span>{number}{RING}</span> {item["title"]}</a></li>'
            for number, item in enumerate(FINDINGS, 1) if item['stage'] == stage) + '</ul></li>'
        for stage, (name, role) in STAGES.items())
    counts = {rating: sum(item['rating'] == rating for item in FINDINGS) for rating in ('High', 'Medium', 'Low')}
    return (ROOT / 'tools/review.html').read_text().format(
        index=index, route=route, articles=''.join(article(*pair) for pair in enumerate(FINDINGS, 1)),
        counts=' '.join(f'<span class="{rating.lower()}">{count} {rating.lower()}</span>' for rating, count in counts.items()))


if __name__ == '__main__':
    page = build()
    if '--check' in sys.argv:
        if PAGE.read_text() != page:
            raise SystemExit('review/index.html is out of date. Run python tools/review.py')
    else:
        PAGE.write_text(page)
