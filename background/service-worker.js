/**
 * Background service worker for AI Grow Assistant Chrome extension
 */

// Note: Service workers can't use importScripts with ES modules
// We'll define constants inline or use a different approach

class BackgroundService {
  constructor() {
    this.apiService = null;
    this.storageService = null;
    this.constants = null;
    
    this.init();
  }

  init() {
    // Initialize services
    this.initializeServices();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Initialize context menus
    this.initializeContextMenus();
    
    // Set up keyboard shortcuts
    this.setupKeyboardShortcuts();
  }

  initializeServices() {
    // Note: We can't directly import modules in service workers
    // We'll need to recreate the API service functionality here
    this.baseURL = 'https://dev-api.aigrow.id/api/v1';
    
    this.apiService = {
      baseURL: 'https://dev-api.aigrow.id/api/v1',
      token: null,

      async getStoredToken() {
        return new Promise((resolve) => {
          chrome.storage.local.get(['authToken'], (result) => {
            resolve(result.authToken || null);
          });
        });
      },

      async storeToken(token) {
        return new Promise((resolve) => {
          chrome.storage.local.set({ authToken: token }, resolve);
        });
      },

      async clearToken() {
        return new Promise((resolve) => {
          chrome.storage.local.remove(['authToken'], resolve);
        });
      },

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
      },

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
      },

      async isAuthenticated() {
        if (!this.token) {
          this.token = await this.getStoredToken();
        }
        return !!this.token;
      }
    };

    this.storageService = {
      async get(key) {
        return new Promise((resolve) => {
          chrome.storage.local.get([key], (result) => {
            resolve(result[key] || null);
          });
        });
      },

      async set(key, value) {
        return new Promise((resolve) => {
          chrome.storage.local.set({ [key]: value }, resolve);
        });
      },

      async saveSelectedText(text, url, timestamp) {
        const context = {
          text,
          url,
          timestamp,
          id: Date.now().toString()
        };
        
        const contexts = await this.get('selectedTextContexts') || [];
        contexts.unshift(context);
        
        if (contexts.length > 10) {
          contexts.splice(10);
        }
        
        return this.set('selectedTextContexts', contexts);
      }
    };
  }

  setupEventListeners() {
    // Handle messages from popup and content scripts
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async response
    });

    // Handle extension installation
    chrome.runtime.onInstalled.addListener((details) => {
      this.handleInstallation(details);
    });

    // Handle tab updates for context menu
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && tab.url) {
        this.updateContextMenus(tab);
      }
    });

    // Handle action button clicks
    chrome.action.onClicked.addListener(async (tab) => {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    });
  }

  async handleMessage(request, sender, sendResponse) {
    try {
      switch (request.type) {
        case 'AUTHENTICATE':
          await this.handleAuthentication(request, sendResponse);
          break;
          
        case 'SEND_MESSAGE':
          await this.handleSendMessage(request, sendResponse);
          break;
          
        case 'GET_SELECTED_TEXT':
          await this.handleGetSelectedText(request, sendResponse);
          break;
          
        case 'SAVE_SELECTED_TEXT':
          await this.handleSaveSelectedText(request, sendResponse);
          break;
          
        case 'SHOW_NOTIFICATION':
          await this.handleShowNotification(request, sendResponse);
          break;
          
        case 'GET_SETTINGS':
          await this.handleGetSettings(request, sendResponse);
          break;
          
        case 'UPDATE_SETTINGS':
          await this.handleUpdateSettings(request, sendResponse);
          break;
          
        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Message handling error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleAuthentication(request, sendResponse) {
    try {
      const { email, password } = request.data;
      
      const response = await fetch(`${this.apiService.baseURL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password,
          accessFrom: 'aigrow.id'
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Authentication failed');
      }

      const data = await response.json();
      
      if (data.access_token) {
        await this.apiService.storeToken(data.access_token);
        this.apiService.token = data.access_token;
        
        sendResponse({ 
          success: true, 
          data: {
            token: data.access_token,
            user: {
              email: data.email,
              fullName: data.full_name
            }
          }
        });
      } else {
        throw new Error('No access token received');
      }
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleSendMessage(request, sendResponse) {
    try {
      const { message, contextDocs = [] } = request.data;
      
      // Get token if not already loaded
      if (!this.apiService.token) {
        this.apiService.token = await this.apiService.getStoredToken();
      }
      
      if (!this.apiService.token) {
        throw new Error('Authentication required');
      }

      const response = await this.apiService.sendChatMessage(message, contextDocs);
      sendResponse({ success: true, data: response });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleGetSelectedText(request, sendResponse) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      const response = await chrome.tabs.sendMessage(tab.id, {
        type: 'GET_SELECTED_TEXT'
      });
      
      sendResponse({ success: true, data: response });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleSaveSelectedText(request, sendResponse) {
    try {
      const { text, url, timestamp } = request.data;
      await this.storageService.saveSelectedText(text, url, timestamp);
      sendResponse({ success: true });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleShowNotification(request, sendResponse) {
    try {
      const { message, type = 'basic', title = 'AI Grow Assistant' } = request.data;
      
      if (chrome.notifications && chrome.notifications.create) {
        await chrome.notifications.create({
          type: 'basic',
          iconUrl: 'assets/icons/icon-48.png',
          title,
          message
        });
      } else {
        console.log('Notifications API not available');
      }
      
      sendResponse({ success: true });
    } catch (error) {
      console.error('Notification error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleGetSettings(request, sendResponse) {
    try {
      const settings = await this.storageService.get('settings') || {};
      sendResponse({ success: true, data: settings });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleUpdateSettings(request, sendResponse) {
    try {
      const { settings } = request.data;
      await this.storageService.set('settings', settings);
      sendResponse({ success: true });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  initializeContextMenus() {
    // Remove existing context menus
    chrome.contextMenus.removeAll(() => {
      try {
        // Create context menu items
        chrome.contextMenus.create({
          id: 'ask-ai-about-text',
          title: 'Ask AI about this text',
          contexts: ['selection']
        });

        chrome.contextMenus.create({
          id: 'summarize-page',
          title: 'Summarize this page',
          contexts: ['page']
        });

        chrome.contextMenus.create({
          id: 'explain-code',
          title: 'Explain this code',
          contexts: ['selection']
        });

        chrome.contextMenus.create({
          id: 'translate-text',
          title: 'Translate this text',
          contexts: ['selection']
        });
      } catch (error) {
        console.error('Error creating context menus:', error);
      }
    });

    // Handle context menu clicks
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      this.handleContextMenuClick(info, tab);
    });
  }

  async handleContextMenuClick(info, tab) {
    try {
      switch (info.menuItemId) {
        case 'ask-ai-about-text':
          await this.handleAskAboutText(info, tab);
          break;
          
        case 'summarize-page':
          await this.handleSummarizePage(tab);
          break;
          
        case 'explain-code':
          await this.handleExplainCode(info, tab);
          break;
          
        case 'translate-text':
          await this.handleTranslateText(info, tab);
          break;
      }
    } catch (error) {
      console.error('Context menu click error:', error);
    }
  }

  async handleAskAboutText(info, tab) {
    const selectedText = info.selectionText;
    if (!selectedText) return;

    // Check if URL is accessible (not chrome:// or extension pages)
    if (this.isRestrictedUrl(tab.url)) {
      console.log('Cannot access restricted URL:', tab.url);
      return;
    }

    // Save selected text context
    await this.storageService.saveSelectedText(
      selectedText,
      tab.url,
      Date.now()
    );

    // Open side panel with pre-filled message
    await chrome.sidePanel.open({ windowId: tab.windowId });
    
    // Send message to side panel
    chrome.runtime.sendMessage({
      type: 'CONTEXT_MENU_ACTION',
      action: 'ask_about_text',
      data: { selectedText, url: tab.url }
    });
  }

  async handleSummarizePage(tab) {
    // Check if URL is accessible
    if (this.isRestrictedUrl(tab.url)) {
      console.log('Cannot access restricted URL:', tab.url);
      return;
    }

    try {
      // Get comprehensive page content
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: () => {
          // Enhanced text extraction function
          function extractAllPageText() {
            try {
              // Clone the document to avoid modifying the original
              const clonedDoc = document.cloneNode(true);
              
              // Remove script, style, and styling-related elements to keep only text content
              const unwantedElements = clonedDoc.querySelectorAll(
                'script, style, noscript, link[rel="stylesheet"], ' +
                'link[type="text/css"], link[href*=".css"], ' +
                '[class*="style"], [id*="style"], ' +
                'link[rel*="icon"], link[rel*="stylesheet"]'
              );
              unwantedElements.forEach(el => el.remove());

              // Get all text content from the entire body
              const allText = extractAllTextFromElement(clonedDoc.body);

              // Clean up the text
              return cleanExtractedText(allText);
            } catch (error) {
              console.error('Error extracting page content:', error);
              // Fallback to simple body text extraction
              return document.body ? cleanExtractedText(document.body.innerText) : '';
            }
          }

          // Helper function to extract all text from an element recursively
          function extractAllTextFromElement(element) {
            if (!element) return '';
            
            let text = '';
            
            // Process text nodes directly
            const walker = document.createTreeWalker(
              element,
              NodeFilter.SHOW_TEXT,
              {
                acceptNode: function(node) {
                  // Skip text nodes that are empty or only whitespace
                  if (!node.textContent || node.textContent.trim() === '') {
                    return NodeFilter.FILTER_REJECT;
                  }
                  return NodeFilter.FILTER_ACCEPT;
                }
              }
            );

            let node;
            while (node = walker.nextNode()) {
              text += node.textContent + ' ';
            }

            return text;
          }

          // Helper function to clean extracted text
          function cleanExtractedText(text) {
            if (!text) return '';
            
            return text
              // Replace multiple whitespace characters with single space
              .replace(/\s+/g, ' ')
              // Remove leading/trailing whitespace
              .trim()
              // Remove excessive line breaks and normalize
              .replace(/\n\s*\n/g, '\n\n')
              // Remove any remaining HTML entities
              .replace(/&[a-zA-Z0-9#]+;/g, ' ')
              // Clean up any remaining HTML tags (safety check)
              .replace(/<[^>]*>/g, ' ')
              // Final whitespace cleanup
              .replace(/\s+/g, ' ')
              .trim();
          }

          // Execute the extraction
          return extractAllPageText();
        }
      });

      const pageContent = results[0]?.result || '';
      
      if (pageContent) {
        // Save page content as context
        await this.storageService.saveSelectedText(
          pageContent,
          tab.url,
          Date.now()
        );

        // Open side panel with pre-filled message
        await chrome.sidePanel.open({ windowId: tab.windowId });
        
        // Send message to side panel
        chrome.runtime.sendMessage({
          type: 'CONTEXT_MENU_ACTION',
          action: 'summarize_page',
          data: { pageContent, url: tab.url }
        });
      }
    } catch (error) {
      console.error('Error executing script on page:', error);
    }
  }

  async handleExplainCode(info, tab) {
    const selectedText = info.selectionText;
    if (!selectedText) return;

    // Check if URL is accessible
    if (this.isRestrictedUrl(tab.url)) {
      console.log('Cannot access restricted URL:', tab.url);
      return;
    }

    // Save selected text context
    await this.storageService.saveSelectedText(
      selectedText,
      tab.url,
      Date.now()
    );

    // Open side panel with pre-filled message
    await chrome.sidePanel.open({ windowId: tab.windowId });
    
    // Send message to side panel
    chrome.runtime.sendMessage({
      type: 'CONTEXT_MENU_ACTION',
      action: 'explain_code',
      data: { selectedText, url: tab.url }
    });
  }

  async handleTranslateText(info, tab) {
    const selectedText = info.selectionText;
    if (!selectedText) return;

    // Check if URL is accessible
    if (this.isRestrictedUrl(tab.url)) {
      console.log('Cannot access restricted URL:', tab.url);
      return;
    }

    // Save selected text context
    await this.storageService.saveSelectedText(
      selectedText,
      tab.url,
      Date.now()
    );

    // Open side panel with pre-filled message
    await chrome.sidePanel.open({ windowId: tab.windowId });
    
    // Send message to side panel
    chrome.runtime.sendMessage({
      type: 'CONTEXT_MENU_ACTION',
      action: 'translate_text',
      data: { selectedText, url: tab.url }
    });
  }

  updateContextMenus(tab) {
    // Update context menu visibility based on page content
    // This could be enhanced to show/hide specific menu items
    // based on the current page type (e.g., code pages, articles, etc.)
  }

  isRestrictedUrl(url) {
    // Check if URL is restricted (chrome://, extension pages, etc.)
    const restrictedProtocols = [
      'chrome://',
      'chrome-extension://',
      'moz-extension://',
      'edge://',
      'about:',
      'data:',
      'javascript:',
      'file://'
    ];
    
    return restrictedProtocols.some(protocol => url.startsWith(protocol));
  }

  setupKeyboardShortcuts() {
    // Handle keyboard shortcuts (only if commands API is available)
    if (chrome.commands && chrome.commands.onCommand) {
      chrome.commands.onCommand.addListener((command) => {
        this.handleKeyboardCommand(command);
      });
    }
  }

  async handleKeyboardCommand(command) {
    try {
      switch (command) {
        case 'open-popup':
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          await chrome.sidePanel.open({ windowId: activeTab.windowId });
          break;
          
        case 'quick-ask':
          // Get selected text and open popup
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: () => window.getSelection().toString()
          });
          
          const selectedText = results[0]?.result || '';
          if (selectedText) {
            await this.handleAskAboutText({ selectionText: selectedText }, tab);
          } else {
            await chrome.sidePanel.open({ windowId: tab.windowId });
          }
          break;
      }
    } catch (error) {
      console.error('Keyboard command error:', error);
    }
  }

  handleInstallation(details) {
    if (details.reason === 'install') {
      // First time installation
      console.log('AI Grow Assistant installed');
      
      // Set default settings
      this.storageService.set('settings', {
        theme: 'light',
        autoSave: true,
        contextLength: 4000,
        selectedModel: 'gpt-4o-mini',
        shortcuts: {
          openPopup: 'Ctrl+Shift+A',
          quickAsk: 'Ctrl+Shift+Q'
        }
      });
    } else if (details.reason === 'update') {
      // Extension updated
      console.log('AI Grow Assistant updated');
    }
  }
}

// Initialize the background service
new BackgroundService();
