// ============================================================================
// HEALTHCARE CHATBOT - FRONTEND JAVASCRIPT
// ============================================================================

// ============================================================================
// GLOBAL STATE
// ============================================================================

const state = {
    isLoading: false,
    chatHistory: [],
    chatSessions: [], // Array of chat sessions
    currentSessionId: null,
    diseasesList: [],
    currentDisease: null
};

// ============================================================================
// DOM ELEMENTS
// ============================================================================

const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const chatForm = document.getElementById('chatForm');
const clearChatBtn = document.getElementById('clearChat');
const diseaseModal = document.getElementById('diseaseModal');
const modalBody = document.getElementById('modalBody');
const modalClose = document.querySelector('.modal-close');
const getTipBtn = document.getElementById('getTipBtn');
const healthTip = document.getElementById('healthTip');
const navButtons = document.querySelectorAll('.nav-btn');
const sections = document.querySelectorAll('.section');
const quickButtons = document.querySelectorAll('.quick-btn');
const diseasesGrid = document.getElementById('diseasesGrid');
const historyList = document.getElementById('historyList');
const historyToggle = document.getElementById('historyToggle');

// ============================================================================
// API CALLS
// ============================================================================

/**
 * Send message to chatbot and get response
 */
async function sendMessage(message) {
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message })
        });

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const data = await response.json();
        return data.response;
    } catch (error) {
        console.error('Error:', error);
        return '❌ Error: Unable to connect to the server. Please try again.';
    }
}

/**
 * Fetch detailed information about a disease
 */
async function fetchDiseaseInfo(diseaseName) {
    try {
        const response = await fetch('/api/get_disease_info', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ disease: diseaseName })
        });

        if (!response.ok) {
            throw new Error('Disease not found');
        }

        const data = await response.json();
        return data.data;
    } catch (error) {
        console.error('Error:', error);
        return null;
    }
}

/**
 * Fetch list of all diseases
 */
async function fetchAllDiseases() {
    try {
        const response = await fetch('/api/diseases');
        const data = await response.json();
        state.diseasesList = data.diseases;
        return data.diseases;
    } catch (error) {
        console.error('Error:', error);
        return [];
    }
}

/**
 * Fetch a random health tip
 */
async function fetchHealthTip() {
    try {
        const response = await fetch('/api/health_tips');
        const data = await response.json();
        return data.tip;
    } catch (error) {
        console.error('Error:', error);
        return '💧 Stay hydrated and get adequate rest!';
    }
}

// ============================================================================
// MESSAGE DISPLAY
// ============================================================================

/**
 * Add message to DOM without updating state
 */
function addMessageToDOM(text, isUser, updateState = true) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    let htmlContent = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
    
    contentDiv.innerHTML = htmlContent;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'message-time';
    timeSpan.textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    messageDiv.appendChild(contentDiv);
    messageDiv.appendChild(timeSpan);

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (updateState) {
        state.chatHistory.push({
            text: text,
            isUser: isUser,
            timestamp: new Date()
        });
        updateCurrentSession();
    }
}

/**
 * Add message to chat (user or bot)
 */
function addMessage(text, isUser = true) {
    addMessageToDOM(text, isUser, true);
}

/**
 * Show loading indicator
 */
function showLoadingIndicator() {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot-message';
    messageDiv.id = 'loadingIndicator';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = '<span>●</span><span>●</span><span>●</span>';
    contentDiv.style.cssText = 'animation: pulse 1.5s infinite;';

    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageDiv;
}

/**
 * Remove loading indicator
 */
function removeLoadingIndicator() {
    const loader = document.getElementById('loadingIndicator');
    if (loader) {
        loader.remove();
    }
}

// ============================================================================
// DISEASE DISPLAY
// ============================================================================

/**
 * Display disease in modal
 */
async function showDiseaseModal(diseaseName) {
    const diseaseInfo = await fetchDiseaseInfo(diseaseName);

    if (!diseaseInfo) {
        alert('Unable to load disease information');
        return;
    }

    let html = `
        <h2>${diseaseName}</h2>
        
        <h3>📋 Diagnosis</h3>
        <p>${diseaseInfo.diagnosis}</p>
        
        <h3>💊 Recommended Medications</h3>
        <ul>
            ${diseaseInfo.prescriptions.map(med => `<li>${med}</li>`).join('')}
        </ul>
        
        <h3>👨‍⚕️ Recommended Specialist</h3>
        <p><strong>${diseaseInfo.specialist}</strong></p>
        
        <h3>⏱️ Typical Duration</h3>
        <p>${diseaseInfo.duration}</p>
        
        <h3>⚠️ Severity Level</h3>
        <p><strong>${diseaseInfo.severity}</strong></p>
        
        <h3>🔍 Symptoms</h3>
        <p>${diseaseInfo.symptoms.join(', ')}</p>
        
        <h3 style="margin-top: 25px;">⚠️ Important Notice</h3>
        <p style="color: #c62828; font-weight: 500;">
            This information is for educational purposes only and should not replace professional medical advice. 
            Always consult a qualified healthcare provider for proper diagnosis and treatment.
        </p>
    `;

    modalBody.innerHTML = html;
    diseaseModal.classList.add('active');
}

/**
 * Load and display all diseases
 */
async function loadDiseases() {
    const diseases = await fetchAllDiseases();

    if (diseases.length === 0) {
        diseasesGrid.innerHTML = '<p class="loading">Unable to load diseases</p>';
        return;
    }

    let html = '';
    for (const disease of diseases) {
        const info = await fetchDiseaseInfo(disease);
        const severityClass = `severity-${info.severity.toLowerCase().replace(' ', '-')}`;

        html += `
            <div class="disease-card" onclick="showDiseaseModal('${disease}')">
                <h3>${disease}</h3>
                <div class="disease-severity ${severityClass}">
                    ${info.severity}
                </div>
                <p><strong>Specialist:</strong> ${info.specialist}</p>
                <p><strong>Duration:</strong> ${info.duration}</p>
                <p style="font-size: 0.85em; color: #999; margin-top: 10px;">Click to view details →</p>
            </div>
        `;
    }

    diseasesGrid.innerHTML = html;
}

// ============================================================================
// CHAT HISTORY MANAGEMENT
// ============================================================================

/**
 * Create a new chat session
 */
function createNewSession() {
    const sessionId = Date.now();
    const session = {
        id: sessionId,
        messages: [],
        createdAt: new Date(),
        preview: 'New chat'
    };
    
    state.chatSessions.unshift(session);
    state.currentSessionId = sessionId;
    saveSessions();
    updateHistoryDisplay();
    
    return sessionId;
}

/**
 * Update the current session with latest messages
 */
function updateCurrentSession() {
    if (!state.currentSessionId) {
        createNewSession();
    }
    
    const session = state.chatSessions.find(s => s.id === state.currentSessionId);
    if (session) {
        session.messages = [...state.chatHistory];
        
        // Update preview with first user message
        const firstUserMsg = state.chatHistory.find(m => m.isUser);
        if (firstUserMsg) {
            session.preview = firstUserMsg.text.substring(0, 50);
        }
        
        saveSessions();
        updateHistoryDisplay();
    }
}

/**
 * Load a chat session
 */
function loadSession(sessionId) {
    const session = state.chatSessions.find(s => s.id === sessionId);
    if (!session) return;
    
    state.currentSessionId = sessionId;
    state.chatHistory = [...session.messages];
    
    // Clear and reload chat messages
    chatMessages.innerHTML = '';
    state.chatHistory.forEach(msg => {
        addMessageToDOM(msg.text, msg.isUser, false);
    });
    
    updateHistoryDisplay();
}

/**
 * Update the history display in sidebar
 */
function updateHistoryDisplay() {
    if (state.chatSessions.length === 0) {
        historyList.innerHTML = '<p class="history-empty">No chat history yet</p>';
        return;
    }
    
    let html = '';
    state.chatSessions.forEach(session => {
        const isActive = session.id === state.currentSessionId ? 'active' : '';
        const timeStr = formatTimeAgo(session.createdAt);
        
        html += `
            <div class="history-item ${isActive}" data-session-id="${session.id}">
                <div class="history-item-preview">${session.preview}</div>
                <div class="history-item-time">${timeStr}</div>
            </div>
        `;
    });
    
    historyList.innerHTML = html;
    
    // Add click listeners
    document.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', () => {
            const sessionId = parseInt(item.dataset.sessionId);
            loadSession(sessionId);
        });
    });
}

/**
 * Format time ago
 */
function formatTimeAgo(date) {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    
    return new Date(date).toLocaleDateString();
}

/**
 * Save sessions to localStorage
 */
function saveSessions() {
    try {
        const data = {
            sessions: state.chatSessions,
            currentSessionId: state.currentSessionId
        };
        localStorage.setItem('healthbot_sessions', JSON.stringify(data));
    } catch (e) {
        console.error('Failed to save sessions:', e);
    }
}

/**
 * Load sessions from localStorage
 */
function loadSessions() {
    try {
        const saved = localStorage.getItem('healthbot_sessions');
        if (saved) {
            const data = JSON.parse(saved);
            state.chatSessions = data.sessions || [];
            state.currentSessionId = data.currentSessionId;
            
            // Load current session if exists
            if (state.currentSessionId) {
                const session = state.chatSessions.find(s => s.id === state.currentSessionId);
                if (session && session.messages.length > 0) {
                    state.chatHistory = [...session.messages];
                    
                    // Reload messages into chat
                    chatMessages.innerHTML = '';
                    state.chatHistory.forEach(msg => {
                        addMessageToDOM(msg.text, msg.isUser, false);
                    });
                }
            }
            
            updateHistoryDisplay();
            return true;
        }
        return false;
    } catch (e) {
        console.error('Failed to load sessions:', e);
        return false;
    }
}

// ============================================================================
// EVENT HANDLERS
// ============================================================================

/**
 * Handle form submission
 */
chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const message = messageInput.value.trim();
    if (!message) return;

    // Add user message
    addMessage(message, true);
    messageInput.value = '';

    // Show loading and get response
    state.isLoading = true;
    showLoadingIndicator();

    const botResponse = await sendMessage(message);
    removeLoadingIndicator();

    // Add bot response
    addMessage(botResponse, false);
    state.isLoading = false;
});

/**
 * Handle quick action buttons
 */
quickButtons.forEach(button => {
    button.addEventListener('click', () => {
        messageInput.value = button.dataset.message;
        messageInput.focus();
        chatForm.dispatchEvent(new Event('submit'));
    });
});

/**
 * Handle navigation buttons
 */
navButtons.forEach(button => {
    button.addEventListener('click', () => {
        // Update active state
        navButtons.forEach(b => b.classList.remove('active'));
        button.classList.add('active');

        // Hide all sections
        sections.forEach(section => section.classList.remove('active'));

        // Show selected section
        const sectionName = button.dataset.section;
        const sectionId = `${sectionName}-section`;
        const section = document.getElementById(sectionId);

        if (section) {
            section.classList.add('active');

            // Load content if needed
            if (sectionName === 'diseases') {
                loadDiseases();
            }
        }
    });
});

/**
 * Handle clear chat
 */
clearChatBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to start a new chat? Current chat will be saved in history.')) {
        // Create new session
        createNewSession();
        
        // Clear current chat
        state.chatHistory = [];
        chatMessages.innerHTML = `
            <div class="message bot-message">
                <div class="message-content">
                    <p>👋 New chat started! Describe your symptoms and I'll help you.</p>
                </div>
                <span class="message-time">Just now</span>
            </div>
        `;
        
        // Add welcome message to state
        state.chatHistory.push({
            text: "👋 New chat started! Describe your symptoms and I'll help you.",
            isUser: false,
            timestamp: new Date()
        });
        
        updateCurrentSession();
        messageInput.focus();
    }
});

/**
 * Handle health tip button
 */
getTipBtn.addEventListener('click', async () => {
    getTipBtn.disabled = true;
    getTipBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';

    const tip = await fetchHealthTip();
    healthTip.innerHTML = `<p>${tip}</p>`;

    getTipBtn.disabled = false;
    getTipBtn.innerHTML = '<i class="fas fa-refresh"></i> Get a Tip';
});

/**
 * Handle modal close
 */
modalClose.addEventListener('click', () => {
    diseaseModal.classList.remove('active');
});

window.addEventListener('click', (event) => {
    if (event.target === diseaseModal) {
        diseaseModal.classList.remove('active');
    }
});

/**
 * Enter key handling in input
 */
messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !state.isLoading) {
        chatForm.dispatchEvent(new Event('submit'));
    }
});

/**
 * Handle history toggle
 */
historyToggle.addEventListener('click', () => {
    historyList.classList.toggle('collapsed');
    historyToggle.classList.toggle('collapsed');
});

// ============================================================================
// INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Load saved chat sessions
    const sessionsLoaded = loadSessions();
    
    // If no current session exists, create one with welcome message
    if (!sessionsLoaded || !state.currentSessionId || state.chatHistory.length === 0) {
        createNewSession();
        
        // Add welcome message to the new session
        const welcomeMsg = {
            text: "👋 Hello! I'm your Healthcare Assistant. I can help you identify possible diseases from symptoms, get diagnosis information, suggest medications, and recommend specialists.",
            isUser: false,
            timestamp: new Date()
        };
        
        state.chatHistory.push(welcomeMsg);
        updateCurrentSession();
    }
    
    // Preload diseases list
    fetchAllDiseases();

    // Focus on input
    messageInput.focus();

    console.log('Healthcare Chatbot loaded successfully!');
});

// ============================================================================
// UTILITY ANIMATIONS
// ============================================================================

// Add pulse animation for loading indicator
const style = document.createElement('style');
style.textContent = `
    @keyframes pulse {
        0%, 20% { opacity: 0.2; }
        50% { opacity: 1; }
        100% { opacity: 0.2; }
    }
    
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateY(10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;
document.head.appendChild(style);