/**
 * Chrome storage utility functions
 */

export class StorageService {
  /**
   * Store data in Chrome local storage
   */
  static async set(key, value) {
    return new Promise((resolve) => {
      // Check if running in Chrome extension context
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ [key]: value }, resolve);
      } else {
        // Fallback for development environment
        localStorage.setItem(key, JSON.stringify(value));
        resolve();
      }
    });
  }

  /**
   * Get data from Chrome local storage
   */
  static async get(key) {
    return new Promise((resolve) => {
      // Check if running in Chrome extension context
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get([key], (result) => {
          resolve(result[key] || null);
        });
      } else {
        // Fallback for development environment
        const value = localStorage.getItem(key);
        resolve(value ? JSON.parse(value) : null);
      }
    });
  }

  /**
   * Remove data from Chrome local storage
   */
  static async remove(key) {
    return new Promise((resolve) => {
      // Check if running in Chrome extension context
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.remove([key], resolve);
      } else {
        // Fallback for development environment
        localStorage.removeItem(key);
        resolve();
      }
    });
  }

  /**
   * Clear all storage
   */
  static async clear() {
    return new Promise((resolve) => {
      // Check if running in Chrome extension context
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.clear(resolve);
      } else {
        // Fallback for development environment
        localStorage.clear();
        resolve();
      }
    });
  }

  /**
   * Get multiple keys at once
   */
  static async getMultiple(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (result) => {
        resolve(result);
      });
    });
  }

  /**
   * Set multiple key-value pairs
   */
  static async setMultiple(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, resolve);
    });
  }

  // Chat History Management
  static async saveChatHistory(chatId, messages) {
    const history = await this.getChatHistory();
    history[chatId] = {
      messages,
      timestamp: Date.now(),
      url: window.location?.href || 'unknown'
    };
    return this.set('chatHistory', history);
  }

  static async getChatHistory() {
    return await this.get('chatHistory') || {};
  }

  static async getChatById(chatId) {
    const history = await this.getChatHistory();
    return history[chatId] || null;
  }

  static async deleteChat(chatId) {
    const history = await this.getChatHistory();
    delete history[chatId];
    return this.set('chatHistory', history);
  }

  static async clearChatHistory() {
    return this.remove('chatHistory');
  }

  // Settings Management
  static async saveSettings(settings) {
    return this.set('settings', settings);
  }

  static async getSettings() {
    const defaultSettings = {
      theme: 'light',
      autoSave: true,
      contextLength: 4000,
      selectedModel: 'gpt-4o-mini',
      shortcuts: {
        openPopup: 'Ctrl+Shift+A',
        quickAsk: 'Ctrl+Shift+Q'
      },
      apiEndpoint: 'https://dev-api.aigrow.id/api/v1'
    };
    
    const settings = await this.get('settings') || {};
    return { ...defaultSettings, ...settings };
  }

  // User Preferences
  static async saveUserPreferences(preferences) {
    return this.set('userPreferences', preferences);
  }

  static async getUserPreferences() {
    const defaultPreferences = {
      autoSummarize: false,
      showTypingIndicator: true,
      enableContextMenu: true,
      enableKeyboardShortcuts: true,
      rememberLastChat: true
    };
    
    const preferences = await this.get('userPreferences') || {};
    return { ...defaultPreferences, ...preferences };
  }

  // Selected Text Context
  static async saveSelectedText(text, url, timestamp) {
    const context = {
      text,
      url,
      timestamp,
      id: Date.now().toString()
    };
    
    const contexts = await this.get('selectedTextContexts') || [];
    contexts.unshift(context);
    
    // Keep only last 10 contexts
    if (contexts.length > 10) {
      contexts.splice(10);
    }
    
    return this.set('selectedTextContexts', contexts);
  }

  static async getSelectedTextContexts() {
    return await this.get('selectedTextContexts') || [];
  }

  static async clearSelectedTextContexts() {
    return this.remove('selectedTextContexts');
  }
}
