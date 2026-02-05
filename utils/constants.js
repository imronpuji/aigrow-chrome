/**
 * Constants and configuration for the Chrome extension
 */

const CONSTANTS = {
  // API Configuration
  API: {
    BASE_URL: 'https://dev-api.aigrow.id/api/v1',
    ENDPOINTS: {
      AUTH: {
        LOGIN: '/auth/login',
        LOGOUT: '/auth/logout',
        GOOGLE: '/auth/google'
      },
      AI: {
        QUERY: '/ai/query',
        STREAM: '/ai/stream'
      },
      CHATBOTS: {
        LIST: '/chatbots',
        CHAT: '/chatbots/{id}/chat-http'
      },
      DOCUMENTS: {
        LIST: '/documents',
        SEARCH: '/search'
      },
      USERS: {
        ME: '/users/me'
      }
    }
  },

  // Storage Keys
  STORAGE_KEYS: {
    AUTH_TOKEN: 'authToken',
    USER_DATA: 'userData',
    CHAT_HISTORY: 'chatHistory',
    SETTINGS: 'settings',
    USER_PREFERENCES: 'userPreferences',
    SELECTED_TEXT_CONTEXTS: 'selectedTextContexts'
  },

  // UI Configuration
  UI: {
    POPUP: {
      WIDTH: 400,
      HEIGHT: 600,
      MIN_WIDTH: 300,
      MIN_HEIGHT: 400
    },
    THEMES: {
      LIGHT: 'light',
      DARK: 'dark',
      AUTO: 'auto'
    }
  },

  // Keyboard Shortcuts
  SHORTCUTS: {
    OPEN_POPUP: 'Ctrl+Shift+A',
    QUICK_ASK: 'Ctrl+Shift+Q',
    TOGGLE_THEME: 'Ctrl+Shift+T'
  },

  // Context Menu IDs
  CONTEXT_MENU: {
    ASK_AI: 'ask-ai-about-text',
    SUMMARIZE_PAGE: 'summarize-page',
    EXPLAIN_CODE: 'explain-code',
    TRANSLATE_TEXT: 'translate-text'
  },

  // Message Types for communication between scripts
  MESSAGE_TYPES: {
    AUTHENTICATE: 'AUTHENTICATE',
    SEND_MESSAGE: 'SEND_MESSAGE',
    GET_CHAT_HISTORY: 'GET_CHAT_HISTORY',
    SAVE_CHAT: 'SAVE_CHAT',
    GET_SETTINGS: 'GET_SETTINGS',
    UPDATE_SETTINGS: 'UPDATE_SETTINGS',
    GET_SELECTED_TEXT: 'GET_SELECTED_TEXT',
    SHOW_NOTIFICATION: 'SHOW_NOTIFICATION',
    OPEN_OPTIONS: 'OPEN_OPTIONS'
  },

  // Error Messages
  ERRORS: {
    AUTH_REQUIRED: 'Please log in to use the AI assistant',
    NETWORK_ERROR: 'Network error. Please check your connection.',
    API_ERROR: 'API error. Please try again later.',
    INVALID_TOKEN: 'Invalid or expired token. Please log in again.',
    RATE_LIMIT: 'Rate limit exceeded. Please wait before trying again.',
    UNKNOWN_ERROR: 'An unknown error occurred. Please try again.'
  },

  // Success Messages
  SUCCESS: {
    LOGIN_SUCCESS: 'Successfully logged in!',
    LOGOUT_SUCCESS: 'Successfully logged out!',
    MESSAGE_SENT: 'Message sent successfully!',
    SETTINGS_SAVED: 'Settings saved successfully!',
    CHAT_SAVED: 'Chat saved successfully!'
  },

  // AI Models
  MODELS: {
    GPT_4O: 'gpt-4o',
    GPT_4O_MINI: 'gpt-4o-mini',
    DEEPSEEK: 'deepseek-chat',
    OLLAMA: 'gemma3'
  },

  // Chat Configuration
  CHAT: {
    MAX_MESSAGE_LENGTH: 4000,
    MAX_HISTORY_LENGTH: 50,
    TYPING_INDICATOR_DELAY: 1000,
    AUTO_SAVE_INTERVAL: 30000 // 30 seconds
  },

  // Context Menu Text
  CONTEXT_MENU_TEXT: {
    ASK_AI: 'Ask AI about this text',
    SUMMARIZE_PAGE: 'Summarize this page',
    EXPLAIN_CODE: 'Explain this code',
    TRANSLATE_TEXT: 'Translate this text'
  },

  // Notification Types
  NOTIFICATION_TYPES: {
    SUCCESS: 'success',
    ERROR: 'error',
    INFO: 'info',
    WARNING: 'warning'
  },

  // Extension Info
  EXTENSION: {
    NAME: 'AI Grow Assistant',
    VERSION: '1.0.0',
    DESCRIPTION: 'Your personal AI assistant powered by NotebookLM backend'
  }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONSTANTS;
} else {
  window.CONSTANTS = CONSTANTS;
}















