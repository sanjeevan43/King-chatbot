// Configuration
const API_BASE_URL = 'https://hopeai-backend.vercel.app';

// Global state
let authToken = null;
let isLoading = false;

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
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CHAT_KEY);
    localStorage.removeItem('isGuest');
    window.location.href = 'login.html';
}

// Chat Functions
async function initializeChat() {
    authToken = localStorage.getItem(TOKEN_KEY);
    if (!authToken) {
        window.location.href = 'login.html';
        return;
    }
    
    initializeTheme();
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
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('memoryBtn').addEventListener('click', () => openModal('memoryModal'));
    document.getElementById('historyBtn').addEventListener('click', () => openModal('historyModal'));
    document.getElementById('proceduresBtn').addEventListener('click', () => openModal('proceduresModal'));
    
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
        const welcomeMessage = isGuest 
            ? "Hey there 👋, I'm [AI Name] — your caring AI friend! You're using guest mode. How are you feeling today?"
            : "Hey there 👋, I'm [AI Name] — your caring AI friend! How are you feeling today?";
        addMessage(welcomeMessage, 'ai', false);
    }
}

async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (!message || isLoading) return;
    
    // Add user message
    addMessage(message, 'user');
    messageInput.value = '';
    document.getElementById('sendButton').disabled = true;
    
    // Show loading
    showLoading();
    
    try {
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message })
        });
        
        if (response.ok) {
            const data = await response.json();
            hideLoading();
            addMessage(data.response, 'ai');
        } else {
            throw new Error('Chat request failed');
        }
    } catch (error) {
        hideLoading();
        addMessage("Sorry, I'm having trouble connecting right now. Please try again in a moment. 😔", 'ai');
    }
}

function addMessage(content, sender, save = true) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    
    if (sender === 'ai') {
        messageContent.innerHTML = '';
        messageDiv.appendChild(messageContent);
        chatMessages.appendChild(messageDiv);
        scrollToBottom();
        typeMessage(messageContent, content);
    } else {
        messageContent.textContent = content;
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
    procedureSelect.innerHTML = '<option value="">Select a procedure...</option>';
    
    procedures.forEach(proc => {
        const option = document.createElement('option');
        option.value = proc.name;
        option.textContent = proc.name;
        procedureSelect.appendChild(option);
    });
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

// Modal Functions
function openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
    
    // Load data when opening modals
    if (modalId === 'memoryModal') loadMemories();
    if (modalId === 'historyModal') loadHistory();
    if (modalId === 'proceduresModal') loadProcedures();
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// Theme Functions
function initializeTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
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

// Error Handling
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
});