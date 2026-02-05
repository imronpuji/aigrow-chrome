/**
 * API utility functions for communicating with the NotebookLM backend
 */

export class APIService {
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
      // Check if running in Chrome extension context
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['authToken', 'token'], (result) => {
          // Check both authToken (email login) and token (Google login)
          this.token = result.authToken || result.token || null;
          resolve(this.token);
        });
      } else {
        // Fallback for development environment
        this.token = localStorage.getItem('authToken') || localStorage.getItem('token') || null;
        resolve(this.token);
      }
    });
  }

  /**
   * Store token in Chrome storage
   */
  async storeToken(token, isGoogleAuth = false) {
    this.token = token;
    return new Promise((resolve) => {
      // Check if running in Chrome extension context
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const key = isGoogleAuth ? 'token' : 'authToken';
        chrome.storage.local.set({ [key]: token }, resolve);
      } else {
        // Fallback for development environment
        const key = isGoogleAuth ? 'token' : 'authToken';
        localStorage.setItem(key, token);
        resolve();
      }
    });
  }

  /**
   * Clear stored token
   */
  async clearToken() {
    this.token = null;
    return new Promise((resolve) => {
      // Check if running in Chrome extension context
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.remove(['authToken', 'token'], resolve);
      } else {
        // Fallback for development environment
        localStorage.removeItem('authToken');
        localStorage.removeItem('token');
        resolve();
      }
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
   * Send chat message to AI - simple and clean
   */
  async sendChatMessage(message, contextDocs = [], context = '') {
    const response = await this.makeRequest('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        query: message,
        context_docs: contextDocs,
        context: context
      })
    });
    
    return {
      response: response.response,
      question: response.question,
      citations: response.citations || [],
      commands: response.commands || []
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
   * Logout from Google (Chrome identity)
   */
  async logoutFromGoogle() {
    try {
      // Use chrome.identity API directly
      if (chrome?.identity) {
        chrome.identity.getAuthToken({ interactive: false }, (token) => {
          if (token) {
            chrome.identity.removeCachedAuthToken({ token }, () => {
              if (chrome.runtime.lastError) {
                console.error('Error removing token:', chrome.runtime.lastError);
              } else {
                console.log('Successfully logged out from Google');
              }
            });
          }
        });
      }
    } catch (error) {
      console.error('Error logging out from Google:', error);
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
