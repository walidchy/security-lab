from flask import Flask, request, jsonify, render_template, session, make_response, send_from_directory
from flask_cors import CORS
import mysql.connector
import datetime
import os
from markupsafe import escape

app = Flask(__name__)
app.secret_key = "super_secret_lab_key"

# Strict Session + CORS Configuration for CSRF Lab
app.config.update(
    SESSION_COOKIE_SAMESITE="Lax",  # Works for top-level form POSTs on localhost
    SESSION_COOKIE_SECURE=False,     # Required for HTTP (non-HTTPS) labs
    SESSION_COOKIE_HTTPONLY=False    # 🧬 Required for "Cookie Stealer" XSS Demo 
)

# CORS Configuration - PERMISSIVE for Lab environment
CORS(app, supports_credentials=True)

@app.after_request
def add_cors_headers(response):
    origin = request.headers.get('Origin')
    if origin:
        response.headers['Access-Control-Allow-Origin'] = origin
    else:
        response.headers['Access-Control-Allow-Origin'] = '*'
        
    response.headers['Access-Control-Allow-Credentials'] = 'true'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization,X-Requested-With'
    response.headers['Access-Control-Allow-Methods'] = 'GET,PUT,POST,DELETE,OPTIONS'
    return response

# Global Security Toggle
# 0 = Vulnerable, 1 = Secure
SECURITY_MODE = 0

# MySQL Connection Config
db_config = {
    "host": "localhost",
    "user": "root",
    "password": "", # Update this if you have a password
    "database": "attaque_lab"
}

def get_db():
    return mysql.connector.connect(**db_config)

@app.route('/api/toggle-security', methods=['POST'])
def toggle_security():
    global SECURITY_MODE
    SECURITY_MODE = 1 if SECURITY_MODE == 0 else 0
    mode_str = "SECURE" if SECURITY_MODE == 1 else "VULNERABLE"
    print(f"[SYSTEM] Security Mode toggled to: {mode_str}")
    return jsonify({"success": True, "mode": mode_str})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    db = get_db()
    # 🕵️ Fix: Buffered cursors REQUIRED for SQLi to handle multiple user results
    cursor = db.cursor(dictionary=True, buffered=True)
    
    try:
        if SECURITY_MODE == 0:
            # 🔴 VULNERABLE: SQL Injection via string formatting
            query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password}'"
            print(f"[DEBUG] Executing VULN Query: {query}")
            cursor.execute(query)
        else:
            # 🛡️ SECURE: Parameterized Query
            query = "SELECT * FROM users WHERE username = %s AND password = %s"
            print(f"[DEBUG] Executing SECURE Query: {query}")
            cursor.execute(query, (username, password))
            
        user = cursor.fetchone()
        
        if user:
            session['user'] = user['username']
            return jsonify({"success": True, "user": user})
        else:
            return jsonify({"success": False, "message": "Invalid credentials"}), 401
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        cursor.close()
        db.close()

@app.route('/api/messages', methods=['GET', 'POST'])
def messages():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    
    if request.method == 'POST':
        # Enhanced data capture for XSS
        data = None
        if request.is_json:
            data = request.get_json(silent=True)
        
        if not data:
            data = request.form
            
        user = data.get('user', 'Attacker')
        text = data.get('text', '')
        
        # Log exactly what was received to help user debug
        print(f"[DEBUG] XSS INJECTION RECEIVED:")
        print(f"  - From User: {user}")
        print(f"  - Payload: {text}")

        # Stored XSS Vector
        if text:
            cursor.execute("INSERT INTO comments (user, text) VALUES (%s, %s)", (user, text))
            db.commit()
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "message": "Empty payload rejected"}), 400
    
    cursor.execute("SELECT * FROM comments ORDER BY time DESC")
    msgs = cursor.fetchall()
    
    # 🔴 VULNERABLE: The frontend will render these as raw HTML
    # (The "Secure" part often happens at render time or via sanitization here)
    if SECURITY_MODE == 1:
        for m in msgs:
            m['text'] = escape(m['text']) # 🛡️ SECURE: HTML Escaping
            
    cursor.close()
    db.close()
    return jsonify(msgs)

@app.route('/api/transfer', methods=['POST'])
def transfer():
    # 🛡️ CSRF Check (Simplified)
    if SECURITY_MODE == 1:
        if request.headers.get('X-Requested-With') != 'XMLHttpRequest':
            return jsonify({"success": False, "message": "CSRF Detected!"}), 403

    # Safely handle JSON or Form data to avoid 415 errors
    if request.is_json:
        data = request.get_json()
    else:
        data = request.form

    amount_str = data.get('amount', '0')
    try:
        amount = float(amount_str)
    except ValueError:
        amount = 0.0
    
    to_user = data.get('to', 'hacker')
    
    # Simulate transfer logic
    user = session.get('user')
    print(f"[DEBUG] CSRF Attempt - Session User: {user}")
    print(f"[DEBUG] Cookies received: {request.cookies}")

    if not user:
        print("[!] CSRF FAILED: No session user found. Victim is not logged in or cookie was rejected.")
        return jsonify({"success": False, "message": "Not logged in (Victim must be signed into React App)"}), 401

    db = get_db()
    cursor = db.cursor()
    cursor.execute("UPDATE users SET balance = balance - %s WHERE username = %s", (amount, user))
    db.commit()
    cursor.close()
    db.close()
    
    print(f"[ATTACK] ${amount} transferred from {user} to {to_user}")
    return jsonify({"success": True, "message": f"Transferred ${amount} to {to_user}"})

@app.route('/api/update-profile', methods=['POST'])
def update_profile():
    # 🛡️ CSRF Check
    if SECURITY_MODE == 1:
        if request.headers.get('X-Requested-With') != 'XMLHttpRequest':
            return jsonify({"success": False, "message": "CSRF Detected!"}), 403

    # Safely handle JSON or Form data
    if request.is_json:
        data = request.get_json()
    else:
        data = request.form
        
    new_email = data.get('email', 'hacker@evil.com')
    user = session.get('user')
    
    print(f"[DEBUG] Profile Update CSRF - Session User: {user}")
    
    if not user:
        print("[!] PROFILE CSRF FAILED: No session user found.")
        return jsonify({"success": False, "message": "Not logged in"}), 401
    
    db = get_db()
    cursor = db.cursor()
    cursor.execute("UPDATE users SET email = %s WHERE username = %s", (new_email, user))
    db.commit()
    cursor.close()
    db.close()
    
    print(f"[ATTACK] Email updated to {new_email} for user {user}")
    return jsonify({"success": True, "message": f"Email updated to {new_email}"})

@app.route('/api/reset', methods=['POST'])
def reset():
    global STOLEN_DATA_LOG
    STOLEN_DATA_LOG = [] # Clear the in-memory exfiltration log
    
    db = get_db()
    cursor = db.cursor()
    cursor.execute("DELETE FROM comments")
    cursor.execute("UPDATE users SET balance = 50000.00, email = 'admin@security-lab.com' WHERE username = 'admin'")
    cursor.execute("UPDATE users SET balance = 5000.00, email = 'walid@security-lab.com' WHERE username = 'walid'")
    db.commit()
    cursor.close()
    db.close()
    return jsonify({"success": True, "message": "Database Reset"})

@app.route('/api/user/<username>')
def get_user(username):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
    user = cursor.fetchone()
    cursor.close()
    db.close()
    return jsonify(user)

# --- ATTACKER PORTAL HOSTING (Solves Cookie/CORS issues) ---
@app.route('/hacker-portal')
def hacker_portal_page():
    portal_dir = os.path.join(os.path.dirname(__file__), '..', 'attacker-portal')
    return send_from_directory(portal_dir, 'hacker-portal.html')

@app.route('/attacker/<path:filename>')
def serve_attacker_assets(filename):
    portal_dir = os.path.join(os.path.dirname(__file__), '..', 'attacker-portal', 'attacker')
    return send_from_directory(portal_dir, filename)

STOLEN_DATA_LOG = []

@app.route('/api/get-stolen-data', methods=['GET'])
def get_stolen_data():
    return jsonify(STOLEN_DATA_LOG)

@app.route('/api/exfiltrate', methods=['GET', 'POST'])
def exfiltrate():
    # Handle both GET and POST for maximum flexibility in exploits
    log_data = {}
    if request.method == 'POST':
        if request.is_json:
            log_data = request.get_json()
        else:
            log_data = request.form.to_dict()
    else:
        log_data = request.args.to_dict()

    # Store in memory for the Hacker Portal - Deduplicate identical entries
    timestamp = datetime.datetime.now().strftime("%H:%M:%S")
    for key, value in log_data.items():
        # Check if this exact data was already logged to avoid the "flood"
        is_duplicate = any(item['content'] == value and item['type'] == key for item in STOLEN_DATA_LOG)
        
        if not is_duplicate:
            STOLEN_DATA_LOG.append({
                "timestamp": timestamp,
                "type": key,
                "content": value
            })
            
            # Print to terminal only once
            if "Password Stolen" in key:
                print(f"\n🚨 Password Stolen: {value}")
            elif "COOKIE_STOLEN" in key:
                print(f"\n🍪 COOKIE_STOLEN: {value}")
            else:
                print(f"\n🚩 EXFILTRATED - {key}: {value}")
    
    return jsonify({"status": "success", "message": "Data captured"})

if __name__ == '__main__':
    print("Security Lab Backend starting on http://localhost:5000")
    app.run(host="127.0.0.1", port=5000, debug=False)
