/**
 * Content script for AI Grow Assistant Chrome extension
 * Handles text selection, page interaction, and communication with background script
 */

class ContentScript {
  constructor() {
    this.selectedText = '';
    this.isExtensionActive = false;
    this.overlay = null;
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.setupMessageListener();
    this.createFloatingButton();
  }

  setupEventListeners() {
    // Handle text selection
    document.addEventListener('mouseup', this.handleTextSelection.bind(this));
    document.addEventListener('keyup', this.handleTextSelection.bind(this));
    
    // Handle clicks to hide overlay
    document.addEventListener('click', this.handleDocumentClick.bind(this));
    
    // Handle escape key to hide overlay
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  handleMessage(request, sender, sendResponse) {
    console.log('📨 Content script received message:', request)
    
    switch (request.type) {
      case 'GET_SELECTED_TEXT':
        console.log('📝 Getting selected text')
        sendResponse({
          text: this.selectedText,
          url: window.location.href,
          timestamp: Date.now()
        });
        break;
        
      case 'GET_PAGE_CONTEXT':
        console.log('🌐 Getting page context')
        const pageContext = this.getPageContext();
        console.log('📄 Page context extracted:', pageContext);
        sendResponse({
          pageContext: pageContext,
          url: window.location.href,
          timestamp: Date.now()
        });
        break;
        
      case 'HIGHLIGHT_TEXT':
        console.log('🎯 Highlighting text:', request.data.text)
        this.highlightText(request.data.text);
        sendResponse({ success: true });
        break;
        
      case 'CLEAR_HIGHLIGHTS':
        console.log('🧹 Clearing highlights')
        this.clearHighlights();
        sendResponse({ success: true });
        break;
        
      case 'EXECUTE_COMMAND':
        console.log('⚡ Executing command:', request.data)
        this.executeCommand(request.data.command, request.data.params)
          .then(result => {
            console.log('✅ Command executed successfully:', result)
            sendResponse({ success: true, result })
          })
          .catch(error => {
            console.error('❌ Command execution failed:', error)
            sendResponse({ success: false, error: error.message })
          });
        break;
        
      default:
        console.log('❓ Unknown message type:', request.type)
        sendResponse({ success: false, error: 'Unknown message type' });
    }
  }

  handleTextSelection(event) {
    const selection = window.getSelection();
    const text = selection.toString().trim();
    
    if (text && text !== this.selectedText) {
      this.selectedText = text;
      this.showFloatingButton(event);
    } else if (!text) {
      this.selectedText = '';
      this.hideFloatingButton();
    }
  }

  handleDocumentClick(event) {
    // Hide floating button if clicking outside of it
    if (this.overlay && !this.overlay.contains(event.target)) {
      this.hideFloatingButton();
    }
  }

  handleKeyDown(event) {
    if (event.key === 'Escape') {
      this.hideFloatingButton();
    }
  }

  createFloatingButton() {
    // Create floating button container
    this.overlay = document.createElement('div');
    this.overlay.id = 'ai-grow-floating-button';
    this.overlay.style.cssText = `
      position: fixed;
      z-index: 10000;
      display: none;
      background: white;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      padding: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      max-width: 300px;
    `;

    // Create button content
    this.overlay.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <div style="width: 24px; height: 24px; background: #007bff; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 12px; font-weight: bold;">
          AI
        </div>
        <div style="flex: 1;">
          <div style="font-weight: 500; color: #333; margin-bottom: 2px;">Ask AI about this text</div>
          <div style="font-size: 12px; color: #666; max-height: 40px; overflow: hidden; text-overflow: ellipsis;">
            ${this.selectedText.substring(0, 100)}${this.selectedText.length > 100 ? '...' : ''}
          </div>
        </div>
        <button id="ai-grow-ask-btn" style="
          background: #007bff;
          color: white;
          border: none;
          border-radius: 4px;
          padding: 6px 12px;
          font-size: 12px;
          cursor: pointer;
          font-weight: 500;
        ">Ask</button>
      </div>
    `;

    // Add click handler for ask button
    const askBtn = this.overlay.querySelector('#ai-grow-ask-btn');
    askBtn.addEventListener('click', this.handleAskClick.bind(this));

    document.body.appendChild(this.overlay);
  }

  showFloatingButton(event) {
    if (!this.overlay || !this.selectedText) return;

    // Update text preview
    const textPreview = this.overlay.querySelector('div > div:last-child');
    if (textPreview) {
      textPreview.textContent = this.selectedText.substring(0, 100) + 
        (this.selectedText.length > 100 ? '...' : '');
    }

    // Position the button near the selection
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      // Position the button below the selection
      this.overlay.style.left = `${rect.left + window.scrollX}px`;
      this.overlay.style.top = `${rect.bottom + window.scrollY + 8}px`;
      this.overlay.style.display = 'block';
    }
  }

  hideFloatingButton() {
    if (this.overlay) {
      this.overlay.style.display = 'none';
    }
  }

  async handleAskClick() {
    if (!this.selectedText) return;

    try {
      // Save selected text context
      await this.sendMessageToBackground({
        type: 'SAVE_SELECTED_TEXT',
        data: {
          text: this.selectedText,
          url: window.location.href,
          timestamp: Date.now()
        }
      });

      // Open popup
      chrome.runtime.sendMessage({
        type: 'OPEN_POPUP_WITH_CONTEXT',
        data: {
          selectedText: this.selectedText,
          url: window.location.href
        }
      });

      // Hide floating button
      this.hideFloatingButton();

    } catch (error) {
      console.error('Error handling ask click:', error);
    }
  }

  highlightText(text) {
    // Safe text highlighting that doesn't modify DOM structure
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      if (node.textContent.includes(text)) {
        textNodes.push(node);
      }
    }

    textNodes.forEach(textNode => {
      // Only highlight if the text node is not already inside a mark element
      if (textNode.parentNode.tagName !== 'MARK') {
        const parent = textNode.parentNode;
        const highlightedHTML = textNode.textContent.replace(
          new RegExp(text, 'gi'),
          `<mark class="ai-grow-highlight">$&</mark>`
        );
        
        if (highlightedHTML !== textNode.textContent) {
          // Use Range API for safer DOM manipulation
          const range = document.createRange();
          range.selectNode(textNode);
          const fragment = range.createContextualFragment(highlightedHTML);
          parent.replaceChild(fragment, textNode);
        }
      }
    });
  }

  clearHighlights() {
    const marks = document.querySelectorAll('mark.ai-grow-highlight');
    marks.forEach(mark => {
      const parent = mark.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(mark.textContent), mark);
        parent.normalize();
      }
    });
  }

  async sendMessageToBackground(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Background message error:', chrome.runtime.lastError);
          resolve({ error: chrome.runtime.lastError.message });
        } else {
          resolve(response);
        }
      });
    });
  }

  // Utility method to extract page content
  extractPageContent() {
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
      const allText = this.extractAllTextFromElement(clonedDoc.body);

      // Clean up the text
      return this.cleanExtractedText(allText);
    } catch (error) {
      console.error('Error extracting page content:', error);
      // Fallback to simple body text extraction
      return document.body ? this.cleanExtractedText(document.body.innerText) : '';
    }
  }

  // Helper method to extract all text from an element recursively
  extractAllTextFromElement(element) {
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

  // Helper method to clean extracted text
  cleanExtractedText(text) {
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

  // Utility method to detect if page contains code
  isCodePage() {
    const codeElements = document.querySelectorAll('code, pre, .highlight, .code-block');
    return codeElements.length > 0;
  }

  // Utility method to get page title
  getPageTitle() {
    return document.title || window.location.hostname;
  }

  // Get comprehensive page context
  getPageContext() {
    try {
      return {
        title: this.getPageTitle(),
        url: window.location.href,
        domain: window.location.hostname,
        content: this.extractPageContent(),
        isCodePage: this.isCodePage(),
        selectedText: this.selectedText,
        metaDescription: this.getMetaDescription(),
        headings: this.getHeadings(),
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Error getting page context:', error);
      return {
        title: this.getPageTitle(),
        url: window.location.href,
        domain: window.location.hostname,
        content: '',
        isCodePage: false,
        selectedText: this.selectedText,
        metaDescription: '',
        headings: [],
        timestamp: Date.now(),
        error: error.message
      };
    }
  }

  // Get meta description
  getMetaDescription() {
    const metaDesc = document.querySelector('meta[name="description"]');
    return metaDesc ? metaDesc.getAttribute('content') : '';
  }

  // Get page headings for structure
  getHeadings() {
    const headings = [];
    const headingElements = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    
    headingElements.forEach(heading => {
      headings.push({
        level: parseInt(heading.tagName.charAt(1)),
        text: heading.textContent.trim(),
        id: heading.id || null
      });
    });
    
    return headings.slice(0, 10); // Limit to first 10 headings
  }

  // Execute interaction commands
  async executeCommand(command, params = {}) {
    try {
      console.log('Content script executing command:', command, params);
      switch (command) {
        case 'click':
          return await this.clickElement(params.selector, params.text);
          
        case 'type':
          return await this.typeText(params.selector, params.text);
          
        case 'scroll':
          return await this.scrollTo(params.selector, params.direction);
          
        case 'highlight':
          return await this.highlightElement(params.selector, params.text);
          
        case 'getElementInfo':
          return await this.getElementInfo(params.selector);
          
        case 'fillForm':
          return await this.fillForm(params.fields);
          
        case 'submitForm':
          return await this.submitForm(params.selector);
          
        case 'navigate':
          return await this.navigateTo(params.url);
          
        case 'getPageInfo':
          return await this.getPageInfo();
          
        case 'debug':
          return await this.debugFindElements(params.selector);
          
        default:
          throw new Error(`Unknown command: ${command}`);
      }
    } catch (error) {
      console.error('Command execution error:', error);
      throw error;
    }
  }

  // Click element by selector or text
  async clickElement(selector, text) {
    let element = null;
    
    console.log('ClickElement called with:', { selector, text });
    
    if (selector) {
      // Handle :contains() pseudo-selector
      if (selector.includes(':contains(')) {
        console.log('Handling :contains() selector:', selector);
        const match = selector.match(/^([^:]+):contains\(['"]([^'"]+)['"]\)$/);
        if (match) {
          const [, tagSelector, searchText] = match;
          console.log('Parsed selector:', { tagSelector, searchText });
          const elements = document.querySelectorAll(tagSelector);
          console.log('Found elements:', elements.length);
          element = Array.from(elements).find(el => 
            el.textContent.trim().toLowerCase().includes(searchText.toLowerCase())
          );
          console.log('Found element by text:', element);
        }
      } else {
        console.log('Using regular selector:', selector);
        element = document.querySelector(selector);
        console.log('Found element by selector:', element);
      }
    } else if (text) {
      console.log('Finding element by text:', text);
      // Find element by text content
      const elements = Array.from(document.querySelectorAll('*'));
      element = elements.find(el => 
        el.textContent.trim().toLowerCase().includes(text.toLowerCase()) &&
        !el.querySelector('*') // Only direct text nodes
      );
      console.log('Found element by text:', element);
    }
    
    if (!element) {
      console.error('Element not found:', { selector, text });
      throw new Error(`Element not found: ${selector || text}`);
    }
    
    console.log('Clicking element:', element);
    element.click();
    return { success: true, message: `Clicked element: ${element.tagName} (${element.textContent.trim().substring(0, 50)})` };
  }

  // Type text into element
  async typeText(selector, text) {
    console.log('TypeText called with:', { selector, text });
    const element = document.querySelector(selector);
    console.log('Found element for typing:', element);
    
    if (!element) {
      throw new Error(`Element not found: ${selector}`);
    }
    
    if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.contentEditable === 'true') {
      console.log('Element is input field, typing text...');
      element.focus();
      element.value = text;
      
      // Trigger all necessary events
      element.dispatchEvent(new Event('focus', { bubbles: true }));
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.dispatchEvent(new Event('blur', { bubbles: true }));
      
      console.log('Text typed successfully');
      return { success: true, message: `Typed text into ${element.tagName}: ${text}` };
    } else {
      throw new Error(`Element is not input field: ${element.tagName}`);
    }
  }

  // Scroll to element or direction
  async scrollTo(selector, direction) {
    if (selector) {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error('Element not found');
      }
      element.scrollIntoView({ behavior: 'smooth' });
      return { success: true, message: `Scrolled to element` };
    } else if (direction) {
      const scrollAmount = direction === 'up' ? -500 : 500;
      window.scrollBy(0, scrollAmount);
      return { success: true, message: `Scrolled ${direction}` };
    }
  }

  // Highlight element
  async highlightElement(selector, text) {
    if (selector) {
      const element = document.querySelector(selector);
      if (element) {
        element.style.backgroundColor = '#fff3cd';
        element.style.border = '2px solid #ffc107';
        setTimeout(() => {
          element.style.backgroundColor = '';
          element.style.border = '';
        }, 3000);
        return { success: true, message: `Highlighted element` };
      }
    } else if (text) {
      this.highlightText(text);
      return { success: true, message: `Highlighted text: ${text}` };
    }
    throw new Error('Element or text not found');
  }

  // Get element information
  async getElementInfo(selector) {
    const element = document.querySelector(selector);
    if (!element) {
      throw new Error('Element not found');
    }
    
    return {
      tagName: element.tagName,
      text: element.textContent.trim().substring(0, 100),
      id: element.id,
      className: element.className,
      attributes: Array.from(element.attributes).map(attr => ({
        name: attr.name,
        value: attr.value
      }))
    };
  }

  // Fill form fields
  async fillForm(fields) {
    const results = [];
    
    for (const [selector, value] of Object.entries(fields)) {
      try {
        const element = document.querySelector(selector);
        if (element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA')) {
          element.focus();
          element.value = value;
          element.dispatchEvent(new Event('input', { bubbles: true }));
          element.dispatchEvent(new Event('change', { bubbles: true }));
          results.push({ field: selector, success: true });
        } else {
          results.push({ field: selector, success: false, error: 'Not an input field' });
        }
      } catch (error) {
        results.push({ field: selector, success: false, error: error.message });
      }
    }
    
    return { success: true, results };
  }

  // Submit form
  async submitForm(selector) {
    console.log('SubmitForm called with:', { selector });
    const form = document.querySelector(selector || 'form');
    console.log('Found form:', form);
    
    if (!form) {
      throw new Error(`Form not found: ${selector || 'form'}`);
    }
    
    // Try to find submit button first
    const submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
    if (submitButton) {
      console.log('Found submit button, clicking it...');
      submitButton.click();
    } else {
      console.log('No submit button found, calling form.submit()...');
      form.submit();
    }
    
    return { success: true, message: 'Form submitted' };
  }

  // Navigate to URL
  async navigateTo(url) {
    window.location.href = url;
    return { success: true, message: `Navigating to ${url}` };
  }

  // Get page information
  async getPageInfo() {
    return {
      title: document.title,
      url: window.location.href,
      forms: Array.from(document.querySelectorAll('form')).map(form => ({
        id: form.id,
        action: form.action,
        method: form.method,
        fields: Array.from(form.querySelectorAll('input, textarea, select')).map(field => ({
          type: field.type,
          name: field.name,
          id: field.id,
          placeholder: field.placeholder,
          value: field.value
        }))
      })),
      links: Array.from(document.querySelectorAll('a')).slice(0, 10).map(link => ({
        text: link.textContent.trim(),
        href: link.href
      })),
      buttons: Array.from(document.querySelectorAll('button')).slice(0, 10).map(button => ({
        text: button.textContent.trim(),
        id: button.id,
        className: button.className,
        type: button.type
      })),
      inputs: Array.from(document.querySelectorAll('input')).map(input => ({
        type: input.type,
        name: input.name,
        id: input.id,
        placeholder: input.placeholder,
        value: input.value
      }))
    };
  }

  // Debug function to find elements
  async debugFindElements(selector) {
    console.log('Debug: Looking for elements with selector:', selector);
    const elements = document.querySelectorAll(selector);
    console.log('Debug: Found elements:', elements.length);
    
    Array.from(elements).forEach((el, index) => {
      console.log(`Debug: Element ${index}:`, {
        tagName: el.tagName,
        id: el.id,
        className: el.className,
        name: el.name,
        type: el.type,
        value: el.value,
        textContent: el.textContent.trim().substring(0, 50)
      });
    });
    
    return Array.from(elements).map(el => ({
      tagName: el.tagName,
      id: el.id,
      className: el.className,
      name: el.name,
      type: el.type,
      value: el.value,
      textContent: el.textContent.trim().substring(0, 50)
    }));
  }
}

// Initialize content script
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new ContentScript();
  });
} else {
  new ContentScript();
}

