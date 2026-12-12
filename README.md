# 🛡️ Cyber Exploit & Security Lab

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/Python-3.x-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-2.x-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/React-18.x-61DAFB?logo=react&logoColor=black)](https://reactjs.org/)
[![Angular](https://img.shields.io/badge/Angular-17.x-DD0031?logo=angular&logoColor=white)](https://angular.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)

An advanced, full-stack educational environment designed to demonstrate, analyze, and mitigate common web vulnerabilities. This project provides a safe, sandboxed environment for security researchers and students to experiment with attacks in real-world scenarios.

---

## 🏗️ Project Architecture

The lab is composed of four main pillars interacting in a simulated network environment:

```mermaid
graph TD
    A[Hacker Portal] -- Launches Attacks --> B[Victim Frontends]
    B -- Submits Malicious Data --> C[Flask Backend]
    C -- Stores Payloads/Queries --> D[(MySQL Database)]
    C -- Exfiltrates Data --> A
    B -- Authenticates --> C
```

1.  **Flask Backend (`:5000`)**: The core engine containing both vulnerable and secure logic.
2.  **React Victim App (`:3000`)**: A modern "social" dashboard where vulnerabilities manifest.
3.  **Angular Victim App (`:4200`)**: An alternative frontend to show cross-framework vulnerability patterns.
4.  **Hacker Portal (`:5000/hacker-portal`)**: Your command center for launching exploits and monitoring results.

---

## 🚀 Quick Start Guide (Windows)

### 1. Prerequisites
- **Python 3.x** & **Pip**
- **Node.js** & **npm**
- **MySQL Server** (XAMPP, WAMP, or standalone)

### 2. Database Initialization
1. Start your MySQL server.
2. Create a database named `attaque_lab`.
3. Import the schema and seed data:
   ```bash
   mysql -u root -p attaque_lab < backend-flask/setup_db.sql
   ```
   *(If you don't have a password, just press Enter. If you are using PHPMyAdmin, create the DB and use the "Import" tab).*

### 3. Backend Deployment
```bash
cd backend-flask
pip install -r requirements.txt  # Or install manually: flask flask-cors mysql-connector-python
python app.py
```
> [!NOTE]
> Update the `db_config` in `app.py` if your MySQL credentials differ from the default (root/no password).

### 4. Victim Apps Deployment
**React (Recommended):**
```bash
cd frontend-react
npm install
npm start
```
**Angular (Optional):**
```bash
cd frontend-angular
npm install
npm start
```

---

## 🧪 Security Testing Scenarios

Once all systems are running, open the **[Master Hacker Portal](http://localhost:5000/hacker-portal)**.

### 1. SQL Injection (High Severity)
*   **Target:** Victim Login Page.
*   **The Attack:** Select the **"Universal Bypass"** payload. It will redirect you to the victim app with the payload pre-filled.
*   **Mechanism:** `' OR '1'='1' OR '` forces the database query to return the first user (usually Admin) by making the `WHERE` clause always true.
*   **Testing Tool:** The `attacker-portal/attacker/sql_injection.py` script can also be used for automated testing.

### 2. Stored Cross-Site Scripting (XSS)
*   **Target:** Global Live Feed.
*   **The Attack:** Choose **"Cookie Stealer"** in the Hacker Portal.
*   **Outcome:** Every user visiting the "Feed" will unknowingly send their session cookies to the Attacker's logs.
*   **Real-time Monitoring:** Watch the log window in the Hacker Portal; stolen cookies will appear instantly!

### 3. Cross-Site Request Forgery (CSRF)
*   **Target:** User Balance / Email Profile.
*   **The Attack:** Ensure you are logged into the React App as a victim (e.g., `walid`). Then, in the Portal, click **"Bank Alert Page"**.
*   **Mechanism:** The phishing page contains a hidden form that automatically submits a transfer request to the backend. Since the victim is already logged in, the browser attaches the session cookies automatically.

### 4. Denial of Service (DoS)
*   **Target:** Authentication Endpoint.
*   **The Attack:** Use the **"DOS"** tab in the portal or run the Python stress-test script:
    ```bash
    python attacker-portal/attacker/dos.py
    ```
*   **Observation:** Monitor the Flask console; you'll see a flood of authentication requests attempting to overwhelm the server logic.

---

## 🛡️ Mitigation & Defense

Use disposable local data for the lab. Treat the demo controls as teaching aids and review the server-side code when assessing which protections apply to a route.

The unique feature of this lab is the **"Security Mode"** toggle.

1.  **Toggle Security:** Click the blue 🛡️ button in the Hacker Portal.
2.  **Compare the Code:**
    *   **SQLi:** Switches from string formatting to **Parameterized Queries**.
    *   **XSS:** Implements **HTML Escaping** to render scripts as harmless text.
    *   **CSRF:** Enables **Custom Header Validation** and stricter session policies.
3.  **Review results:** Record the observed response and any changes in application state. Coverage depends on the route and the controls it implements.

---

## 📂 Repository Structure

```text
security-lab/
├── attacker-portal/      # Exploits, Phishing pages, and Control Portal
├── backend-flask/        # Python REST API (Vulnerable + Secure implementations)
├── frontend-react/       # Modern Victim Application (Dashboard, Transfers)
├── frontend-angular/     # Legacy Victim Application
└── README.md             # This comprehensive guide
```

---

## 👤 Credits

*   **Lead Architect:** [Walid Chy](https://github.com/walidchy)
*   **Purpose:** Created for cybersecurity training and educational demonstrations.

> [!WARNING]
> This software is for **educational purposes only**. Never use these techniques on systems you do not own.

---
