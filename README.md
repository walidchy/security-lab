# Security Lab

A teaching project by [Walid Chyboub](https://github.com/walidchy): a small money app, built **deliberately vulnerable**, next to a working version that fixes every weak spot, and a code review that marks them side by side.

**Run it on your own computer, with fictional data.** Never put it on the open internet.

## What is inside

| Part | What it is |
| --- | --- |
| [`review/`](review/) | A code review that marks twelve weak spots in the lab and shows the fix and the test for each. Open `review/index.html`, or read it live at [walidchyboub.com/demos/security-lab](https://walidchyboub.com/demos/security-lab/). |
| [`reference/`](reference/) | **Petty Cash** — the same app written safely in Flask: bound queries, hashed passwords, form tokens, closed cookies, sign-in limits and checked amounts. One test proves each protection. Needs only Python. |
| [`frontend-react/`](frontend-react/) | The victim client in React 19 and Vite. |
| [`frontend-angular/`](frontend-angular/) | The same victim client in Angular 22. |
| [`backend-flask/`](backend-flask/) | The deliberately vulnerable service the two clients talk to. |
| [`attacker-portal/`](attacker-portal/) | Unsafe teaching material — the attacks the review explains. Keep it out of every build and never host it. |

## The reference service

`reference/` is the part to read first. It answers every finding in the review, and its tests are the proof.

```sh
cd reference
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
python -m pytest            # one test per finding, plus two for everyday use
flask --app app demo        # three fictional members, with fresh passwords
flask --app app run         # http://127.0.0.1:5000
```

## The clients

Each client builds and tests on its own, with no database and no network. Use Node.js 22 or later.

```sh
cd frontend-react     # or frontend-angular
npm ci
npm test              # the signed-out state, password masking, and the account flow
npm run build
```

The tests send no sign-in request. They stop at the screens, so they are safe to run anywhere.

![The React client's sign-in screen, with a fictional member](docs/screenshots/react.webp)

## The whole lab

To see the attacks and their fixes in motion, the vulnerable service has to run. It needs MySQL or MariaDB.

```sh
mysql < backend-flask/setup_db.sql          # creates the lab from scratch; run it again to reset
cd backend-flask
pip install -r requirements.txt
python app.py                               # http://127.0.0.1:5000
```

Then start a client (`npm start` in `frontend-react` on `localhost:3000`, or `frontend-angular` on `localhost:4200`) and sign in with a member from `setup_db.sql`. The browser must use `localhost`, not `127.0.0.1`, or the session cookie is dropped.

Read the review beside the code, make a change in the vulnerable service, and watch the matching test in `reference/` go green. Passing the client tests does not make the backend safe — the backend has its own review and its own tests.
