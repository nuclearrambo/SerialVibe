import os

class Config:
    """Configuration settings for the Serial Terminal application"""
    
    # Flask configuration
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-change-in-production'
    
    # Data storage paths
    DATA_DIR = 'data'
    USERS_FILE = os.path.join(DATA_DIR, 'users.json')
    MACROS_DIR = os.path.join(DATA_DIR, 'macros')
    LOGS_DIR = os.path.join(DATA_DIR, 'logs')
    
    # Application settings
    MAX_TERMINAL_LINES = 1000
    SUPPORTED_BAUD_RATES = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600]
    
    # Security settings
    PASSWORD_HASH_ALGORITHM = 'sha256'
    
    # File upload settings
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max file size
    
    @staticmethod
    def init_app(app):
        """Initialize application with config"""
        # Create data directories if they don't exist
        os.makedirs(Config.DATA_DIR, exist_ok=True)
        os.makedirs(Config.MACROS_DIR, exist_ok=True)
        os.makedirs(Config.LOGS_DIR, exist_ok=True)
