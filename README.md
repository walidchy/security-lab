# 🛡️ Cyber Exploit & Security Lab

A comprehensive, full-stack laboratory for exploring and demonstrating common web vulnerabilities: **SQL Injection**, **Stored XSS**, **CSRF**, and **DoS (Stress Testing)**.

This project features a **Flask backend** connected to a **MySQL database**, with both **React** and **Angular** victim frontends and a dedicated **Master Hacker Portal**.

---

## ⚡ Quick Start (Windows)

### 1. Prerequisites
Ensure you have the following installed:
- **Python 3.x**
- **Node.js & npm**
- **MySQL Server** (e.g., XAMPP, WAMP, or MySQL Community Server)

---

### 2. Database Configuration
1. Open your MySQL client (Command Line, Workbench, or PHPMyAdmin).
2. Create the database and tables using the provided script:
   ```sql
   SOURCE C:/path/to/project/security-lab/backend-flask/setup_db.sql;
   ```
   *Note: If using PHPMyAdmin, simply import `setup_db.sql` into a new database named `attaque_lab`.*

---

### 3. Backend Setup (Flask)
1. Open a terminal in `security-lab/backend-flask`.
2. Install dependencies:
   ```bash
   pip install flask flask-cors mysql-connector-python
   ```
3. Update the database credentials in `app.py` if your MySQL root has a password.
4. Run the server:
   ```bash
   python app.py
   ```
   *The backend will start on **http://localhost:5000***.

---

### 4. Victim Apps (Frontend)
You can run either (or both) of the victim applications:

#### **React Victim App** (Recommended)
1. Open a terminal in `security-lab/frontend-react`.
2. Install & Start:
   ```bash
   npm install
   npm start
   ```
   *App runs on **http://localhost:3000***.

#### **Angular Victim App**
1. Open a terminal in `security-lab/frontend-angular`.
2. Install & Start:
   ```bash
   npm install
   npm start
   ```
   *App runs on **http://localhost:4200***.

---

## 🧪 How to Demonstrate Attacks

### Open the Master Hacker Portal
Access the central control hub at:
👉 **[http://localhost:5000/hacker-portal](http://localhost:5000/hacker-portal)**

### 1. SQL Injection (Bypass Login)
- Select the **"Universal Bypass"** payload.
- It will automatically pre-fill the Victim Login page.
- Click **Sign In** to log in as `admin` without a password.
- *Mechanism: Uses `' OR '1'='1' OR '` to logically subvert the SQL query.*

### 2. Stored XSS (Live Feed Hijacking)
- Select **"Banner Hijacker"** or **"Visual Flip"**.
- Click **INJECT INTO LIVE FEED**.
- Visit the React Dashboard's **"Global Live Feed"** tab.
- *Mechanism: Injects persistent HTML/JS into the shared comment database.*

### 3. Master CSRF (Phishing)
- Launch the **"Bank Alert Page"** from the portal.
- If the victim is logged into the React app, clicking the phishing button will silently transfer funds.
- *Mechanism: Triggers authorized state-changing actions via hidden form submissions.*

### 4. DOS Simulation
- Use the **"DOS"** tab to stress test the authentication endpoint.
- For high-volume attacks, run the provided Python script:
  ```bash
  python security-lab/attacker-portal/attacker/dos.py
  ```

---

## 🛡️ Defenses
Want to see how to fix these? Click the **"🛡️ TOGGLE SECURITY MODE"** button in the Hacker Portal. 
Watch as the attacks are instantly neutralized by:
- **Parameterized Queries** (SQLi fix)
- **HTML Escaping** (XSS fix)
- **CORS & Header Validation** (CSRF fix)

---

### 👤 Author
**Walid Chy** - *Security Lab Architect*
