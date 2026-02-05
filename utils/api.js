/**
 * API utility functions for communicating with the NotebookLM backend
 */

class APIService {
  constructor() {
    this.baseURL = 'https://dev-api.aigrow.id/api/v1';
    this.token = null;
  }

  /**
   * Set the authentication token
   */
  setToken(token) {
    this.token = token;
  }

  /**
   * Get stored token from Chrome storage
   */
  async getStoredToken() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['authToken'], (result) => {
        this.token = result.authToken || null;
        resolve(this.token);
      });
    });
  }

  /**
   * Store token in Chrome storage
   */
  async storeToken(token) {
    this.token = token;
    return new Promise((resolve) => {
      chrome.storage.local.set({ authToken: token }, resolve);
    });
  }

  /**
   * Clear stored token
   */
  async clearToken() {
    this.token = null;
    return new Promise((resolve) => {
      chrome.storage.local.remove(['authToken'], resolve);
    });
  }

  /**
   * Make authenticated API request
   */
  async makeRequest(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const config = {
      method: 'GET',
      headers,
      ...options
    };

    try {
      const response = await fetch(url, config);
      
      if (response.status === 401) {
        // Token expired or invalid
        await this.clearToken();
        throw new Error('Authentication required. Please log in again.');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API Request failed:', error);
      throw error;
    }
  }

  /**
   * Authenticate user with email and password
   */
  async login(email, password) {
    const response = await this.makeRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        accessFrom: 'aigrow.id'
      })
    });

    if (response.access_token) {
      await this.storeToken(response.access_token);
      return response;
    }

    throw new Error('Login failed: No access token received');
  }

  /**
   * Get current user information
   */
  async getCurrentUser() {
    return await this.makeRequest('/users/profile');
  }

  /**
   * Send chat message to AI
   */
  async sendChatMessage(message, contextDocs = []) {
    const response = await this.makeRequest('/ai/query', {
      method: 'POST',
      body: JSON.stringify({
        query: message,
        context_docs: contextDocs
      })
    });
    
    // Return the response in the expected format
    return {
      response: response.response,
      question: response.question,
      citations: response.citations || []
    };
  }

  /**
   * Get available chatbots
   */
  async getChatbots() {
    return await this.makeRequest('/chatbots');
  }

  /**
   * Send message to a specific chatbot
   */
  async sendChatbotMessage(accessToken, message, sessionId = null) {
    return await this.makeRequest(`/chatbots/chat-http?access_token=${accessToken}&session_id=${sessionId || ''}`, {
      method: 'POST',
      body: JSON.stringify({
        message
      })
    });
  }

  /**
   * Search documents
   */
  async searchDocuments(query, filters = {}) {
    return await this.makeRequest('/search', {
      method: 'POST',
      body: JSON.stringify({
        query,
        filters
      })
    });
  }

  /**
   * Get user's documents
   */
  async getDocuments() {
    return await this.makeRequest('/documents');
  }

  /**
   * Get user's notes
   */
  async getNotes() {
    return await this.makeRequest('/notes');
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      await this.makeRequest('/auth/logout', { method: 'POST' });
    } finally {
      await this.clearToken();
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated() {
    if (!this.token) {
      await this.getStoredToken();
    }
    return !!this.token;
  }
}

// Create singleton instance
const apiService = new APIService();

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = apiService;
} else {
  window.APIService = apiService;
}
