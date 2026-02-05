/**
 * Popup script for the AI Grow Assistant Chrome extension
 */

class PopupApp {
  constructor() {
    this.apiService = window.APIService;
    this.storageService = window.StorageService;
    this.constants = window.CONSTANTS;
    this.isAuthenticated = false;
    this.currentChatId = null;
    this.messageCount = 0;
    
    this.init();
  }

  async init() {
    try {
      // Set popup dimensions
      this.setPopupDimensions();
      
      // Show loading screen
      this.showScreen('loading');
      
      // Check authentication status
      await this.checkAuthentication();
      
      // Initialize UI
      this.initializeUI();
      
      // Load chat history if authenticated
      if (this.isAuthenticated) {
        await this.loadChatHistory();
      }
      
      // Hide loading screen and show appropriate screen
      this.showScreen(this.isAuthenticated ? 'chat' : 'login');
      
    } catch (error) {
      console.error('Initialization error:', error);
      this.showError('Failed to initialize the extension');
    }
  }

  setPopupDimensions() {
    // Force popup dimensions
    document.body.style.width = '400px';
    document.body.style.minWidth = '400px';
    document.body.style.maxWidth = '400px';
    document.body.style.height = '600px';
    document.body.style.minHeight = '400px';
    document.body.style.maxHeight = '600px';
    
    // Also set on the app container
    const app = document.getElementById('app');
    if (app) {
      app.style.width = '400px';
      app.style.minWidth = '400px';
      app.style.maxWidth = '400px';
      app.style.height = '600px';
      app.style.minHeight = '400px';
      app.style.maxHeight = '600px';
    }
  }

  async checkAuthentication() {
    try {
      this.isAuthenticated = await this.apiService.isAuthenticated();
      if (this.isAuthenticated) {
        // Verify token is still valid
        try {
          await this.apiService.getCurrentUser();
        } catch (error) {
          console.log('Token invalid, logging out');
          await this.apiService.logout();
          this.isAuthenticated = false;
        }
      }
    } catch (error) {
      console.error('Authentication check failed:', error);
      this.isAuthenticated = false;
    }
  }

  initializeUI() {
    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', this.handleLogin.bind(this));
    }

    // Chat input
    const messageInput = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');
    
    if (messageInput) {
      messageInput.addEventListener('input', this.handleInputChange.bind(this));
      messageInput.addEventListener('keydown', this.handleKeyDown.bind(this));
    }
    
    if (sendBtn) {
      sendBtn.addEventListener('click', this.handleSendMessage.bind(this));
    }

    // Header buttons
    const settingsBtn = document.getElementById('settings-btn');
    const logoutBtn = document.getElementById('logout-btn');
    
    if (settingsBtn) {
      settingsBtn.addEventListener('click', this.openSettings.bind(this));
    }
    
    if (logoutBtn) {
      logoutBtn.addEventListener('click', this.handleLogout.bind(this));
    }

    // Other buttons
    const clearChatBtn = document.getElementById('clear-chat-btn');
    const exportChatBtn = document.getElementById('export-chat-btn');
    const retryBtn = document.getElementById('retry-btn');
    
    if (clearChatBtn) {
      clearChatBtn.addEventListener('click', this.clearChat.bind(this));
    }
    
    if (exportChatBtn) {
      exportChatBtn.addEventListener('click', this.exportChat.bind(this));
    }
    
    if (retryBtn) {
      retryBtn.addEventListener('click', this.retry.bind(this));
    }
  }

  showScreen(screenName) {
    const screens = ['loading', 'login', 'chat', 'error'];
    screens.forEach(screen => {
      const element = document.getElementById(`${screen}-screen`);
      if (element) {
        element.classList.toggle('hidden', screen !== screenName);
      }
    });
  }

  showError(message) {
    const errorMessage = document.getElementById('error-message');
    if (errorMessage) {
      errorMessage.textContent = message;
    }
    this.showScreen('error');
  }

  async handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const loginBtn = document.getElementById('login-btn');
    
    if (!email || !password) {
      this.showNotification('Please enter both email and password', 'error');
      return;
    }

    try {
      // Show loading state
      loginBtn.disabled = true;
      loginBtn.querySelector('.btn-text').classList.add('hidden');
      loginBtn.querySelector('.btn-loading').classList.remove('hidden');

      // Attempt login
      const response = await this.apiService.login(email, password);
      
      this.isAuthenticated = true;
      this.showNotification('Successfully logged in!', 'success');
      
      // Load chat history
      await this.loadChatHistory();
      
      // Show chat screen
      this.showScreen('chat');
      
    } catch (error) {
      console.error('Login error:', error);
      this.showNotification(error.message || 'Login failed. Please try again.', 'error');
    } finally {
      // Reset button state
      loginBtn.disabled = false;
      loginBtn.querySelector('.btn-text').classList.remove('hidden');
      loginBtn.querySelector('.btn-loading').classList.add('hidden');
    }
  }

  async handleLogout() {
    try {
      await this.apiService.logout();
      this.isAuthenticated = false;
      this.currentChatId = null;
      this.messageCount = 0;
      
      // Clear chat messages
      this.clearChatMessages();
      
      // Show login screen
      this.showScreen('login');
      
      this.showNotification('Successfully logged out!', 'success');
      
    } catch (error) {
      console.error('Logout error:', error);
      this.showNotification('Logout failed. Please try again.', 'error');
    }
  }

  handleInputChange(event) {
    const input = event.target;
    const sendBtn = document.getElementById('send-btn');
    const charCount = document.getElementById('char-count');
    
    // Auto-resize textarea
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    
    // Update send button state
    const hasText = input.value.trim().length > 0;
    sendBtn.disabled = !hasText;
    
    // Update character count
    if (charCount) {
      charCount.textContent = `${input.value.length}/4000`;
    }
  }

  handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.handleSendMessage();
    }
  }

  async handleSendMessage() {
    const messageInput = document.getElementById('message-input');
    const message = messageInput.value.trim();
    
    if (!message || !this.isAuthenticated) return;

    try {
      // Add user message to chat
      this.addMessage('user', message);
      
      // Clear input
      messageInput.value = '';
      messageInput.style.height = 'auto';
      document.getElementById('send-btn').disabled = true;
      document.getElementById('char-count').textContent = '0/4000';
      
      // Show typing indicator
      this.showTypingIndicator();
      
      // Send message to API
      const response = await this.apiService.sendChatMessage(message);
      
      // Hide typing indicator
      this.hideTypingIndicator();
      
      // Add AI response to chat
      this.addMessage('assistant', response.response);
      
      // Save chat to storage
      await this.saveCurrentChat();
      
    } catch (error) {
      console.error('Send message error:', error);
      this.hideTypingIndicator();
      this.addMessage('assistant', 'Sorry, I encountered an error. Please try again.');
      this.showNotification('Failed to send message. Please try again.', 'error');
    }
  }

  addMessage(sender, content, timestamp = null) {
    const chatMessages = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const time = timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    messageDiv.innerHTML = `
      <div class="message-avatar">${sender === 'user' ? 'U' : 'AI'}</div>
      <div class="message-content">
        <div class="message-text">${this.formatMessage(content)}</div>
        <div class="message-time">${time}</div>
      </div>
    `;
    
    // Remove welcome message if it exists
    const welcomeMessage = chatMessages.querySelector('.welcome-message');
    if (welcomeMessage) {
      welcomeMessage.remove();
    }
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    this.messageCount++;
  }

  formatMessage(content) {
    // Basic markdown-like formatting
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  showTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
      indicator.classList.remove('hidden');
    }
  }

  hideTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
      indicator.classList.add('hidden');
    }
  }

  clearChatMessages() {
    const chatMessages = document.getElementById('chat-messages');
    if (chatMessages) {
      chatMessages.innerHTML = `
        <div class="welcome-message">
          <div class="welcome-icon">🤖</div>
          <h3>Welcome to AI Grow Assistant!</h3>
          <p>I'm here to help you with any questions while you browse. Try asking me about the current page or any selected text.</p>
        </div>
      `;
    }
    this.messageCount = 0;
  }

  async clearChat() {
    if (confirm('Are you sure you want to clear the chat?')) {
      this.clearChatMessages();
      this.currentChatId = null;
      await this.storageService.remove('currentChatId');
      this.showNotification('Chat cleared', 'success');
    }
  }

  async exportChat() {
    const chatMessages = document.querySelectorAll('.message');
    if (chatMessages.length === 0) {
      this.showNotification('No messages to export', 'info');
      return;
    }

    let exportText = 'AI Grow Assistant Chat Export\n';
    exportText += '============================\n\n';
    exportText += `Export Date: ${new Date().toLocaleString()}\n\n`;

    chatMessages.forEach(message => {
      const sender = message.classList.contains('user') ? 'User' : 'AI Assistant';
      const content = message.querySelector('.message-text').textContent;
      const time = message.querySelector('.message-time').textContent;
      
      exportText += `[${time}] ${sender}:\n${content}\n\n`;
    });

    // Create and download file
    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-grow-chat-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showNotification('Chat exported successfully', 'success');
  }

  async loadChatHistory() {
    try {
      const history = await this.storageService.getChatHistory();
      const currentChatId = await this.storageService.get('currentChatId');
      
      if (currentChatId && history[currentChatId]) {
        this.currentChatId = currentChatId;
        const chat = history[currentChatId];
        
        // Clear welcome message
        this.clearChatMessages();
        
        // Load messages
        chat.messages.forEach(msg => {
          this.addMessage(msg.sender, msg.content, msg.timestamp);
        });
      }
    } catch (error) {
      console.error('Load chat history error:', error);
    }
  }

  async saveCurrentChat() {
    try {
      const messages = Array.from(document.querySelectorAll('.message')).map(msg => ({
        sender: msg.classList.contains('user') ? 'user' : 'assistant',
        content: msg.querySelector('.message-text').textContent,
        timestamp: msg.querySelector('.message-time').textContent
      }));

      if (messages.length > 0) {
        if (!this.currentChatId) {
          this.currentChatId = Date.now().toString();
        }
        
        await this.storageService.saveChatHistory(this.currentChatId, messages);
        await this.storageService.set('currentChatId', this.currentChatId);
      }
    } catch (error) {
      console.error('Save chat error:', error);
    }
  }

  openSettings() {
    chrome.runtime.openOptionsPage();
  }

  retry() {
    this.init();
  }

  showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Style the notification
    Object.assign(notification.style, {
      position: 'fixed',
      top: '20px',
      right: '20px',
      padding: '12px 16px',
      borderRadius: '8px',
      color: 'white',
      fontSize: '14px',
      fontWeight: '500',
      zIndex: '10000',
      maxWidth: '300px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      transform: 'translateX(100%)',
      transition: 'transform 0.3s ease'
    });

    // Set background color based on type
    const colors = {
      success: '#28a745',
      error: '#dc3545',
      warning: '#ffc107',
      info: '#17a2b8'
    };
    notification.style.backgroundColor = colors[type] || colors.info;

    document.body.appendChild(notification);

    // Animate in
    setTimeout(() => {
      notification.style.transform = 'translateX(0)';
    }, 100);

    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupApp();
});
