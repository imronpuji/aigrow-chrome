/**
 * Options page script for AI Grow Assistant Chrome extension
 */

class OptionsApp {
  constructor() {
    this.storageService = window.StorageService;
    this.constants = window.CONSTANTS;
    this.apiService = window.APIService;
    this.isRecordingShortcut = false;
    this.currentShortcutField = null;
    
    this.init();
  }

  async init() {
    try {
      // Load current settings
      await this.loadSettings();
      
      // Initialize UI
      this.initializeUI();
      
      // Check backend status
      await this.checkBackendStatus();
      
    } catch (error) {
      console.error('Options initialization error:', error);
      this.showNotification('Failed to load settings', 'error');
    }
  }

  initializeUI() {
    // Save button
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', this.saveSettings.bind(this));
    }

    // Reset button
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', this.resetSettings.bind(this));
    }

    // Data action buttons
    this.setupDataActionButtons();
  }

  setupDataActionButtons() {
    // Clear all data
    window.clearAllData = async () => {
      if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        try {
          await this.storageService.clear();
          this.showNotification('All data cleared successfully', 'success');
          await this.loadSettings(); // Reload with defaults
        } catch (error) {
          this.showNotification('Failed to clear data', 'error');
        }
      }
    };

    // Export data
    window.exportData = async () => {
      try {
        const data = await this.getAllStoredData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai-grow-assistant-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showNotification('Data exported successfully', 'success');
      } catch (error) {
        this.showNotification('Failed to export data', 'error');
      }
    };

    // Import data
    window.importData = () => {
      const fileInput = document.getElementById('import-file');
      fileInput.onchange = async (event) => {
        const file = event.target.files[0];
        if (file) {
          try {
            const text = await file.text();
            const data = JSON.parse(text);
            await this.importStoredData(data);
            this.showNotification('Data imported successfully', 'success');
            await this.loadSettings(); // Reload with imported settings
          } catch (error) {
            this.showNotification('Failed to import data. Please check the file format.', 'error');
          }
        }
      };
      fileInput.click();
    };
  }

  async loadSettings() {
    try {
      // Load settings
      const settings = await this.storageService.getSettings();
      this.populateForm(settings);

      // Load user preferences
      const preferences = await this.storageService.getUserPreferences();
      this.populatePreferences(preferences);

    } catch (error) {
      console.error('Load settings error:', error);
      throw error;
    }
  }

  populateForm(settings) {
    // API settings
    this.setValue('api-endpoint', settings.apiEndpoint || 'https://dev-api.aigrow.id/api/v1');
    this.setValue('api-key', settings.apiKey || '');

    // General settings
    this.setValue('theme', settings.theme || 'light');
    this.setValue('selected-model', settings.selectedModel || 'gpt-4o-mini');
    this.setValue('context-length', settings.contextLength || 4000);

    // Keyboard shortcuts
    this.setValue('shortcut-open-popup', settings.shortcuts?.openPopup || 'Ctrl+Shift+A');
    this.setValue('shortcut-quick-ask', settings.shortcuts?.quickAsk || 'Ctrl+Shift+Q');
  }

  populatePreferences(preferences) {
    // Chat settings
    this.setChecked('auto-save', preferences.autoSave !== false);
    this.setChecked('show-typing-indicator', preferences.showTypingIndicator !== false);
    this.setChecked('remember-last-chat', preferences.rememberLastChat !== false);

    // Context menu settings
    this.setChecked('enable-context-menu', preferences.enableContextMenu !== false);
    this.setChecked('enable-keyboard-shortcuts', preferences.enableKeyboardShortcuts !== false);

    // Privacy settings
    this.setChecked('send-usage-analytics', preferences.sendUsageAnalytics || false);
    this.setChecked('save-page-context', preferences.savePageContext !== false);
  }

  setValue(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.value = value;
    }
  }

  setChecked(id, checked) {
    const element = document.getElementById(id);
    if (element) {
      element.checked = checked;
    }
  }

  getValue(id) {
    const element = document.getElementById(id);
    return element ? element.value : '';
  }

  getChecked(id) {
    const element = document.getElementById(id);
    return element ? element.checked : false;
  }

  async saveSettings() {
    try {
      const saveBtn = document.getElementById('save-btn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      // Collect settings
      const settings = {
        apiEndpoint: this.getValue('api-endpoint'),
        apiKey: this.getValue('api-key'),
        theme: this.getValue('theme'),
        selectedModel: this.getValue('selected-model'),
        contextLength: parseInt(this.getValue('context-length')),
        shortcuts: {
          openPopup: this.getValue('shortcut-open-popup'),
          quickAsk: this.getValue('shortcut-quick-ask')
        }
      };

      // Collect preferences
      const preferences = {
        autoSave: this.getChecked('auto-save'),
        showTypingIndicator: this.getChecked('show-typing-indicator'),
        rememberLastChat: this.getChecked('remember-last-chat'),
        enableContextMenu: this.getChecked('enable-context-menu'),
        enableKeyboardShortcuts: this.getChecked('enable-keyboard-shortcuts'),
        sendUsageAnalytics: this.getChecked('send-usage-analytics'),
        savePageContext: this.getChecked('save-page-context')
      };

      // Save to storage
      await this.storageService.saveSettings(settings);
      await this.storageService.saveUserPreferences(preferences);

      // Update API service endpoint if changed
      if (this.apiService && settings.apiEndpoint) {
        this.apiService.baseURL = settings.apiEndpoint;
      }

      this.showNotification('Settings saved successfully!', 'success');

    } catch (error) {
      console.error('Save settings error:', error);
      this.showNotification('Failed to save settings', 'error');
    } finally {
      const saveBtn = document.getElementById('save-btn');
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Settings';
    }
  }

  async resetSettings() {
    if (confirm('Are you sure you want to reset all settings to defaults? This will not affect your chat history.')) {
      try {
        // Reset to default settings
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

        const defaultPreferences = {
          autoSave: true,
          showTypingIndicator: true,
          enableContextMenu: true,
          enableKeyboardShortcuts: true,
          rememberLastChat: true,
          sendUsageAnalytics: false,
          savePageContext: true
        };

        await this.storageService.saveSettings(defaultSettings);
        await this.storageService.saveUserPreferences(defaultPreferences);

        // Reload form
        await this.loadSettings();
        this.showNotification('Settings reset to defaults', 'success');

      } catch (error) {
        console.error('Reset settings error:', error);
        this.showNotification('Failed to reset settings', 'error');
      }
    }
  }

  async checkBackendStatus() {
    const statusElement = document.getElementById('backend-status');
    if (!statusElement) return;

    try {
      statusElement.textContent = 'Checking...';
      statusElement.className = 'status-checking';

      // Try to ping the backend
      const response = await fetch(`${this.getValue('api-endpoint') || 'https://dev-api.aigrow.id/api/v1'}/users/me`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        statusElement.textContent = 'Online';
        statusElement.className = 'status-online';
      } else if (response.status === 401) {
        statusElement.textContent = 'Online (Authentication Required)';
        statusElement.className = 'status-online';
      } else {
        statusElement.textContent = `Offline (${response.status})`;
        statusElement.className = 'status-offline';
      }

    } catch (error) {
      statusElement.textContent = 'Offline';
      statusElement.className = 'status-offline';
    }
  }

  async getAllStoredData() {
    return new Promise((resolve) => {
      chrome.storage.local.get(null, (result) => {
        resolve(result);
      });
    });
  }

  async importStoredData(data) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set(data, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve();
        }
      });
    });
  }

  showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.notification');
    if (existing) {
      existing.remove();
    }

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Show notification
    setTimeout(() => {
      notification.classList.add('show');
    }, 100);

    // Hide notification after 3 seconds
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }
}

// Global function for recording keyboard shortcuts
window.recordShortcut = function(fieldId) {
  const app = window.optionsApp;
  if (app.isRecordingShortcut) return;

  app.isRecordingShortcut = true;
  app.currentShortcutField = fieldId;
  
  const field = document.getElementById(fieldId);
  const button = field.nextElementSibling;
  
  field.value = 'Press keys...';
  field.style.background = '#fff3cd';
  button.textContent = 'Recording...';
  button.disabled = true;

  const keyHandler = (event) => {
    event.preventDefault();
    event.stopPropagation();

    const keys = [];
    if (event.ctrlKey) keys.push('Ctrl');
    if (event.altKey) keys.push('Alt');
    if (event.shiftKey) keys.push('Shift');
    if (event.metaKey) keys.push('Cmd');
    
    if (event.key && event.key !== 'Control' && event.key !== 'Alt' && 
        event.key !== 'Shift' && event.key !== 'Meta') {
      keys.push(event.key);
    }

    if (keys.length > 0) {
      const shortcut = keys.join('+');
      field.value = shortcut;
      field.style.background = '';
      button.textContent = 'Record';
      button.disabled = false;
      
      app.isRecordingShortcut = false;
      app.currentShortcutField = null;
      
      document.removeEventListener('keydown', keyHandler);
    }
  };

  document.addEventListener('keydown', keyHandler);

  // Cancel recording after 10 seconds
  setTimeout(() => {
    if (app.isRecordingShortcut) {
      field.value = '';
      field.style.background = '';
      button.textContent = 'Record';
      button.disabled = false;
      
      app.isRecordingShortcut = false;
      app.currentShortcutField = null;
      
      document.removeEventListener('keydown', keyHandler);
    }
  }, 10000);
};

// Initialize the options app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.optionsApp = new OptionsApp();
});
