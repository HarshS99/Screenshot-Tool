/**
 * AI Screenshot Tool - Frontend JavaScript
 */

// API Configuration
const API_BASE_URL = 'http://localhost:5001';

// DOM Elements
const urlInput = document.getElementById('urlInput');
const captureBtn = document.getElementById('captureBtn');
const fullPageCheck = document.getElementById('fullPageCheck');
const loadingIndicator = document.getElementById('loadingIndicator');
const loadingText = document.getElementById('loadingText');
const resultSection = document.getElementById('resultSection');
const analysisSection = document.getElementById('analysisSection');
const chatSection = document.getElementById('chatSection');
const screenshotImage = document.getElementById('screenshotImage');
const capturedUrl = document.getElementById('capturedUrl');
const browserUrl = document.getElementById('browserUrl');
const capturedTime = document.getElementById('capturedTime');
const downloadBtn = document.getElementById('downloadBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const newCaptureBtn = document.getElementById('newCaptureBtn');
const analysisContent = document.getElementById('analysisContent');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendChatBtn = document.getElementById('sendChatBtn');
const toastContainer = document.getElementById('toastContainer');

// State
let currentScreenshot = null;
let currentUrl = null;

// ================================
// Event Listeners
// ================================

captureBtn.addEventListener('click', captureScreenshot);

urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') captureScreenshot();
});

downloadBtn.addEventListener('click', downloadScreenshot);
analyzeBtn.addEventListener('click', analyzeScreenshot);
newCaptureBtn.addEventListener('click', resetTool);
sendChatBtn.addEventListener('click', sendChatMessage);

chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendChatMessage();
});

// Quick URL buttons
document.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        urlInput.value = btn.dataset.url;
        captureScreenshot();
    });
});

// Suggested questions
document.querySelectorAll('.suggest-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        chatInput.value = btn.dataset.question;
        sendChatMessage();
    });
});

// ================================
// Main Functions
// ================================

async function captureScreenshot() {
    let url = urlInput.value.trim();
    
    if (!url) {
        showToast('Please enter a URL', 'error');
        urlInput.focus();
        return;
    }
    
    // Show loading
    showLoading(true);
    hideResults();
    
    // Update loading messages
    const messages = [
        'Launching browser...',
        'Navigating to website...',
        'Waiting for page load...',
        'Capturing screenshot...',
        'Processing image...'
    ];
    
    let msgIndex = 0;
    const msgInterval = setInterval(() => {
        msgIndex = (msgIndex + 1) % messages.length;
        loadingText.textContent = messages[msgIndex];
    }, 1500);
    
    try {
        const response = await fetch(`${API_BASE_URL}/capture`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: url,
                full_page: fullPageCheck.checked
            })
        });
        
        const data = await response.json();
        
        clearInterval(msgInterval);
        
        if (data.success) {
            currentScreenshot = data;
            currentUrl = data.url;
            
            // Display results
            screenshotImage.src = `data:image/png;base64,${data.base64}`;
            capturedUrl.textContent = data.url;
            browserUrl.textContent = data.url;
            capturedTime.textContent = new Date().toLocaleString();
            
            // Show sections
            resultSection.classList.remove('hidden');
            chatSection.classList.remove('hidden');
            
            // Reset chat
            resetChat();
            
            showToast('Screenshot captured successfully! 📸', 'success');
        } else {
            showToast(`Error: ${data.error}`, 'error');
        }
    } catch (error) {
        clearInterval(msgInterval);
        console.error('Error:', error);
        showToast('Failed to capture. Is the server running?', 'error');
    } finally {
        showLoading(false);
    }
}

function downloadScreenshot() {
    if (!currentScreenshot) {
        showToast('No screenshot to download', 'error');
        return;
    }
    
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${currentScreenshot.base64}`;
    link.download = currentScreenshot.filename || 'screenshot.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Screenshot downloaded! 💾', 'success');
}

async function analyzeScreenshot() {
    if (!currentScreenshot || !currentUrl) {
        showToast('Please capture a screenshot first', 'error');
        return;
    }
    
    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Analyzing...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                image: currentScreenshot.base64,
                url: currentUrl
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            analysisContent.innerHTML = formatAnalysis(data.analysis);
            analysisSection.classList.remove('hidden');
            analysisSection.scrollIntoView({ behavior: 'smooth' });
            showToast('Analysis complete! 🤖', 'success');
        } else {
            showToast(`Error: ${data.error}`, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Analysis failed. Check your API key.', 'error');
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<i class="fas fa-brain"></i> <span>AI Analysis</span>';
    }
}

async function sendChatMessage() {
    const question = chatInput.value.trim();
    
    if (!question) return;
    
    if (!currentUrl) {
        showToast('Please capture a screenshot first', 'error');
        return;
    }
    
    // Hide welcome message
    const welcome = chatMessages.querySelector('.chat-welcome');
    if (welcome) welcome.remove();
    
    // Add user message
    addChatMessage(question, 'user');
    chatInput.value = '';
    
    // Disable input
    chatInput.disabled = true;
    sendChatBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: currentUrl,
                question: question
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            addChatMessage(data.answer, 'ai');
        } else {
            addChatMessage(`Error: ${data.error}`, 'ai');
        }
    } catch (error) {
        console.error('Error:', error);
        addChatMessage('Failed to get response. Please try again.', 'ai');
    } finally {
        chatInput.disabled = false;
        sendChatBtn.disabled = false;
        chatInput.focus();
    }
}

// ================================
// Helper Functions
// ================================

function showLoading(show) {
    if (show) {
        loadingIndicator.classList.remove('hidden');
        captureBtn.classList.add('loading');
        captureBtn.disabled = true;
    } else {
        loadingIndicator.classList.add('hidden');
        captureBtn.classList.remove('loading');
        captureBtn.disabled = false;
    }
}

function hideResults() {
    resultSection.classList.add('hidden');
    analysisSection.classList.add('hidden');
    chatSection.classList.add('hidden');
}

function resetTool() {
    hideResults();
    urlInput.value = '';
    urlInput.focus();
    currentScreenshot = null;
    currentUrl = null;
}

function resetChat() {
    chatMessages.innerHTML = `
        <div class="chat-welcome">
            <div class="welcome-icon">
                <i class="fas fa-hand-sparkles"></i>
            </div>
            <h3>How can I help?</h3>
            <p>Ask me anything about this website!</p>
            <div class="suggested-questions">
                <button class="suggest-btn" data-question="What technologies might this website use?">
                    💻 Tech stack?
                </button>
                <button class="suggest-btn" data-question="How can I improve this website's SEO?">
                    🔍 SEO tips?
                </button>
                <button class="suggest-btn" data-question="Is this website mobile-friendly?">
                    📱 Mobile friendly?
                </button>
            </div>
        </div>
    `;
    
    // Re-attach event listeners
    document.querySelectorAll('.suggest-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            chatInput.value = btn.dataset.question;
            sendChatMessage();
        });
    });
}

function addChatMessage(message, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}`;
    
    const senderLabel = sender === 'user' ? '👤 You' : '🤖 AI';
    
    messageDiv.innerHTML = `
        <div class="sender">${senderLabel}</div>
        <div class="content">${formatMessage(message)}</div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function formatAnalysis(text) {
    return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/#{1,3}\s?(.*?)(\n|$)/g, '<h3>$1</h3>')
        .replace(/\n/g, '<br>');
}

function formatMessage(text) {
    return text.replace(/\n/g, '<br>');
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };
    
    toast.innerHTML = `
        <i class="fas ${icons[type] || icons.info}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add toastOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes toastOut {
        to {
            opacity: 0;
            transform: translateX(100px);
        }
    }
`;
document.head.appendChild(style);

// ================================
// Initialize
// ================================
console.log('📸 AI Screenshot Tool initialized');
console.log('🔗 API URL:', API_BASE_URL);
