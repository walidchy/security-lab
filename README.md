# Security Lab

A local teaching project by [Walid Chy](https://github.com/walidchy) for comparing React and Angular interfaces and reviewing defensive design. **The application is intentionally vulnerable.** Keep it isolated, use fictional records, and never publish it as a public service.

## Compare the forms offline

Review the signed-out React and Angular screens at desktop and phone widths. Compare input labels and keyboard focus without entering credentials or contacting the Flask service.

![React sign-in screen with a fictional username](docs/screenshots/react.webp)

## Review the interfaces safely

Use Git, Node.js 22, npm and Chrome. Both frontend tests run without a database or API. From a fresh checkout, open a terminal and run the following commands.

```sh
git clone https://github.com/walidchy/security-lab.git
cd security-lab/frontend-react
npm ci
npm test -- --watchAll=false --runInBand
cd ../frontend-angular
npm ci
npm test -- --watch=false --browsers=ChromeHeadless
```

The tests check the initial signed-out state and password masking. They do not send login requests. If Angular cannot find Chrome, point `CHROME_BIN` at the installed executable.

## Repository map

| Directory | Review focus |
| --- | --- |
| `frontend-react/src/` | Form labels, initial state and rendering |
| `frontend-angular/src/app/` | Component boundaries and sign-in state |
| `backend-flask/` | Flask routes, session handling and the MySQL teaching schema |
| `attacker-portal/` | Unsafe teaching material. Exclude it from builds and hosting. |

## What the checks cover

The [React test](frontend-react/src/App.test.js) and [Angular login test](frontend-angular/src/app/login/login.component.spec.ts) exercise the clients in isolation. No database credentials or environment file are needed. Stop at the signed-out screen for visual comparison. Do not publish the backend or connect it to external accounts.

[Angular layout](https://walidchyboub.com/projects/security-lab/#screen/2)

## Defensive review

Record the expected behavior, the component responsible, and the regression test for each fix. Review parameterized database access, server-side authorization, output escaping, request validation and rate limits separately. Passing the interface checks does not establish backend security. Do not use real credentials or point lab code at external services.
