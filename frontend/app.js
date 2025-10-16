// Global state
let currentUser = null;
let serialPort = null;
let reader = null;
let writer = null;
let isRecording = false;
let sessionLog = [];
let macros = [];
let rxBuffer = ''; // Buffer for incoming RX data

// DOM elements (will be initialized after DOM is ready)
let loginSection, mainInterface, usernameInput, passwordInput, loginBtn, registerBtn;
let logoutBtn, currentUserSpan, connectBtn, disconnectBtn, connectionStatus;
let baudRateSelect, terminal, commandInput, sendBtn, clearBtn;
let startRecordingBtn, stopRecordingBtn, recordingStatus, sessionExtraText;
let macrosList, addMacroBtn, importMacrosBtn, exportMacrosBtn;
let macroModal, modalTitle, macroNameInput, macroContentInput;
let saveMacroBtn, cancelMacroBtn, fileInput, diagnosticBtn;

// Initialize app with optimized loading
document.addEventListener('DOMContentLoaded', function() {
    // Initialize DOM element references first
    initializeDOMElements();
    
    // Immediate initialization for critical features
    initializeCriticalFeatures();
    
    // Defer non-critical features
    setTimeout(initializeNonCriticalFeatures, 0);
});

function initializeDOMElements() {
    // Initialize all DOM element references
    loginSection = document.getElementById('loginSection');
    mainInterface = document.getElementById('mainInterface');
    usernameInput = document.getElementById('username');
    passwordInput = document.getElementById('password');
    loginBtn = document.getElementById('loginBtn');
    registerBtn = document.getElementById('registerBtn');
    logoutBtn = document.getElementById('logoutBtn');
    currentUserSpan = document.getElementById('currentUser');
    connectBtn = document.getElementById('connectBtn');
    disconnectBtn = document.getElementById('disconnectBtn');
    connectionStatus = document.getElementById('connectionStatus');
    baudRateSelect = document.getElementById('baudRate');
    terminal = document.getElementById('terminal');
    commandInput = document.getElementById('commandInput');
    sendBtn = document.getElementById('sendBtn');
    clearBtn = document.getElementById('clearBtn');
    startRecordingBtn = document.getElementById('startRecordingBtn');
    stopRecordingBtn = document.getElementById('stopRecordingBtn');
    recordingStatus = document.getElementById('recordingStatus');
    sessionExtraText = document.getElementById('sessionExtraText');
    macrosList = document.getElementById('macrosList');
    addMacroBtn = document.getElementById('addMacroBtn');
    importMacrosBtn = document.getElementById('importMacrosBtn');
    exportMacrosBtn = document.getElementById('exportMacrosBtn');
    macroModal = document.getElementById('macroModal');
    modalTitle = document.getElementById('modalTitle');
    macroNameInput = document.getElementById('macroName');
    macroContentInput = document.getElementById('macroContent');
    saveMacroBtn = document.getElementById('saveMacroBtn');
    cancelMacroBtn = document.getElementById('cancelMacroBtn');
    fileInput = document.getElementById('fileInput');
    diagnosticBtn = document.getElementById('diagnosticBtn');
}

function initializeCriticalFeatures() {
    // Check if user is already logged in (critical for UI state)
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = savedUser;
        showMainInterface();
    }
    
    // Set up critical event listeners
    setupCriticalEventListeners();
}

function initializeNonCriticalFeatures() {
    // Set up remaining event listeners first (needed for UI)
    setupNonCriticalEventListeners();
    
    // Defer Web Serial API check (non-critical for initial load)
    setTimeout(checkSerialAPISupport, 100);
    
    // Load macros if user is logged in (non-critical)
    if (currentUser) {
        loadMacros();
    }
}

function setupCriticalEventListeners() {
    // Only the most essential event listeners
    loginBtn.addEventListener('click', handleLogin);
    registerBtn.addEventListener('click', handleRegister);
    passwordInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') handleLogin();
    });
}

function setupNonCriticalEventListeners() {
    // All other event listeners
    logoutBtn.addEventListener('click', handleLogout);
    connectBtn.addEventListener('click', connectSerial);
    disconnectBtn.addEventListener('click', disconnectSerial);
    sendBtn.addEventListener('click', sendCommand);
    clearBtn.addEventListener('click', clearTerminal);
    startRecordingBtn.addEventListener('click', startRecording);
    stopRecordingBtn.addEventListener('click', stopRecording);
    addMacroBtn.addEventListener('click', showMacroModal);
    importMacrosBtn.addEventListener('click', () => fileInput.click());
    exportMacrosBtn.addEventListener('click', exportMacros);
    saveMacroBtn.addEventListener('click', saveMacro);
    cancelMacroBtn.addEventListener('click', hideMacroModal);
    fileInput.addEventListener('change', handleFileImport);
    diagnosticBtn.addEventListener('click', showDiagnosticInfo);

    // Enter key handling for command input
    commandInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') sendCommand();
    });

    // Modal click outside to close
    macroModal.addEventListener('click', function(e) {
        if (e.target === macroModal) hideMacroModal();
    });
}

// Authentication functions
async function handleLogin() {
    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        alert('Please enter username and password');
        return;
    }

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            currentUser = username;
            localStorage.setItem('currentUser', username);
            showMainInterface();
            loadMacros();
            clearLoginForm();
        } else {
            alert(data.error || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed: ' + error.message);
    }
}

async function handleRegister() {
    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        alert('Please enter username and password');
        return;
    }

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            alert('Registration successful! You can now login.');
        } else {
            alert(data.error || 'Registration failed');
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('Registration failed: ' + error.message);
    }
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    localStorage.removeItem('macros');
    showLoginInterface();
    if (serialPort) {
        disconnectSerial();
    }
}

function showLoginInterface() {
    loginSection.classList.remove('hidden');
    mainInterface.classList.add('hidden');
}

function showMainInterface() {
    loginSection.classList.add('hidden');
    mainInterface.classList.remove('hidden');
    currentUserSpan.textContent = currentUser;
}

function clearLoginForm() {
    usernameInput.value = '';
    passwordInput.value = '';
}

// Serial communication functions
async function connectSerial() {
    try {
        // Check for Web Serial API support
        if (!('serial' in navigator)) {
            alert('Web Serial API not supported. Please use Chrome 89+ or Edge 89+ browser.');
            return;
        }

        // Check if we're in a secure context
        if (!window.isSecureContext) {
            alert('Web Serial API requires HTTPS or localhost. Please access this page via HTTPS or localhost.');
            return;
        }

        // Check if the API is available (some browsers disable it in certain contexts)
        if (!navigator.serial.requestPort) {
            alert('Web Serial API is not available. Please ensure you are using Chrome 89+ or Edge 89+ and the API is enabled.');
            return;
        }

        console.log('Web Serial API is available, requesting port...');
        
        const port = await navigator.serial.requestPort();
        const baudRate = parseInt(baudRateSelect.value);
        
        console.log('Port selected, opening with baud rate:', baudRate);
        await port.open({ baudRate });
        
        serialPort = port;
        writer = port.writable.getWriter();
        reader = port.readable.getReader();
        
        updateConnectionStatus(true);
        startReading();
        
        appendToTerminal('Connected to serial port\n', 'normal', true);
        
        // Log connection event if recording
        if (isRecording) {
            logToSession('SYSTEM', 'Connected to serial port');
        }
    } catch (error) {
        console.error('Connection error:', error);
        if (error.name === 'NotAllowedError') {
            alert('Serial port access denied. Please allow access when prompted.');
        } else if (error.name === 'NotFoundError') {
            alert('No serial port selected or available.');
        } else {
            alert('Failed to connect: ' + error.message);
        }
    }
}

async function disconnectSerial() {
    try {
        if (reader) {
            reader.releaseLock();
            reader = null;
        }
        if (writer) {
            writer.releaseLock();
            writer = null;
        }
        if (serialPort) {
            await serialPort.close();
            serialPort = null;
        }
        
        // Flush any remaining buffer data
        if (rxBuffer.length > 0) {
            appendToTerminal(rxBuffer, 'rx', true);
            // Log any remaining RX data if recording
            if (isRecording) {
                logToSession('RX', rxBuffer);
            }
            rxBuffer = '';
        }
        
        updateConnectionStatus(false);
        appendToTerminal('Disconnected from serial port\n', 'normal', true);
        
        // Log disconnection event if recording
        if (isRecording) {
            logToSession('SYSTEM', 'Disconnected from serial port');
        }
    } catch (error) {
        console.error('Disconnect error:', error);
    }
}

function updateConnectionStatus(connected) {
    if (connected) {
        connectionStatus.textContent = 'Connected';
        connectionStatus.classList.add('connected');
        connectBtn.disabled = true;
        disconnectBtn.disabled = false;
        commandInput.disabled = false;
        sendBtn.disabled = false;
    } else {
        connectionStatus.textContent = 'Disconnected';
        connectionStatus.classList.remove('connected');
        connectBtn.disabled = false;
        disconnectBtn.disabled = true;
        commandInput.disabled = true;
        sendBtn.disabled = true;
    }
}

async function startReading() {
    try {
        while (reader) {
            const { value, done } = await reader.read();
            if (done) break;
            
            const text = new TextDecoder().decode(value);
            rxBuffer += text;
            
            // Process complete packets (ending with \r\n)
            let packetEndIndex;
            while ((packetEndIndex = rxBuffer.indexOf('\r\n')) !== -1) {
                const packet = rxBuffer.substring(0, packetEndIndex + 2); // Include \r\n
                rxBuffer = rxBuffer.substring(packetEndIndex + 2); // Remove processed packet
                
                // Add timestamp only for complete packets
                appendToTerminal(packet, 'rx', true);
                
                // Log RX data to session if recording
                if (isRecording) {
                    logToSession('RX', packet);
                }
            }
        }
    } catch (error) {
        console.error('Reading error:', error);
        if (serialPort) {
            disconnectSerial();
        }
    }
}

async function sendCommand() {
    const command = commandInput.value;
    if (!command || !writer) return;

    try {
        // Process hex format ($XX -> hex byte)
        const processedCommand = processHexFormat(command);
        // Append \r as specified
        const finalCommand = processedCommand + '\r';
        
        const data = new TextEncoder().encode(finalCommand);
        await writer.write(data);
        
        appendToTerminal(finalCommand, 'tx', true);
        commandInput.value = '';
        
        // Log to session if recording
        if (isRecording) {
            logToSession('TX', finalCommand);
        }
    } catch (error) {
        console.error('Send error:', error);
        alert('Failed to send command: ' + error.message);
    }
}

function processHexFormat(text) {
    // Convert $XX format to actual hex bytes
    return text.replace(/\$([0-9A-Fa-f]{2})/g, (match, hex) => {
        return String.fromCharCode(parseInt(hex, 16));
    });
}

function appendToTerminal(text, type = 'normal', addTimestamp = false) {
    let line = '';
    
    if (addTimestamp) {
        const timestamp = new Date().toLocaleTimeString();
        let prefix = '';
        
        if (type === 'tx') {
            prefix = '[TX] ';
        } else if (type === 'rx') {
            prefix = '[RX] ';
        }
        
        // Process the text to handle line breaks properly
        let processedText = text;
        
        // For TX: ensure it ends with a newline
        if (type === 'tx') {
            // Remove any existing trailing newlines first
            processedText = processedText.replace(/\r?\n?$/, '');
            // Add a newline at the end
            processedText += '\n';
        }
        
        // For RX: ensure it starts on a new line if there's no trailing newline from previous content
        if (type === 'rx') {
            // Check if the last character in terminal is not a newline
            const currentContent = terminal.textContent;
            if (currentContent.length > 0 && !currentContent.endsWith('\n')) {
                // Add a newline before RX content
                processedText = '\n' + processedText;
            }
        }
        
        line = `[${timestamp}] ${prefix}${processedText}`;
    } else {
        // No timestamp, just add the text directly
        line = text;
    }
    
    terminal.textContent += line;
    
    // Auto-scroll to bottom
    terminal.scrollTop = terminal.scrollHeight;
    
    // Limit terminal size for performance (keep last 1000 lines)
    const lines = terminal.textContent.split('\n');
    if (lines.length > 1000) {
        terminal.textContent = lines.slice(-1000).join('\n');
    }
}

function clearTerminal() {
    terminal.textContent = '';
}

// Session recording functions
function startRecording() {
    const extraText = sessionExtraText.value.trim();
    isRecording = true;
    sessionLog = [];
    
    updateRecordingStatus(true);
    appendToTerminal(`Started recording session${extraText ? ': ' + extraText : ''}\n`, 'normal', true);
    
    // Log recording start event
    logToSession('SYSTEM', `Started recording session${extraText ? ': ' + extraText : ''}`);
}

function stopRecording() {
    isRecording = false;
    updateRecordingStatus(false);
    
    if (sessionLog.length > 0) {
        saveSessionLog();
    }
    
    appendToTerminal('Stopped recording session\n', 'normal', true);
    
    // Log recording stop event
    logToSession('SYSTEM', 'Stopped recording session');
}

function updateRecordingStatus(recording) {
    if (recording) {
        recordingStatus.textContent = 'Recording';
        recordingStatus.classList.add('recording');
        startRecordingBtn.disabled = true;
        stopRecordingBtn.disabled = false;
    } else {
        recordingStatus.textContent = 'Not recording';
        recordingStatus.classList.remove('recording');
        startRecordingBtn.disabled = false;
        stopRecordingBtn.disabled = true;
    }
}

function logToSession(type, data) {
    if (isRecording) {
        const timestamp = new Date().toISOString();
        sessionLog.push(`[${timestamp}] ${type}: ${data}`);
    }
}

async function saveSessionLog() {
    if (!currentUser || sessionLog.length === 0) return;
    
    try {
        const extraText = sessionExtraText.value.trim();
        const logData = sessionLog.join('\n');
        
        const response = await fetch(`/api/logs/${currentUser}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                log_data: logData, 
                extra_text: extraText 
            })
        });
        
        const data = await response.json();
        if (data.success) {
            appendToTerminal(`Session log saved (${sessionLog.length} entries)\n`, 'normal', true);
            logToSession('SYSTEM', `Session log saved (${sessionLog.length} entries)`);
        } else {
            appendToTerminal(`Failed to save session log: ${data.error}\n`, 'normal', true);
            logToSession('SYSTEM', `Failed to save session log: ${data.error}`);
        }
    } catch (error) {
        console.error('Save log error:', error);
        appendToTerminal(`Failed to save session log: ${error.message}\n`, 'normal', true);
        logToSession('SYSTEM', `Failed to save session log: ${error.message}`);
    }
}

// Macro functions
async function loadMacros() {
    if (!currentUser) return;
    
    try {
        // Load from localStorage first (immediate)
        const savedMacros = localStorage.getItem('macros');
        if (savedMacros) {
            macros = JSON.parse(savedMacros);
            renderMacros();
        }
        
        // Sync with server asynchronously (non-blocking)
        fetch(`/api/macros/${currentUser}`)
            .then(response => {
                if (response.ok) {
                    return response.json();
                }
                throw new Error('Failed to fetch macros');
            })
            .then(data => {
                macros = data.macros || [];
                localStorage.setItem('macros', JSON.stringify(macros));
                renderMacros();
            })
            .catch(error => {
                console.error('Load macros error:', error);
                // Continue with localStorage data if server fails
            });
    } catch (error) {
        console.error('Load macros error:', error);
    }
}

async function saveMacros() {
    if (!currentUser) return;
    
    try {
        const response = await fetch(`/api/macros/${currentUser}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ macros })
        });
        
        if (response.ok) {
            localStorage.setItem('macros', JSON.stringify(macros));
        }
    } catch (error) {
        console.error('Save macros error:', error);
    }
}

function renderMacros() {
    macrosList.innerHTML = '';
    
    macros.forEach((macro, index) => {
        const macroElement = document.createElement('div');
        macroElement.className = 'macro-item';
        macroElement.innerHTML = `
            <div class="macro-name" onclick="executeMacro(${index})" title="Click to execute">${macro.name}</div>
            <div class="macro-actions">
                <button onclick="editMacro(${index})" title="Edit macro">✏️</button>
                <button class="delete-btn" onclick="deleteMacro(${index})" title="Delete macro">🗑️</button>
            </div>
        `;
        macrosList.appendChild(macroElement);
    });
}

function executeMacro(index) {
    const macro = macros[index];
    if (!macro || !writer) return;
    
    try {
        const processedContent = processHexFormat(macro.content);
        const finalCommand = processedContent + '\r';
        
        const data = new TextEncoder().encode(finalCommand);
        writer.write(data);
        
        appendToTerminal(`[MACRO] ${macro.name}: ${finalCommand}`, 'tx', true);
        
        if (isRecording) {
            logToSession('MACRO', `${macro.name}: ${finalCommand}`);
        }
    } catch (error) {
        console.error('Execute macro error:', error);
        alert('Failed to execute macro: ' + error.message);
    }
}

function editMacro(index) {
    const macro = macros[index];
    if (!macro) return;
    
    // Store the index for saving first
    saveMacroBtn.dataset.index = index;
    
    // Load the data
    modalTitle.textContent = 'Edit Macro';
    macroNameInput.value = macro.name;
    macroContentInput.value = macro.content;
    
    // Show modal after data is loaded
    showMacroModal();
}

function deleteMacro(index) {
    if (confirm('Are you sure you want to delete this macro?')) {
        macros.splice(index, 1);
        saveMacros();
        renderMacros();
    }
}

function showMacroModal() {
    modalTitle.textContent = 'Add Macro';
    macroNameInput.value = '';
    macroContentInput.value = '';
    saveMacroBtn.dataset.index = '';
    macroModal.classList.remove('hidden');
    macroNameInput.focus();
}

function hideMacroModal() {
    macroModal.classList.add('hidden');
}

function saveMacro() {
    const name = macroNameInput.value.trim();
    const content = macroContentInput.value.trim();
    
    if (!name || !content) {
        alert('Please enter both name and content');
        return;
    }
    
    const macro = { name, content };
    const index = saveMacroBtn.dataset.index;
    
    if (index !== '') {
        // Edit existing macro
        macros[parseInt(index)] = macro;
    } else {
        // Add new macro
        macros.push(macro);
    }
    
    saveMacros();
    renderMacros();
    hideMacroModal();
}

async function exportMacros() {
    if (!currentUser || macros.length === 0) {
        alert('No macros to export');
        return;
    }
    
    try {
        const response = await fetch(`/api/download/macros/${currentUser}`);
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `macros_${currentUser}_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } else {
            alert('Failed to export macros');
        }
    } catch (error) {
        console.error('Export macros error:', error);
        alert('Failed to export macros: ' + error.message);
    }
}

function handleFileImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const data = JSON.parse(e.target.result);
            const importedMacros = data.macros || [];
            
            if (importedMacros.length === 0) {
                alert('No macros found in file');
                return;
            }
            
            // Merge with existing macros
            macros = [...macros, ...importedMacros];
            await saveMacros();
            renderMacros();
            
            alert(`Imported ${importedMacros.length} macros successfully`);
        } catch (error) {
            console.error('Import error:', error);
            alert('Failed to import macros: Invalid file format');
        }
    };
    reader.readAsText(file);
    
    // Reset file input
    event.target.value = '';
}

// Web Serial API diagnostic function
function checkSerialAPISupport() {
    console.log('=== Web Serial API Diagnostic ===');
    console.log('User Agent:', navigator.userAgent);
    console.log('Secure Context:', window.isSecureContext);
    console.log('Protocol:', window.location.protocol);
    console.log('Host:', window.location.host);
    console.log('Origin:', window.location.origin);
    
    // Check for specific browser versions
    const userAgent = navigator.userAgent;
    const isChrome = userAgent.includes('Chrome') && !userAgent.includes('Edg');
    const isEdge = userAgent.includes('Edg');
    const isOpera = userAgent.includes('OPR') || userAgent.includes('Opera');
    
    console.log('Browser Detection:');
    console.log('- Chrome:', isChrome);
    console.log('- Edge:', isEdge);
    console.log('- Opera:', isOpera);
    
    // Extract version numbers
    if (isChrome) {
        const chromeMatch = userAgent.match(/Chrome\/(\d+)/);
        console.log('- Chrome Version:', chromeMatch ? chromeMatch[1] : 'Unknown');
    }
    if (isEdge) {
        const edgeMatch = userAgent.match(/Edg\/(\d+)/);
        console.log('- Edge Version:', edgeMatch ? edgeMatch[1] : 'Unknown');
    }
    
    // Check for Web Serial API
    if ('serial' in navigator) {
        console.log('✅ Web Serial API is available');
        console.log('requestPort available:', typeof navigator.serial.requestPort);
        console.log('getPorts available:', typeof navigator.serial.getPorts);
        
        // Test if we can call getPorts (this doesn't require user permission)
        if (navigator.serial.getPorts) {
            navigator.serial.getPorts().then(ports => {
                console.log('Previously granted ports:', ports.length);
            }).catch(err => {
                console.log('Error getting ports:', err);
            });
        }
        
        // Additional Edge-specific checks
        if (isEdge) {
            console.log('Edge-specific checks:');
            console.log('- navigator.serial:', navigator.serial);
            console.log('- navigator.serial.requestPort:', navigator.serial.requestPort);
            console.log('- navigator.serial.getPorts:', navigator.serial.getPorts);
            
            // Check if the API is actually functional
            try {
                if (typeof navigator.serial.requestPort === 'function') {
                    console.log('✅ requestPort is a function');
                } else {
                    console.log('❌ requestPort is not a function:', typeof navigator.serial.requestPort);
                }
            } catch (e) {
                console.log('❌ Error checking requestPort:', e);
            }
        }
    } else {
        console.log('❌ Web Serial API is NOT available');
        console.log('This usually means:');
        console.log('1. Browser does not support Web Serial API (Chrome 89+, Edge 89+)');
        console.log('2. Browser is in an unsupported context (e.g., iframe, extension)');
        console.log('3. Web Serial API is disabled in browser settings');
        console.log('4. Edge-specific: Web Serial API might be behind a flag');
        
        if (isEdge) {
            console.log('Edge-specific troubleshooting:');
            console.log('1. Go to edge://flags/#enable-experimental-web-platform-features');
            console.log('2. Enable "Experimental Web Platform features"');
            console.log('3. Restart Edge');
            console.log('4. Try accessing via localhost instead of IP address');
        }
    }
    
    // Check for other potential issues
    console.log('Additional checks:');
    console.log('- window.isSecureContext:', window.isSecureContext);
    console.log('- location.protocol:', window.location.protocol);
    console.log('- location.hostname:', window.location.hostname);
    
    if (!window.isSecureContext) {
        console.log('❌ NOT in secure context - Web Serial API requires HTTPS or localhost');
    }
    
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        console.log('❌ Not localhost or HTTPS - Web Serial API may not work');
    }
    
    console.log('================================');
}

// Show diagnostic information in a popup
function showDiagnosticInfo() {
    const userAgent = navigator.userAgent;
    const isChrome = userAgent.includes('Chrome') && !userAgent.includes('Edg');
    const isEdge = userAgent.includes('Edg');
    const isOpera = userAgent.includes('OPR') || userAgent.includes('Opera');
    
    let browserInfo = 'Unknown Browser';
    let version = 'Unknown';
    
    if (isChrome) {
        const chromeMatch = userAgent.match(/Chrome\/(\d+)/);
        browserInfo = 'Chrome';
        version = chromeMatch ? chromeMatch[1] : 'Unknown';
    } else if (isEdge) {
        const edgeMatch = userAgent.match(/Edg\/(\d+)/);
        browserInfo = 'Edge';
        version = edgeMatch ? edgeMatch[1] : 'Unknown';
    } else if (isOpera) {
        const operaMatch = userAgent.match(/(?:OPR|Opera)\/(\d+)/);
        browserInfo = 'Opera';
        version = operaMatch ? operaMatch[1] : 'Unknown';
    }
    
    const hasSerialAPI = 'serial' in navigator;
    const isSecureContext = window.isSecureContext;
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    
    let diagnosticText = `Web Serial API Diagnostic\n\n`;
    diagnosticText += `Browser: ${browserInfo} ${version}\n`;
    diagnosticText += `User Agent: ${userAgent}\n\n`;
    diagnosticText += `Web Serial API: ${hasSerialAPI ? '✅ Available' : '❌ Not Available'}\n`;
    diagnosticText += `Secure Context: ${isSecureContext ? '✅ Yes' : '❌ No'}\n`;
    diagnosticText += `Protocol: ${protocol}\n`;
    diagnosticText += `Hostname: ${hostname}\n\n`;
    
    if (!hasSerialAPI) {
        diagnosticText += `Troubleshooting Steps:\n`;
        diagnosticText += `1. Ensure you're using Chrome 89+ or Edge 89+\n`;
        diagnosticText += `2. Access via localhost (not IP address)\n`;
        diagnosticText += `3. For Edge: Enable experimental features\n`;
        diagnosticText += `   - Go to edge://flags/#enable-experimental-web-platform-features\n`;
        diagnosticText += `   - Enable "Experimental Web Platform features"\n`;
        diagnosticText += `   - Restart Edge\n`;
        diagnosticText += `4. Check browser console (F12) for detailed logs\n`;
    } else {
        diagnosticText += `✅ Web Serial API is available!\n`;
        diagnosticText += `Try clicking the Connect button.`;
    }
    
    alert(diagnosticText);
    
    // Also log to console for detailed debugging
    checkSerialAPISupport();
}
