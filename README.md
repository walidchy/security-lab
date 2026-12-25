# Security Lab

[![CI](https://github.com/walidchy/security-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/walidchy/security-lab/actions/workflows/ci.yml)

A small money app that is **vulnerable on purpose**, the same app written safely, and a code review that puts both side by side. By [Walid Chyboub](https://github.com/walidchy).

**Keep the lab on your own computer and use fictional data. Never publish it as a service.**

![Attacker Portal design preview with field values hidden](docs/screenshots/portal.webp)

*This static preview shows the proposed Attacker Portal design. The local portal in this repository still uses its original theme.*

## Start with the review

![The cover of the code review: twelve findings placed on the way of a request](docs/screenshots/review.webp)

Open [`review/index.html`](review/index.html) in a browser. It needs no server.

Each of the twelve findings shows the weak line in red, the same step in the safe version in blue, and the test that proves the fix. The listings are read from the source files, so they always match the code.

![The first finding: a sign-in query built from text, beside a query with a bound value](docs/screenshots/finding.webp)

## Try the safe version

Petty Cash does what the lab does, with every protection in place. It needs Python 3.11 or later and no database server.

```sh
git clone https://github.com/walidchy/security-lab.git
cd security-lab/reference
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
flask --app app demo              # three fictional members with new passwords
flask --app app run --port 5001
```

Open <http://127.0.0.1:5001> and sign in with a name and password from the third command. On Windows, activate the environment with `.venv\Scripts\activate`. Safari accepts the protected session cookie only over HTTPS, so use Chrome, Edge or Firefox.

![Petty Cash with a balance, the latest transfers and notes for everyone](docs/screenshots/service.webp)

## Run the whole lab

The vulnerable service needs MySQL or MariaDB with an empty root password on your own computer. Change `db_config` in `backend-flask/app.py` if yours differs.

```sh
mysql -u root < backend-flask/setup_db.sql
cd backend-flask
pip install -r requirements.txt
python app.py
```

Start one client in a second terminal. Both need Node.js 22.22 or later.

| Client | Commands | Address |
| --- | --- | --- |
| React 19 with Vite | `cd frontend-react`, `npm ci`, `npm start` | <http://localhost:3000> |
| Angular 22 | `cd frontend-angular`, `npm ci`, `npm start` | <http://localhost:4200> |

The three fictional members are in `setup_db.sql`. To put the lab back to its first state, stop the service and run that file again. Use `localhost` in the address: with `127.0.0.1`, the browser holds the session cookie back.

| React | Angular |
| --- | --- |
| ![The account page in the React client](docs/screenshots/react.webp) | ![The same page in the Angular client](docs/screenshots/angular.webp) |

## Repository map

| Folder | What it holds |
| --- | --- |
| `review/` | The finished code review |
| `tools/` | `review.py`, which builds the review from the source |
| `reference/` | Petty Cash, the safe version, and its tests |
| `backend-flask/` | The vulnerable Flask service and its database |
| `frontend-react/`, `frontend-angular/` | Two clients with the same screens |
| `shared/` | The styles that both clients use |
| `attacker-portal/` | Unsafe teaching material. Leave it out of every build and never host it. `frontend-react/public/csrf-attack.html` belongs to it. |

## Tests

```sh
cd reference && pip install -r requirements-dev.txt && pytest
cd frontend-react && npm test
cd frontend-angular && npm test
python tools/review.py --check
```

The tests of the safe version prove each fix. The client tests use a stand-in for the service and check labels, password masking, error messages and the way through sign-in. They say nothing about the security of the vulnerable service. The last command fails when the review no longer matches the code; `python tools/review.py` builds it again.

## Credits

[IBM Plex](https://github.com/IBM/plex) is used under the SIL Open Font License. The findings link to [CWE](https://cwe.mitre.org) and the [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org).
