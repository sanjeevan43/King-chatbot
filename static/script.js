// Configuration
const API_BASE_URL = 'https://king-chatbot-backend.vercel.app';

// Global state
let authToken = null;
let isLoading = false;

// Security functions
function sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    return input
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
}

function validateInput(input, maxLength = 1000) {
    if (!input || typeof input !== 'string') return false;
    return input.trim().length > 0 && input.length <= maxLength;
}

// Storage keys
const TOKEN_KEY = 'token';
const THEME_KEY = 'ai-theme';
const CHAT_KEY = 'ai-chat-messages';

// Authentication Functions
async function handleRegister() {
    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMsg');
    const registerBtn = document.getElementById('registerBtn');
    
    if (!username || !email || !password) {
        showError('Please fill in all fields');
        return;
    }
    
    setLoading(registerBtn, true);
    
    try {
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        
        if (response.ok) {
            alert('Registration successful! Please login.');
            window.location.href = 'login.html';
        } else {
            const data = await response.json();
            showError(data.detail || 'Registration failed');
        }
    } catch (error) {
        showError('Network error. Please try again.');
    } finally {
        setLoading(registerBtn, false);
    }
}

async function handleLogin() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMsg');
    const loginBtn = document.getElementById('loginBtn');
    
    if (!username || !password) {
        showError('Please fill in all fields');
        return;
    }
    
    setLoading(loginBtn, true);
    
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        if (response.ok) {
            const data = await response.json();
            localStorage.setItem(TOKEN_KEY, data.access_token);
            localStorage.removeItem('isGuest');
            window.location.href = 'chat.html';
        } else {
            const data = await response.json();
            showError(data.detail || 'Login failed');
        }
    } catch (error) {
        showError('Network error. Please try again.');
    } finally {
        setLoading(loginBtn, false);
    }
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Sign out from Firebase if Google authenticated
        if (localStorage.getItem('googleAuth') && typeof firebase !== 'undefined') {
            firebase.auth().signOut();
        }
        
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(CHAT_KEY);
        localStorage.removeItem('isGuest');
        localStorage.removeItem('googleAuth');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('userPicture');
        
        window.location.href = 'index.html';
    }
}

// Chat Functions
async function initializeChat() {
    authToken = localStorage.getItem(TOKEN_KEY);
    const isGoogleAuth = localStorage.getItem('googleAuth');
    
    if (!authToken && !isGoogleAuth) {
        window.location.href = 'login.html';
        return;
    }
    
    loadSettings();
    setupEventListeners();
    loadChatHistory();
    showWelcomeMessage();
}

function setupEventListeners() {
    // Chat
    document.getElementById('sendButton').addEventListener('click', sendMessage);
    document.getElementById('messageInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // Header buttons
    if (document.getElementById('logoutBtn')) document.getElementById('logoutBtn').addEventListener('click', logout);
    if (document.getElementById('themeToggle')) document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    if (document.getElementById('memoryBtn')) document.getElementById('memoryBtn').addEventListener('click', () => openModal('memoryModal'));
    if (document.getElementById('historyBtn')) document.getElementById('historyBtn').addEventListener('click', () => openModal('historyModal'));
    if (document.getElementById('proceduresBtn')) document.getElementById('proceduresBtn').addEventListener('click', () => openModal('proceduresModal'));
    if (document.getElementById('settingsBtn')) document.getElementById('settingsBtn').addEventListener('click', () => openModal('settingsModal'));
    
    // WhatsApp sidebar buttons
    if (document.getElementById('statusBtn')) document.getElementById('statusBtn').addEventListener('click', () => alert('Status: Online'));
    if (document.getElementById('newChatBtn')) document.getElementById('newChatBtn').addEventListener('click', () => alert('New chat feature coming soon!'));
    if (document.getElementById('menuBtn')) document.getElementById('menuBtn').addEventListener('click', showMainMenu);
    if (document.getElementById('searchBtn')) document.getElementById('searchBtn').addEventListener('click', () => {
        const query = prompt('Search messages:');
        if (query) searchMessages(query);
    });
    
    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            closeModal(e.target.closest('.modal').id);
        });
    });
    
    // Modal background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
    
    // Memory functions
    document.getElementById('addMemoryBtn').addEventListener('click', addMemory);
    document.getElementById('memoryInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addMemory();
    });
    
    // Procedure functions
    document.getElementById('executeProcedureBtn').addEventListener('click', executeProcedure);
    document.getElementById('createProcedureBtn').addEventListener('click', createProcedure);
    
    // Settings functions
    document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);
    document.getElementById('resetSettingsBtn').addEventListener('click', resetSettings);
    document.getElementById('clearChatBtn').addEventListener('click', clearChatHistory);
    document.getElementById('exportDataBtn').addEventListener('click', exportData);
    
    // WhatsApp Settings interactions
    if (document.getElementById('privacyBtn')) document.getElementById('privacyBtn').addEventListener('click', showPrivacySettings);
    if (document.getElementById('securityBtn')) document.getElementById('securityBtn').addEventListener('click', showSecuritySettings);
    if (document.getElementById('twoStepBtn')) document.getElementById('twoStepBtn').addEventListener('click', showTwoStepVerification);
    if (document.getElementById('storageUsageBtn')) document.getElementById('storageUsageBtn').addEventListener('click', showStorageUsage);
    if (document.getElementById('helpBtn')) document.getElementById('helpBtn').addEventListener('click', showHelp);
    if (document.getElementById('contactBtn')) document.getElementById('contactBtn').addEventListener('click', showContact);
    if (document.getElementById('aboutBtn')) document.getElementById('aboutBtn').addEventListener('click', showAbout);
    
    // Notification toggles
    if (document.getElementById('messageNotifications')) document.getElementById('messageNotifications').addEventListener('change', saveNotificationSettings);
    if (document.getElementById('soundNotifications')) document.getElementById('soundNotifications').addEventListener('change', saveNotificationSettings);
    if (document.getElementById('vibrateNotifications')) document.getElementById('vibrateNotifications').addEventListener('change', saveNotificationSettings);
    
    // Menu toggle
    if (document.getElementById('menuToggle')) {
        document.getElementById('menuToggle').addEventListener('click', toggleMenu);
    }
    document.getElementById('themeSelect').addEventListener('change', (e) => {
        const newTheme = e.target.value;
        document.documentElement.setAttribute('data-theme', newTheme);
        updateThemeIcon(newTheme);
    });
    document.getElementById('fontSizeSelect').addEventListener('change', (e) => {
        const newFontSize = e.target.value;
        document.documentElement.setAttribute('data-font-size', newFontSize);
    });
    
    // Input validation
    document.getElementById('messageInput').addEventListener('input', () => {
        const hasText = document.getElementById('messageInput').value.trim().length > 0;
        document.getElementById('sendButton').disabled = !hasText || isLoading;
    });
}

function showWelcomeMessage() {
    const messages = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
    if (messages.length === 0) {
        const isGuest = localStorage.getItem('isGuest');
        const aiName = localStorage.getItem('aiName') || 'Your-AI';
        const welcomeMessage = isGuest 
            ? `Hey there 👋, I'm ${aiName} — your caring AI friend! You're using guest mode. How are you feeling today?`
            : `Hey there 👋, I'm ${aiName} — your caring AI friend! How are you feeling today?`;
        addMessage(welcomeMessage, 'ai', false);
    }
}

async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (!validateInput(message) || isLoading) {
        showError('Please enter a valid message');
        return;
    }
    
    // Add user message
    addMessage(message, 'user');
    messageInput.value = '';
    document.getElementById('sendButton').disabled = true;
    
    // Show loading
    showLoading();
    
    try {
        const userId = localStorage.getItem('userId') || 1;
        const aiName = localStorage.getItem('aiName') || 'Your-AI';
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                message: message,
                user_id: userId,
                ai_name: aiName
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            hideLoading();
            addMessage(data.response || data.message || data.reply, 'ai');
        } else {
            throw new Error('Chat request failed');
        }
    } catch (error) {
        console.error('Chat error:', error);
        hideLoading();
        // Fallback to local response
        const fallbackResponse = generateLocalResponse(message);
        addMessage(fallbackResponse, 'ai');
    }
}

function generateLocalResponse(userMessage) {
    const lowerMessage = userMessage.toLowerCase();
    const aiName = localStorage.getItem('aiName') || 'Your-AI';
    
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
        return `Hello! I'm ${aiName}, your caring AI companion. How are you feeling today? 😊`;
    }
    if (lowerMessage.includes('sad') || lowerMessage.includes('down')) {
        return "I'm sorry you're feeling sad. Remember that it's okay to feel this way sometimes. You're not alone, and I'm here with you. 💙";
    }
    if (lowerMessage.includes('happy') || lowerMessage.includes('good') || lowerMessage.includes('great')) {
        return "I'm so glad to hear you're feeling good! Your happiness brings me joy too. What's making you feel happy today? 😊";
    }
    if (lowerMessage.includes('help') || lowerMessage.includes('support')) {
        return "I'm here to help and support you in any way I can. You're brave for reaching out. What kind of support would be most helpful right now?";
    }
    if (lowerMessage.includes('thank')) {
        return "You're so welcome! It means a lot to me that I could help. You deserve all the kindness in the world. 💙";
    }
    
    const responses = [
        "That's really interesting! Tell me more about that.",
        "I understand how you feel. I'm here to listen.",
        "Thank you for sharing that with me. Your thoughts are important.",
        "That sounds like something worth exploring further.",
        "I can sense there's a lot on your mind. Would you like to talk about it?",
        "You're being very thoughtful about this. What do you think would help?",
        "I'm glad you're opening up to me. How can I support you better?",
        "That's a great question! What's your perspective on it?",
        "I hear you. Sometimes it helps just to have someone listen.",
        "You're doing great by expressing yourself. Keep going!"
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
}

function addMessage(content, sender, save = true) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    
    // Sanitize content to prevent XSS
    const sanitizedContent = content.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    
    if (sender === 'ai') {
        messageContent.textContent = '';
        messageDiv.appendChild(messageContent);
        chatMessages.appendChild(messageDiv);
        scrollToBottom();
        typeMessage(messageContent, sanitizedContent);
    } else {
        messageContent.textContent = sanitizedContent;
        messageDiv.appendChild(messageContent);
        chatMessages.appendChild(messageDiv);
        scrollToBottom();
    }
    
    if (save) {
        saveChatMessage({ content, sender, timestamp: Date.now() });
    }
}

function typeMessage(element, text, speed = 30) {
    let index = 0;
    element.textContent = '';
    
    function typeChar() {
        if (index < text.length) {
            element.textContent += text.charAt(index);
            index++;
            scrollToBottom();
            setTimeout(typeChar, speed);
        }
    }
    
    typeChar();
}

function showLoading() {
    isLoading = true;
    document.getElementById('loadingIndicator').classList.remove('hidden');
    document.getElementById('sendButton').disabled = true;
    scrollToBottom();
}

function hideLoading() {
    isLoading = false;
    document.getElementById('loadingIndicator').classList.add('hidden');
    const hasText = document.getElementById('messageInput').value.trim().length > 0;
    document.getElementById('sendButton').disabled = !hasText;
}

function scrollToBottom() {
    setTimeout(() => {
        const chatContainer = document.querySelector('.chat-container');
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }, 100);
}

// Memory Functions
async function loadMemories() {
    try {
        const response = await fetch(`${API_BASE_URL}/memory`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const memories = await response.json();
            displayMemories(memories);
        }
    } catch (error) {
        console.error('Error loading memories:', error);
    }
}

function displayMemories(memories) {
    const memoryList = document.getElementById('memoryList');
    memoryList.innerHTML = '';
    
    memories.forEach(memory => {
        const memoryDiv = document.createElement('div');
        memoryDiv.className = 'memory-item';
        memoryDiv.innerHTML = `
            <span class="memory-text">${memory.content}</span>
            <button class="btn-delete" onclick="deleteMemory(${memory.id})">🗑️</button>
        `;
        memoryList.appendChild(memoryDiv);
    });
}

async function addMemory() {
    const memoryInput = document.getElementById('memoryInput');
    const content = memoryInput.value.trim();
    
    if (!content) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/memory`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ content })
        });
        
        if (response.ok) {
            memoryInput.value = '';
            loadMemories();
        }
    } catch (error) {
        console.error('Error adding memory:', error);
    }
}

async function deleteMemory(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/memory/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            loadMemories();
        }
    } catch (error) {
        console.error('Error deleting memory:', error);
    }
}

// History Functions
async function loadHistory() {
    try {
        const response = await fetch(`${API_BASE_URL}/history`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const history = await response.json();
            displayHistory(history);
        }
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

function displayHistory(history) {
    const historyList = document.getElementById('historyList');
    historyList.innerHTML = '';
    
    history.forEach(item => {
        const historyDiv = document.createElement('div');
        historyDiv.className = 'history-item';
        historyDiv.innerHTML = `
            <div class="history-text">
                <strong>${item.sender}:</strong> ${item.message}
            </div>
        `;
        historyList.appendChild(historyDiv);
    });
}

// Procedure Functions
async function loadProcedures() {
    try {
        const response = await fetch(`${API_BASE_URL}/procedures`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const procedures = await response.json();
            displayProcedures(procedures);
        }
    } catch (error) {
        console.error('Error loading procedures:', error);
    }
}

function displayProcedures(procedures) {
    const procedureSelect = document.getElementById('procedureSelect');
    const procedureList = document.getElementById('procedureList');
    
    if (procedureSelect) {
        procedureSelect.innerHTML = '<option value="">Select a procedure...</option>';
        
        procedures.forEach(proc => {
            const option = document.createElement('option');
            option.value = proc.name;
            option.textContent = proc.name;
            procedureSelect.appendChild(option);
        });
    }
    
    if (procedureList) {
        procedureList.innerHTML = '';
        
        procedures.forEach(proc => {
            const procDiv = document.createElement('div');
            procDiv.className = 'procedure-item';
            procDiv.innerHTML = `
                <div class="procedure-info">
                    <strong>${proc.name}</strong>
                    <p>${proc.description || 'No description'}</p>
                </div>
                <div class="procedure-actions">
                    <button onclick="executeProcedureById('${proc.name}')" class="btn-execute">▶️</button>
                    <button onclick="deleteProcedure(${proc.id})" class="btn-delete">🗑️</button>
                </div>
            `;
            procedureList.appendChild(procDiv);
        });
    }
}

async function executeProcedureById(procedureName) {
    try {
        const response = await fetch(`${API_BASE_URL}/procedures/${procedureName}/execute`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const result = await response.json();
            alert(`Procedure executed successfully:\n${JSON.stringify(result, null, 2)}`);
        } else {
            alert('Failed to execute procedure');
        }
    } catch (error) {
        alert('Error executing procedure');
    }
}

async function executeProcedure() {
    const procedureName = document.getElementById('procedureSelect').value;
    if (!procedureName) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/procedures/${procedureName}/execute`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const result = await response.json();
            document.getElementById('procedureResult').textContent = JSON.stringify(result, null, 2);
        }
    } catch (error) {
        document.getElementById('procedureResult').textContent = 'Error executing procedure';
    }
}

async function createProcedure() {
    const name = document.getElementById('procedureName').value.trim();
    const code = document.getElementById('procedureCode').value.trim();
    
    if (!name || !code) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/procedures`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, code })
        });
        
        if (response.ok) {
            document.getElementById('procedureName').value = '';
            document.getElementById('procedureCode').value = '';
            loadProcedures();
        }
    } catch (error) {
        console.error('Error creating procedure:', error);
    }
}

// Settings Functions
async function loadSettings() {
    let settings = {};
    
    // Try to load from backend first if authenticated
    if (authToken) {
        try {
            const userId = localStorage.getItem('userId') || 1;
            const response = await fetch(`${API_BASE_URL}/settings/${userId}`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (response.ok) {
                settings = await response.json();
            }
        } catch (error) {
            console.log('Loading settings from localStorage');
        }
    }
    
    // Fallback to localStorage
    if (Object.keys(settings).length === 0) {
        settings = JSON.parse(localStorage.getItem('chatSettings') || '{}');
    }
    
    // Apply theme
    const theme = settings.theme || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    if (document.getElementById('themeSelect')) {
        document.getElementById('themeSelect').value = theme;
    }
    
    // Apply font size
    const fontSize = settings.fontSize || 'medium';
    document.documentElement.setAttribute('data-font-size', fontSize);
    if (document.getElementById('fontSizeSelect')) {
        document.getElementById('fontSizeSelect').value = fontSize;
    }
    
    // Apply names
    if (document.getElementById('aiNameInput')) {
        document.getElementById('aiNameInput').value = settings.aiName || localStorage.getItem('aiName') || 'Your-AI';
    }
    
    // Store AI name globally
    if (settings.aiName) {
        localStorage.setItem('aiName', settings.aiName);
    }
    if (document.getElementById('userNameInput')) {
        document.getElementById('userNameInput').value = settings.userName || 'User';
    }
    
    // Apply auto-scroll
    if (document.getElementById('autoScrollCheck')) {
        document.getElementById('autoScrollCheck').checked = settings.autoScroll !== false;
    }
    
    // Update theme icon
    updateThemeIcon(theme);
}

async function saveSettings() {
    const aiName = document.getElementById('aiNameInput').value || 'Your-AI';
    const settings = {
        theme: document.getElementById('themeSelect').value,
        fontSize: document.getElementById('fontSizeSelect').value,
        aiName: aiName,
        userName: document.getElementById('userNameInput').value,
        autoScroll: document.getElementById('autoScrollCheck').checked
    };
    
    // Store AI name globally
    localStorage.setItem('aiName', aiName);
    
    // Update chat name display
    updateChatName(aiName);
    
    // Save to localStorage first
    localStorage.setItem('chatSettings', JSON.stringify(settings));
    
    // Try to sync with backend
    if (authToken) {
        try {
            const userId = localStorage.getItem('userId') || 1;
            await fetch(`${API_BASE_URL}/settings/${userId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(settings)
            });
            
            // Update AI name separately
            await fetch(`${API_BASE_URL}/settings/${userId}/ai-name`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ aiName })
            });
        } catch (error) {
            console.log('Backend sync failed, settings saved locally');
        }
    }
    
    // Apply settings immediately
    loadSettings();
    closeModal('settingsModal');
    alert('Settings saved!');
}



async function resetSettings() {
    if (confirm('Reset all settings to default?')) {
        // Reset on backend if authenticated
        if (authToken) {
            try {
                await fetch(`${API_BASE_URL}/settings/user/reset`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${authToken}` }
                });
            } catch (error) {
                console.log('Backend reset failed');
            }
        }
        
        localStorage.removeItem('chatSettings');
        loadSettings();
        alert('Settings reset to default!');
    }
}



async function clearChatHistory() {
    if (confirm('Clear all chat history? This cannot be undone.')) {
        // Clear on backend if authenticated
        if (authToken) {
            try {
                await fetch(`${API_BASE_URL}/history/user`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${authToken}` }
                });
            } catch (error) {
                console.log('Backend clear failed');
            }
        }
        
        localStorage.removeItem(CHAT_KEY);
        const chatMessages = document.getElementById('chatMessages');
        const messagesContainer = document.getElementById('messagesContainer');
        
        if (chatMessages) chatMessages.innerHTML = '';
        if (messagesContainer) messagesContainer.innerHTML = '';
        
        showWelcomeMessage();
        showWhatsAppWelcome();
        alert('Chat history cleared!');
    }
}

async function exportData() {
    let data = {
        settings: JSON.parse(localStorage.getItem('chatSettings') || '{}'),
        chatHistory: JSON.parse(localStorage.getItem(CHAT_KEY) || '[]'),
        timestamp: new Date().toISOString(),
        user: localStorage.getItem('userName') || 'User'
    };
    
    // Try to get complete data from backend if authenticated
    if (authToken) {
        try {
            const response = await fetch(`${API_BASE_URL}/export/user`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (response.ok) {
                data = await response.json();
            }
        } catch (error) {
            console.log('Using local data for export');
        }
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hope-chat-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function showStorageUsage() {
    const settings = JSON.stringify(localStorage.getItem('chatSettings') || '{}');
    const chatHistory = JSON.stringify(localStorage.getItem(CHAT_KEY) || '[]');
    const totalSize = (settings.length + chatHistory.length) / 1024;
    
    alert(`Storage Usage:\n\nChat History: ${(chatHistory.length/1024).toFixed(2)} KB\nSettings: ${(settings.length/1024).toFixed(2)} KB\nTotal: ${totalSize.toFixed(2)} KB`);
}

function showAbout() {
    alert(`Hope AI Chatbot\n\nVersion: 1.0.0\nDeveloped by: Hope Team\nPowered by: King Chatbot Backend\n\nYour caring AI companion for meaningful conversations.`);
}

function showPrivacySettings() {
    const settings = `Privacy Settings:\n\n• Last Seen: Everyone\n• Profile Photo: Everyone\n• About: Everyone\n• Status: My contacts\n• Read Receipts: On\n• Groups: My contacts\n\nThese settings will be customizable in future updates.`;
    alert(settings);
}

function showSecuritySettings() {
    const settings = `Security Settings:\n\n• Show Security Notifications: On\n• Disappearing Messages: Off\n• App Lock: Off\n• Fingerprint Lock: Off\n\nAdvanced security features coming soon!`;
    alert(settings);
}

function showTwoStepVerification() {
    const info = `Two-Step Verification\n\nAdd an extra layer of security to your account.\n\nWhen enabled, you'll need to enter a PIN when registering your phone number with Hope again.\n\nThis feature will be available in the next update.`;
    alert(info);
}

function showHelp() {
    const help = `Help & Support\n\n• FAQ: Check common questions\n• Contact Support: support@hope.ai\n• Report a Problem: Use contact form\n• Terms of Service: Available on website\n• Privacy Policy: Available on website\n\nFor immediate assistance, contact our support team.`;
    alert(help);
}

function showContact() {
    const contact = `Contact Information\n\n📧 Email: support@hope.ai\n🌐 Website: hope.ai\n📱 Support: Available 24/7\n\nWe're here to help! Feel free to reach out with any questions or feedback.`;
    alert(contact);
}

function saveNotificationSettings() {
    const settings = {
        messageNotifications: document.getElementById('messageNotifications')?.checked || true,
        soundNotifications: document.getElementById('soundNotifications')?.checked || true,
        vibrateNotifications: document.getElementById('vibrateNotifications')?.checked || true
    };
    
    localStorage.setItem('notificationSettings', JSON.stringify(settings));
    console.log('Notification settings saved:', settings);
}

// Menu Functions
function toggleMenu() {
    const menuBar = document.getElementById('menuBar');
    if (menuBar) menuBar.classList.toggle('menu-open');
}

function showMainMenu() {
    const menu = `
Main Menu:
1. Settings
2. Memory
3. History
4. Procedures
5. Change AI Name
6. Export Data
7. Clear Chat
8. Logout

What would you like to do?`;
    
    const choice = prompt(menu);
    
    switch(choice) {
        case '1': openModal('settingsModal'); break;
        case '2': openModal('memoryModal'); break;
        case '3': openModal('historyModal'); break;
        case '4': openModal('proceduresModal'); break;
        case '5': promptAINameChange(); break;
        case '6': exportData(); break;
        case '7': clearChatHistory(); break;
        case '8': logout(); break;
    }
}

// Modal Functions
function openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
    
    // Load data when opening modals
    if (modalId === 'memoryModal') loadMemories();
    if (modalId === 'historyModal') loadHistory();
    if (modalId === 'proceduresModal') loadProcedures();
    if (modalId === 'settingsModal') loadSettings();
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// Theme Functions
function initializeTheme() {
    const settings = JSON.parse(localStorage.getItem('chatSettings') || '{}');
    const savedTheme = settings.theme || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    
    // Update settings
    const settings = JSON.parse(localStorage.getItem('chatSettings') || '{}');
    settings.theme = newTheme;
    localStorage.setItem('chatSettings', JSON.stringify(settings));
    
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

// Storage Functions
function saveChatMessage(message) {
    try {
        const messages = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
        messages.push(message);
        
        // Keep only last 100 messages
        if (messages.length > 100) {
            messages.splice(0, messages.length - 100);
        }
        
        localStorage.setItem(CHAT_KEY, JSON.stringify(messages));
    } catch (error) {
        console.error('Error saving chat message:', error);
    }
}

function loadChatHistory() {
    try {
        const messages = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
        messages.forEach(msg => {
            addMessage(msg.content, msg.sender, false);
        });
    } catch (error) {
        console.error('Error loading chat history:', error);
    }
}

// Utility Functions
function showError(message) {
    const errorMsg = document.getElementById('errorMsg');
    if (errorMsg) {
        errorMsg.textContent = message;
        errorMsg.classList.remove('hidden');
        setTimeout(() => errorMsg.classList.add('hidden'), 5000);
    }
}

function setLoading(button, loading) {
    const btnText = button.querySelector('.btn-text');
    const loadingEl = button.querySelector('.loading');
    
    if (loading) {
        btnText.classList.add('hidden');
        loadingEl.classList.remove('hidden');
        button.disabled = true;
    } else {
        btnText.classList.remove('hidden');
        loadingEl.classList.add('hidden');
        button.disabled = false;
    }
}

// WhatsApp Chat Functions
function initializeWhatsAppChat() {
    setupWhatsAppEventListeners();
    loadSettings();
    loadChatList();
    updateUserStatus('online');
    showWhatsAppWelcome();
}

function setupWhatsAppEventListeners() {
    const sendButton = document.getElementById('sendButton');
    const messageInput = document.getElementById('messageInput');
    const searchBtn = document.getElementById('searchBtn');
    
    if (sendButton) {
        sendButton.addEventListener('click', sendWhatsAppMessage);
    }
    
    if (messageInput) {
        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                sendWhatsAppMessage();
            }
        });
    }
    
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const query = prompt('Search messages:');
            if (query) searchMessages(query);
        });
    }
}

async function sendWhatsAppMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (!message) return;
    
    addWhatsAppMessage(message, 'outgoing');
    messageInput.value = '';
    
    showTypingIndicator();
    
    try {
        const userId = localStorage.getItem('googleAuth') ? 'google_user' : 1;
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                message: message,
                user_id: userId
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            hideTypingIndicator();
            addWhatsAppMessage(data.response || data.message || data.reply, 'incoming');
        } else {
            throw new Error('Chat failed');
        }
    } catch (error) {
        console.error('Chat error:', error);
        hideTypingIndicator();
        // Fallback to local response
        const fallbackResponse = generateWhatsAppResponse(message);
        addWhatsAppMessage(fallbackResponse, 'incoming');
    }
}

function addWhatsAppMessage(content, type, save = true) {
    const messagesContainer = document.getElementById('messagesContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        hour12: false 
    });
    
    // Create elements safely to prevent XSS
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    
    const textDiv = document.createElement('div');
    textDiv.className = 'message-text';
    textDiv.textContent = content; // Safe text assignment
    
    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    timeDiv.textContent = timeString;
    
    bubble.appendChild(textDiv);
    bubble.appendChild(timeDiv);
    messageDiv.appendChild(bubble);
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    if (save) {
        saveChatMessage({ content, sender: type === 'outgoing' ? 'user' : 'ai', timestamp: Date.now() });
    }
}

function showTypingIndicator() {
    const messagesContainer = document.getElementById('messagesContainer');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message incoming';
    typingDiv.id = 'typingIndicator';
    
    typingDiv.innerHTML = `
        <div class="message-bubble">
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        </div>
    `;
    
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

function generateWhatsAppResponse(userMessage) {
    const lowerMessage = userMessage.toLowerCase();
    const aiName = localStorage.getItem('aiName') || 'Your-AI';
    
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
        return `Hello! I'm ${aiName}, your caring AI companion. How are you feeling today? 😊`;
    }
    if (lowerMessage.includes('sad') || lowerMessage.includes('down')) {
        return "I'm sorry you're feeling sad. Remember that it's okay to feel this way sometimes. You're not alone, and I'm here with you. 💙";
    }
    if (lowerMessage.includes('happy') || lowerMessage.includes('good') || lowerMessage.includes('great')) {
        return "I'm so glad to hear you're feeling good! Your happiness brings me joy too. What's making you feel happy today? 😊";
    }
    if (lowerMessage.includes('help') || lowerMessage.includes('support')) {
        return "I'm here to help and support you in any way I can. You're brave for reaching out. What kind of support would be most helpful right now?";
    }
    if (lowerMessage.includes('thank')) {
        return "You're so welcome! It means a lot to me that I could help. You deserve all the kindness in the world. 💙";
    }
    
    const responses = [
        "That's really interesting! Tell me more about that.",
        "I understand how you feel. I'm here to listen.",
        "Thank you for sharing that with me. Your thoughts are important.",
        "That sounds like something worth exploring further.",
        "I can sense there's a lot on your mind. Would you like to talk about it?",
        "You're being very thoughtful about this. What do you think would help?",
        "I'm glad you're opening up to me. How can I support you better?",
        "That's a great question! What's your perspective on it?",
        "I hear you. Sometimes it helps just to have someone listen.",
        "You're doing great by expressing yourself. Keep going!"
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
}

async function showWhatsAppWelcome() {
    const messagesContainer = document.getElementById('messagesContainer');
    if (messagesContainer && messagesContainer.children.length === 0) {
        // Load chat history first
        await loadWhatsAppHistory();
        
        // If no history, show welcome
        if (messagesContainer.children.length === 0) {
            const isGuest = localStorage.getItem('isGuest');
            const aiName = localStorage.getItem('aiName') || 'Your-AI';
            const welcomeMessage = isGuest 
                ? `Hey there 👋, I'm ${aiName} — your caring AI friend! You're using guest mode. How are you feeling today?`
                : `Hey there 👋, I'm ${aiName} — your caring AI friend! How are you feeling today?`;
            addWhatsAppMessage(welcomeMessage, 'incoming');
        }
    }
}

// New API Functions
async function loadChatList() {
    try {
        // Load chat history to show in sidebar
        const response = await fetch(`${API_BASE_URL}/history`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const history = await response.json();
            displayChatList(history);
        }
    } catch (error) {
        console.error('Error loading chats:', error);
        displayChatList([]);
    }
}

function displayChatList(chats) {
    const chatList = document.querySelector('.chat-list');
    if (!chatList) return;
    
    chatList.innerHTML = '';
    
    // Always show Hope chat
    const hopeChat = document.createElement('div');
    hopeChat.className = 'chat-item active';
    hopeChat.innerHTML = `
        <div class="chat-avatar">🤖</div>
        <div class="chat-preview">
            <div class="chat-name">Your-AI</div>
            <div class="last-message">Your AI companion is ready to chat!</div>
        </div>
        <div class="chat-meta">
            <div class="message-time">now</div>
        </div>
    `;
    chatList.appendChild(hopeChat);
}

async function loadWhatsAppHistory() {
    try {
        if (authToken) {
            const response = await fetch(`${API_BASE_URL}/history`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            
            if (response.ok) {
                const history = await response.json();
                history.forEach(msg => {
                    const type = msg.sender === 'user' ? 'outgoing' : 'incoming';
                    addWhatsAppMessage(msg.message || msg.content, type, false);
                });
                return;
            }
        }
        
        // Fallback to localStorage
        const messages = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
        messages.forEach(msg => {
            const type = msg.sender === 'user' ? 'outgoing' : 'incoming';
            addWhatsAppMessage(msg.content, type, false);
        });
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

async function searchMessages(query) {
    try {
        const response = await fetch(`${API_BASE_URL}/search/messages?q=${encodeURIComponent(query)}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const results = await response.json();
            alert(`Found ${results.length} messages containing "${query}"`);
        }
    } catch (error) {
        console.error('Error searching messages:', error);
    }
}

// Status management
async function updateUserStatus(status, message = 'Available') {
    try {
        if (authToken) {
            await fetch(`${API_BASE_URL}/status`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status, message })
            });
        }
        
        // Also store locally
        const statusData = { status, message, timestamp: Date.now() };
        localStorage.setItem('userStatus', JSON.stringify(statusData));
    } catch (error) {
        console.error('Error updating status:', error);
    }
}

// User profile endpoint not available in backend
// Using local storage for profile data
function loadUserProfile() {
    const profile = {
        name: localStorage.getItem('userName') || 'User',
        email: localStorage.getItem('userEmail') || '',
        photo: localStorage.getItem('userPicture') || null
    };
    updateProfileDisplay(profile);
}

function updateProfileDisplay(profile) {
    const profilePhoto = document.querySelector('.profile-photo');
    if (profilePhoto && profile.photo) {
        profilePhoto.innerHTML = `<img src="${profile.photo}" alt="Profile" style="width:100%;height:100%;border-radius:50%;">`;
    }
}

// Additional API Functions
async function getAllUsers() {
    try {
        const response = await fetch(`${API_BASE_URL}/users`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (response.ok) {
            return await response.json();
        }
    } catch (error) {
        console.error('Error fetching users:', error);
    }
    return [];
}

async function deleteUser(userId) {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        return response.ok;
    } catch (error) {
        console.error('Error deleting user:', error);
        return false;
    }
}

async function deleteProcedure(procedureId) {
    try {
        const response = await fetch(`${API_BASE_URL}/procedures/${procedureId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (response.ok) {
            loadProcedures();
        }
    } catch (error) {
        console.error('Error deleting procedure:', error);
    }
}



// Enhanced search functionality
async function searchMessages(query) {
    try {
        const userId = localStorage.getItem('userId') || 1;
        const response = await fetch(`${API_BASE_URL}/search/messages?q=${encodeURIComponent(query)}&user_id=${userId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const results = await response.json();
            displaySearchResults(results, query);
            return;
        }
        
        // Fallback to local search
        const messages = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
        const results = messages.filter(msg => 
            msg.content.toLowerCase().includes(query.toLowerCase())
        );
        displaySearchResults(results, query);
    } catch (error) {
        console.error('Error searching messages:', error);
    }
}

function displaySearchResults(results, query) {
    if (results.length === 0) {
        alert(`No messages found containing "${query}"`);
        return;
    }
    
    const resultText = results.map((msg, index) => 
        `${index + 1}. ${msg.sender || 'Unknown'}: ${msg.content || msg.message}`
    ).join('\n\n');
    
    alert(`Found ${results.length} messages containing "${query}":\n\n${resultText}`);
}

// Status management
async function updateUserStatus(status, message = 'Available') {
    try {
        if (authToken) {
            await fetch(`${API_BASE_URL}/status`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status, message })
            });
        }
    } catch (error) {
        console.error('Error updating status:', error);
    }
}

// Initialize app with enhanced health check
async function initializeApp() {
    const isHealthy = await checkHealth();
    const dbStatus = await checkDatabaseStatus();
    
    if (!isHealthy) {
        console.warn('Backend health check failed - using offline mode');
    }
    
    if (!dbStatus.connected) {
        console.warn('Database connection issues detected');
    }
    
    // Set online status
    if (authToken) {
        updateUserStatus('online');
    }
}

// Enhanced health check
async function checkHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        if (response.ok) {
            const health = await response.json();
            console.log('Health status:', health);
            return health.status === 'healthy';
        }
        return false;
    } catch (error) {
        console.error('Health check failed:', error);
        return false;
    }
}

// Database status check
async function checkDatabaseStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/db/status`);
        if (response.ok) {
            const dbStatus = await response.json();
            console.log('Database status:', dbStatus);
            return {
                connected: dbStatus.status === 'connected',
                type: dbStatus.database_type,
                tables: dbStatus.table_count
            };
        }
        return { connected: false };
    } catch (error) {
        console.error('Database status check failed:', error);
        return { connected: false };
    }
}

// Error Handling
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
});

// Initialize on load
window.addEventListener('load', initializeApp);

// AI Name customization
function updateChatName(aiName) {
    const chatNames = document.querySelectorAll('.chat-name');
    chatNames.forEach(element => {
        if (element.textContent === 'Your-AI' || element.textContent.includes('Your-AI') || element.textContent === 'Hope' || element.textContent.includes('Hope')) {
            element.textContent = aiName;
        }
    });
}

function promptAINameChange() {
    const currentName = localStorage.getItem('aiName') || 'Your-AI';
    const newName = prompt(`Current AI name: ${currentName}\n\nEnter new AI name:`, currentName);
    
    if (newName && newName.trim() && newName.trim() !== currentName) {
        const aiName = newName.trim();
        localStorage.setItem('aiName', aiName);
        
        // Update settings if available
        const settings = JSON.parse(localStorage.getItem('chatSettings') || '{}');
        settings.aiName = aiName;
        localStorage.setItem('chatSettings', JSON.stringify(settings));
        
        // Update display
        updateChatName(aiName);
        
        // Update input field if available
        if (document.getElementById('aiNameInput')) {
            document.getElementById('aiNameInput').value = aiName;
        }
        
        alert(`AI name changed to: ${aiName}`);
        
        // Add confirmation message
        if (typeof addMessage === 'function') {
            addMessage(`Hi! I'm ${aiName} now. Nice to meet you! 😊`, 'ai');
        }
        if (typeof addWhatsAppMessage === 'function') {
            addWhatsAppMessage(`Hi! I'm ${aiName} now. Nice to meet you! 😊`, 'incoming');
        }
    }
}

// WhatsApp Features
async function setCustomName(targetType, customName) {
    try {
        const response = await fetch(`${API_BASE_URL}/settings/1/custom-name`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ customName, targetType, targetId: 1 })
        });
        
        if (response.ok) {
            localStorage.setItem(`custom${targetType}Name`, customName);
            return true;
        }
    } catch (error) {
        console.error('Error setting custom name:', error);
    }
    return false;
}

function createNewChat() {
    const chatName = prompt('Enter chat name:');
    if (chatName && chatName.trim()) {
        const isGroup = confirm('Create as group chat?');
        alert(`Creating ${isGroup ? 'group' : 'individual'} chat: ${chatName}`);
    }
}

function showChatRoles() {
    const roles = ['Admin', 'Moderator', 'Member'];
    const currentRole = localStorage.getItem('userRole') || 'Member';
    const newRole = prompt(`Current role: ${currentRole}\nAvailable roles: ${roles.join(', ')}\nEnter new role:`);
    
    if (newRole && roles.includes(newRole)) {
        localStorage.setItem('userRole', newRole);
        alert(`Role updated to: ${newRole}`);
    }
}

// Additional button functions
function handleEmojiClick() {
    const emojis = ['😊', '😂', '❤️', '👍', '😢', '😮', '😡', '🤔', '👏', '🙏'];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.value += emoji;
        messageInput.focus();
    }
}

function handleAttachClick() {
    alert('File attachment feature coming soon!\n\nSupported formats will include:\n• Images (JPG, PNG, GIF)\n• Documents (PDF, DOC, TXT)\n• Audio files (MP3, WAV)');
}

// Add emoji and attach button listeners
if (document.querySelector('[title="Emoji"]')) {
    document.querySelector('[title="Emoji"]').addEventListener('click', handleEmojiClick);
}
if (document.querySelector('[title="Attach"]')) {
    document.querySelector('[title="Attach"]').addEventListener('click', handleAttachClick);
}