import os
import json
import hashlib
from datetime import datetime

class StorageManager:
    def __init__(self):
        self.data_dir = 'data'
        self.users_file = os.path.join(self.data_dir, 'users.json')
        self.macros_dir = os.path.join(self.data_dir, 'macros')
        self.logs_dir = os.path.join(self.data_dir, 'logs')
        
        # Create directories if they don't exist
        os.makedirs(self.data_dir, exist_ok=True)
        os.makedirs(self.macros_dir, exist_ok=True)
        os.makedirs(self.logs_dir, exist_ok=True)
        
        # Initialize users file if it doesn't exist
        if not os.path.exists(self.users_file):
            with open(self.users_file, 'w') as f:
                json.dump({}, f)
    
    def _hash_password(self, password):
        """Hash password using SHA-256"""
        return hashlib.sha256(password.encode()).hexdigest()
    
    def user_exists(self, username):
        """Check if user exists"""
        with open(self.users_file, 'r') as f:
            users = json.load(f)
        return username in users
    
    def create_user(self, username, password):
        """Create new user"""
        try:
            with open(self.users_file, 'r') as f:
                users = json.load(f)
            
            if username in users:
                return False
            
            users[username] = self._hash_password(password)
            
            with open(self.users_file, 'w') as f:
                json.dump(users, f, indent=2)
            
            # Create empty macros file for user
            self.save_macros(username, [])
            
            return True
        except Exception as e:
            print(f"Error creating user: {e}")
            return False
    
    def authenticate_user(self, username, password):
        """Authenticate user"""
        try:
            with open(self.users_file, 'r') as f:
                users = json.load(f)
            
            if username not in users:
                return False
            
            hashed_password = self._hash_password(password)
            return users[username] == hashed_password
        except Exception as e:
            print(f"Error authenticating user: {e}")
            return False
    
    def get_macros(self, username):
        """Get user's macros"""
        try:
            macros_file = os.path.join(self.macros_dir, f"{username}.json")
            if not os.path.exists(macros_file):
                return []
            
            with open(macros_file, 'r') as f:
                data = json.load(f)
                return data.get('macros', [])
        except Exception as e:
            print(f"Error getting macros: {e}")
            return []
    
    def save_macros(self, username, macros):
        """Save user's macros"""
        try:
            macros_file = os.path.join(self.macros_dir, f"{username}.json")
            data = {
                'macros': macros,
                'last_updated': datetime.now().isoformat()
            }
            
            with open(macros_file, 'w') as f:
                json.dump(data, f, indent=2)
            
            return True
        except Exception as e:
            print(f"Error saving macros: {e}")
            return False
    
    def save_session_log(self, username, log_data, extra_text=''):
        """Save session log"""
        try:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            extra_suffix = f"_{extra_text}" if extra_text.strip() else ""
            filename = f"{username}_{timestamp}{extra_suffix}.txt"
            
            log_path = os.path.join(self.logs_dir, filename)
            
            with open(log_path, 'w') as f:
                f.write(f"Session log for {username}\n")
                f.write(f"Started: {datetime.now().isoformat()}\n")
                f.write(f"Extra text: {extra_text}\n")
                f.write("-" * 50 + "\n\n")
                f.write(log_data)
            
            return True
        except Exception as e:
            print(f"Error saving log: {e}")
            return False
    
    def list_user_logs(self, username):
        """List user's session logs"""
        try:
            logs = []
            for filename in os.listdir(self.logs_dir):
                if filename.startswith(f"{username}_") and filename.endswith('.txt'):
                    file_path = os.path.join(self.logs_dir, filename)
                    stat = os.stat(file_path)
                    logs.append({
                        'filename': filename,
                        'size': stat.st_size,
                        'created': datetime.fromtimestamp(stat.st_ctime).isoformat(),
                        'modified': datetime.fromtimestamp(stat.st_mtime).isoformat()
                    })
            
            # Sort by creation time, newest first
            logs.sort(key=lambda x: x['created'], reverse=True)
            return logs
        except Exception as e:
            print(f"Error listing logs: {e}")
            return []
    
    def get_log_path(self, username, log_filename):
        """Get full path to log file"""
        # Security check: ensure filename starts with username
        if not log_filename.startswith(f"{username}_"):
            return None
        
        log_path = os.path.join(self.logs_dir, log_filename)
        return log_path if os.path.exists(log_path) else None
