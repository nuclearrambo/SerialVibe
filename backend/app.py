from flask import Flask, request, jsonify, send_file, send_from_directory, make_response
from flask_cors import CORS
import os
import json
import hashlib
import uuid
import ssl
from datetime import datetime, timedelta
from storage import StorageManager

app = Flask(__name__)
CORS(app)

# Add caching headers for static files
@app.after_request
def add_cache_headers(response):
    if request.endpoint == 'static_files':
        # Cache static files for 1 hour
        response.cache_control.max_age = 3600
        response.cache_control.public = True
    return response

# Initialize storage manager
storage = StorageManager()

@app.route('/')
def index():
    """Serve the main HTML page"""
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:filename>')
def static_files(filename):
    """Serve static files (CSS, JS) with caching headers"""
    response = make_response(send_from_directory('../frontend', filename))
    
    # Set appropriate cache headers based on file type
    if filename.endswith(('.css', '.js')):
        response.cache_control.max_age = 3600  # 1 hour
        response.cache_control.public = True
    elif filename.endswith(('.html')):
        response.cache_control.max_age = 300  # 5 minutes
        response.cache_control.public = True
    
    return response

@app.route('/api/login', methods=['POST'])
def login():
    """Authenticate user with username/password"""
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    if not username or not password:
        return jsonify({'error': 'Username and password required'}), 400
    
    if storage.authenticate_user(username, password):
        return jsonify({'success': True, 'username': username})
    else:
        return jsonify({'error': 'Invalid credentials'}), 401

@app.route('/api/register', methods=['POST'])
def register():
    """Register new user"""
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    if not username or not password:
        return jsonify({'error': 'Username and password required'}), 400
    
    if storage.user_exists(username):
        return jsonify({'error': 'Username already exists'}), 409
    
    if storage.create_user(username, password):
        return jsonify({'success': True, 'username': username})
    else:
        return jsonify({'error': 'Failed to create user'}), 500

@app.route('/api/macros/<username>', methods=['GET'])
def get_macros(username):
    """Get user's macros"""
    if not storage.user_exists(username):
        return jsonify({'error': 'User not found'}), 404
    
    macros = storage.get_macros(username)
    return jsonify({'macros': macros})

@app.route('/api/macros/<username>', methods=['POST'])
def save_macros(username):
    """Save user's macros"""
    if not storage.user_exists(username):
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    macros = data.get('macros', [])
    
    if storage.save_macros(username, macros):
        return jsonify({'success': True})
    else:
        return jsonify({'error': 'Failed to save macros'}), 500

@app.route('/api/download/macros/<username>')
def download_macros(username):
    """Download user's macros as JSON file"""
    if not storage.user_exists(username):
        return jsonify({'error': 'User not found'}), 404
    
    macros = storage.get_macros(username)
    filename = f"{username}_macros_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    
    # Create temporary file
    temp_path = f"/tmp/{filename}"
    with open(temp_path, 'w') as f:
        json.dump({'macros': macros, 'exported_at': datetime.now().isoformat()}, f, indent=2)
    
    return send_file(temp_path, as_attachment=True, download_name=filename)

@app.route('/api/upload/macros/<username>', methods=['POST'])
def upload_macros(username):
    """Upload macros from JSON file"""
    if not storage.user_exists(username):
        return jsonify({'error': 'User not found'}), 404
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    try:
        data = json.load(file)
        macros = data.get('macros', [])
        
        if storage.save_macros(username, macros):
            return jsonify({'success': True, 'imported_count': len(macros)})
        else:
            return jsonify({'error': 'Failed to save macros'}), 500
    except json.JSONDecodeError:
        return jsonify({'error': 'Invalid JSON file'}), 400

@app.route('/api/logs/<username>', methods=['POST'])
def save_log(username):
    """Save session log data"""
    if not storage.user_exists(username):
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    log_data = data.get('log_data', '')
    extra_text = data.get('extra_text', '')
    
    if storage.save_session_log(username, log_data, extra_text):
        return jsonify({'success': True})
    else:
        return jsonify({'error': 'Failed to save log'}), 500

@app.route('/api/logs/<username>')
def list_logs(username):
    """List user's session logs"""
    if not storage.user_exists(username):
        return jsonify({'error': 'User not found'}), 404
    
    logs = storage.list_user_logs(username)
    return jsonify({'logs': logs})

@app.route('/api/logs/<username>/<log_filename>')
def download_log(username, log_filename):
    """Download specific session log"""
    if not storage.user_exists(username):
        return jsonify({'error': 'User not found'}), 404
    
    log_path = storage.get_log_path(username, log_filename)
    if not log_path or not os.path.exists(log_path):
        return jsonify({'error': 'Log file not found'}), 404
    
    return send_file(log_path, as_attachment=True)

def create_self_signed_cert():
    """Create a self-signed certificate for HTTPS development using OpenSSL"""
    try:
        import subprocess
        import os
        
        # Use OpenSSL to create a self-signed certificate in certs folder
        cmd = [
            'openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-keyout', 'certs/key.pem', 
            '-out', 'certs/cert.pem', '-days', '365', '-nodes', '-subj',
            '/C=US/ST=Development/L=Local/O=Serial Terminal/CN=localhost'
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        
        if result.returncode == 0:
            print("✅ Self-signed certificate created using OpenSSL")
            return True
        else:
            print(f"OpenSSL error: {result.stderr}")
            return False
            
    except FileNotFoundError:
        print("OpenSSL not found, trying Python cryptography library...")
        return create_cert_with_cryptography()
    except Exception as e:
        print(f"Error creating certificate with OpenSSL: {e}")
        return create_cert_with_cryptography()

def create_cert_with_cryptography():
    """Fallback method using Python cryptography library"""
    try:
        from cryptography import x509
        from cryptography.x509.oid import NameOID
        from cryptography.hazmat.primitives import hashes
        from cryptography.hazmat.primitives.asymmetric import rsa
        from cryptography.hazmat.primitives import serialization
        import datetime
        
        # Generate private key
        private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048,
        )
        
        # Create certificate
        subject = issuer = x509.Name([
            x509.NameAttribute(NameOID.COUNTRY_NAME, "US"),
            x509.NameAttribute(NameOID.STATE_OR_PROVINCE_NAME, "Development"),
            x509.NameAttribute(NameOID.LOCALITY_NAME, "Local"),
            x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Serial Terminal"),
            x509.NameAttribute(NameOID.COMMON_NAME, "localhost"),
        ])
        
        cert = x509.CertificateBuilder().subject_name(
            subject
        ).issuer_name(
            issuer
        ).public_key(
            private_key.public_key()
        ).serial_number(
            x509.random_serial_number()
        ).not_valid_before(
            datetime.datetime.utcnow()
        ).not_valid_after(
            datetime.datetime.utcnow() + datetime.timedelta(days=365)
        ).sign(private_key, hashes.SHA256())
        
        # Write certificate and key to files in certs folder
        with open("certs/cert.pem", "wb") as f:
            f.write(cert.public_bytes(serialization.Encoding.PEM))
        
        with open("certs/key.pem", "wb") as f:
            f.write(private_key.private_bytes(
                encoding=serialization.Encoding.PEM,
                format=serialization.PrivateFormat.PKCS8,
                encryption_algorithm=serialization.NoEncryption()
            ))
        
        return True
    except ImportError:
        print("cryptography library not available. Install with: pip install cryptography")
        return False
    except Exception as e:
        print(f"Error creating certificate: {e}")
        return False

if __name__ == '__main__':
    # Create necessary directories
    os.makedirs('data/users', exist_ok=True)
    os.makedirs('data/macros', exist_ok=True)
    os.makedirs('data/logs', exist_ok=True)
    
    # Check if we should use HTTPS
    use_https = os.environ.get('USE_HTTPS', 'true').lower() == 'true'
    
    if use_https:
        # Check for certificate files in multiple locations
        cert_paths = ['cert.pem', 'certs/cert.pem', '/app/certs/cert.pem']
        key_paths = ['key.pem', 'certs/key.pem', '/app/certs/key.pem']
        
        cert_file = None
        key_file = None
        
        for cert_path, key_path in zip(cert_paths, key_paths):
            if os.path.exists(cert_path) and os.path.exists(key_path):
                cert_file = cert_path
                key_file = key_path
                break
        
        if not cert_file:
            print("Creating self-signed certificate for HTTPS...")
            if create_self_signed_cert():
                print("✅ Self-signed certificate created successfully")
                cert_file = 'certs/cert.pem'
                key_file = 'certs/key.pem'
            else:
                print("❌ Failed to create certificate. Falling back to HTTP.")
                use_https = False
        
        if use_https:
            # Create SSL context
            context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            context.load_cert_chain(cert_file, key_file)
            
            print("🔒 Starting HTTPS server on https://localhost:5000")
            print("⚠️  You may need to accept the self-signed certificate in your browser")
            print("   - Click 'Advanced' and 'Proceed to localhost (unsafe)' if prompted")
            app.run(host='0.0.0.0', port=5000, ssl_context=context, debug=True)
        else:
            print("🌐 Starting HTTP server on http://localhost:5000")
            app.run(host='0.0.0.0', port=5000, debug=True)
    else:
        print("🌐 Starting HTTP server on http://localhost:5000")
        app.run(host='0.0.0.0', port=5000, debug=True)
