# Browser-Based Serial Terminal

A modern web-based serial terminal with macro support, session recording, and user authentication. Built with Python Flask backend and vanilla JavaScript frontend using Web Serial API.

## Demo
A demo is available on https://h3.nuclearrambo.com:5000

## Features

- **Serial Communication**: Direct browser-to-serial device communication using Web Serial API
- **User Authentication**: Simple username/password system with JSON file storage
- **Macro Management**: Create, edit, delete, and execute macros with import/export functionality
- **Session Recording**: Record and download serial communication sessions
- **Hex Support**: Send hex values using `$XX` format (e.g., `$0A` for line feed)
- **Auto-append CR**: Automatically appends `\r` to sent commands
- **Responsive UI**: Clean, compact interface optimized for terminal use
- **Docker Deployment**: Easy deployment with Docker and docker-compose

## Browser Compatibility

This application requires a browser that supports the Web Serial API:
- **Chrome 89+** (recommended)
- **Edge 89+**
- **Opera 75+**

**Note**: Firefox and Safari do not support Web Serial API.

## Quick Start with Docker

### Option 1: Using Docker Compose (Recommended)

1. **Clone and build**:
   ```bash
   git clone <repository-url>
   cd web_term
   docker-compose up --build
   ```

2. **Access the application**:
   Open your browser and go to `https://localhost:5000`
   
   **Note**: The application uses HTTPS with a self-signed certificate. You may need to:
   - Click "Advanced" if you see a security warning
   - Click "Proceed to localhost (unsafe)" to continue
   - This is safe for local development

### Option 2: Using Docker Commands

1. **Build the image**:
   ```bash
   docker build -t serial-terminal .
   ```

2. **Create data directory**:
   ```bash
   mkdir -p data/users data/macros data/logs
   ```

3. **Run the container**:
   ```bash
   docker run -d \
     --name serial-terminal \
     -p 5000:5000 \
     -v $(pwd)/data:/app/data \
     serial-terminal
   ```

4. **Access the application**:
   Open your browser and go to `https://localhost:5000`
   
   **Note**: The application uses HTTPS with a self-signed certificate. You may need to:
   - Click "Advanced" if you see a security warning
   - Click "Proceed to localhost (unsafe)" to continue
   - This is safe for local development

### First Time Setup

1. **Register a new user**:
   - Click "Register" on the login page
   - Enter username and password
   - Click "Register"

2. **Connect to serial device**:
   - Select baud rate from dropdown
   - Click "Connect"
   - Choose your serial device from the browser dialog

## Manual Installation

### Prerequisites
- Python 3.11+
- Modern browser with Web Serial API support

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python app.py
```

### Frontend
The frontend is served as static files by the Flask backend. No additional setup required.

## Usage Guide

### Serial Communication

1. **Connect to Device**:
   - Select appropriate baud rate from dropdown
   - Click "Connect" button
   - Choose your serial device from browser dialog

2. **Send Commands**:
   - Type commands in the input field
   - Press Enter or click "Send"
   - Commands are automatically appended with `\r`

3. **Hex Format**:
   - Use `$XX` format for hex values
   - Example: `$0A` sends line feed (0x0A)
   - Example: `$FE` sends 0xFE

### Macro Management

1. **Create Macros**:
   - Click "Add Macro" button
   - Enter macro name and content
   - Use `$XX` format for hex values in macros
   - Click "Save"

2. **Execute Macros**:
   - Click "Execute" button on any macro
   - Macro content is sent to serial device

3. **Import/Export**:
   - Click "Export" to download macros as JSON
   - Click "Import" to upload macro JSON file

### Session Recording

1. **Start Recording**:
   - Enter optional session description
   - Click "Start Recording"
   - All TX/RX data is logged with timestamps

2. **Stop Recording**:
   - Click "Stop Recording"
   - Session is automatically saved to server

3. **Download Logs**:
   - Logs are saved as text files on server
   - Format: `{username}_{timestamp}_{description}.txt`

## File Structure

```
web_term/
├── backend/
│   ├── app.py              # Flask application
│   ├── storage.py          # File storage management
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Main HTML page
│   ├── styles.css          # CSS styles
│   └── app.js              # JavaScript application
├── data/                   # Runtime data (created automatically)
│   ├── users.json          # User credentials
│   ├── macros/             # User macro files
│   └── logs/               # Session log files
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/register` - User registration

### Macros
- `GET /api/macros/{username}` - Get user macros
- `POST /api/macros/{username}` - Save user macros
- `GET /api/download/macros/{username}` - Download macros as JSON
- `POST /api/upload/macros/{username}` - Upload macros JSON

### Session Logs
- `POST /api/logs/{username}` - Save session log
- `GET /api/logs/{username}` - List user logs
- `GET /api/logs/{username}/{filename}` - Download specific log

## Configuration

### Environment Variables
- `FLASK_ENV`: Set to `production` for production deployment
- `FLASK_APP`: Path to Flask application (default: `backend/app.py`)

### Data Storage
- User data: `data/users.json`
- Macros: `data/macros/{username}.json`
- Logs: `data/logs/{username}_{timestamp}_{description}.txt`

## Security Notes

- This application uses simple SHA-256 password hashing
- Not suitable for high-security environments
- All data is stored in plain text files
- Use HTTPS in production environments

## Troubleshooting

### Web Serial API Not Supported Error

If you see "Web Serial API not supported" even with Chrome/Edge:

1. **Check Browser Version**:
   - Chrome: Must be version 89 or higher
   - Edge: Must be version 89 or higher
   - Check: `chrome://version/` or `edge://version/`

2. **Check Security Context**:
   - Web Serial API requires HTTPS or localhost
   - The application now runs on HTTPS by default
   - Access via `https://localhost:5000` (not HTTP)
   - Accept the self-signed certificate when prompted

3. **Check Browser Console**:
   - Open Developer Tools (F12)
   - Look for diagnostic messages starting with "=== Web Serial API Diagnostic ==="
   - This will show exactly why the API is not available

4. **Enable Web Serial API** (if disabled):
   - Chrome: Go to `chrome://flags/#enable-experimental-web-platform-features` and enable
   - Edge: Go to `edge://flags/#enable-experimental-web-platform-features` and enable
   - Restart browser after enabling

5. **Check Browser Settings**:
   - Ensure the site has permission to access serial ports
   - Check `chrome://settings/content/serialPorts` or `edge://settings/content/serialPorts`

### Serial Connection Issues
- Ensure browser supports Web Serial API
- Check device permissions in browser
- Try different baud rates
- Verify device is not in use by other applications

### Performance Issues
- Terminal is limited to last 1000 lines for performance
- Large session logs may take time to save
- Clear terminal periodically for better performance

### Docker Issues
- Ensure port 5000 is not in use
- Check Docker daemon is running
- Verify file permissions for data directory

## Docker Management Commands

### Container Management
```bash
# Start the application
docker-compose up -d

# Stop the application
docker-compose down

# View logs
docker-compose logs -f

# Restart the application
docker-compose restart

# Rebuild and restart
docker-compose up --build -d
```

### Individual Docker Commands
```bash
# Build the image
docker build -t serial-terminal .

# Run container in foreground (for debugging)
docker run -it --rm -p 5000:5000 -v $(pwd)/data:/app/data serial-terminal

# Run container in background
docker run -d --name serial-terminal -p 5000:5000 -v $(pwd)/data:/app/data serial-terminal

# Stop container
docker stop serial-terminal

# Remove container
docker rm serial-terminal

# View container logs
docker logs -f serial-terminal

# Execute shell in running container
docker exec -it serial-terminal /bin/bash

# Copy files to/from container
docker cp serial-terminal:/app/data/users.json ./backup_users.json
docker cp ./new_file.txt serial-terminal:/app/
```

### Data Management
```bash
# Backup data directory
tar -czf serial-terminal-backup-$(date +%Y%m%d).tar.gz data/

# Restore data directory
tar -xzf serial-terminal-backup-20240101.tar.gz

# View data files
ls -la data/
ls -la data/macros/
ls -la data/logs/

# Clean old logs (optional)
find data/logs/ -name "*.txt" -mtime +30 -delete
```

### Troubleshooting Docker Issues
```bash
# Check if container is running
docker ps

# Check container status
docker inspect serial-terminal

# Check port binding
docker port serial-terminal

# View resource usage
docker stats serial-terminal

# Check container logs for errors
docker logs serial-terminal 2>&1 | grep -i error

# Remove all containers and images (cleanup)
docker system prune -a
```

## Development

### Running in Development Mode
```bash
cd backend
export FLASK_ENV=development
python app.py
```

### Adding New Features
1. Backend: Add endpoints in `app.py`
2. Frontend: Add UI elements in `index.html` and `styles.css`
3. JavaScript: Add functionality in `app.js`

## License

This project is open source. Feel free to modify and distribute as needed.

## Support

For issues and questions:
1. Check browser compatibility
2. Verify Web Serial API support
3. Check browser console for errors
4. Ensure proper Docker setup
