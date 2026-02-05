# AI Grow Assistant Chrome Extension - Installation Guide

## Quick Start

### 1. Prerequisites

- **Chrome Browser** (version 88 or later)
- **NotebookLM Backend** running and accessible
- **Valid NotebookLM account** credentials

### 2. Install the Extension

#### Method A: Load Unpacked Extension (Development)

1. **Download the extension files**
   - Clone or download the `aigrow-chrome` folder
   - Ensure all files are present in the folder

2. **Open Chrome Extensions page**
   - Go to `chrome://extensions/`
   - Or: Chrome Menu → More Tools → Extensions

3. **Enable Developer Mode**
   - Toggle "Developer mode" in the top-right corner
   - This enables the "Load unpacked" option

4. **Load the extension**
   - Click "Load unpacked"
   - Select the `aigrow-chrome` folder
   - The extension should appear in your extensions list

5. **Pin the extension** (optional)
   - Click the puzzle piece icon in Chrome toolbar
   - Find "AI Grow Assistant" and click the pin icon

#### Method B: Chrome Web Store (When Available)

1. **Visit the Chrome Web Store**
2. **Search for "AI Grow Assistant"**
3. **Click "Add to Chrome"**
4. **Confirm installation**

### 3. Configure the Extension

1. **Click the extension icon** in the Chrome toolbar
2. **Click the settings gear icon** in the popup
3. **Set your backend URL**:
   - Default: `https://dev-api.aigrow.id/api/v1`
   - Change if your backend runs on a different URL
4. **Save settings**

### 4. Authenticate

1. **Click the extension icon** to open the popup
2. **Enter your NotebookLM credentials**:
   - Email address
   - Password
3. **Click "Sign In"**
4. **You should see the chat interface** once authenticated

## Testing the Installation

### 1. Basic Functionality Test

1. **Open the test page**: `aigrow-chrome/test.html`
2. **Select some text** on the page
3. **Look for the floating AI button** or right-click for context menu
4. **Click the extension icon** to open the chat interface
5. **Type a message** and send it

### 2. Context Menu Test

1. **Select any text** on any webpage
2. **Right-click** to see the context menu
3. **Look for AI options**:
   - "Ask AI about this text"
   - "Explain this code" (for code content)
   - "Translate this text"

### 3. Keyboard Shortcuts Test

- **Ctrl+Shift+A**: Open extension popup
- **Ctrl+Shift+Q**: Quick ask with selected text
- **Escape**: Close floating button

## Troubleshooting

### Extension Not Loading

**Problem**: Extension doesn't appear in Chrome extensions list

**Solutions**:
- Check that all files are present in the folder
- Verify `manifest.json` syntax is correct
- Try refreshing the extensions page
- Check Chrome console for errors

### Authentication Failing

**Problem**: Can't log in to the extension

**Solutions**:
- Verify backend URL is correct in settings
- Check that your NotebookLM backend is running
- Ensure your credentials are valid
- Check network connectivity

### Context Menu Not Appearing

**Problem**: Right-click doesn't show AI options

**Solutions**:
- Check that context menu is enabled in settings
- Refresh the webpage and try again
- Ensure extension has proper permissions
- Check if the page blocks context menus

### API Requests Failing

**Problem**: Chat messages don't work

**Solutions**:
- Check backend URL in settings
- Verify backend is running and accessible
- Check CORS settings on backend
- Look at Chrome DevTools Network tab for errors

### Floating Button Not Appearing

**Problem**: No floating button when selecting text

**Solutions**:
- Check if text selection is working
- Try refreshing the page
- Check Chrome console for JavaScript errors
- Verify content script is loaded

## Configuration Options

### Settings Available

- **API Endpoint**: Backend URL
- **Theme**: Light, Dark, or Auto
- **AI Model**: Choose from available models
- **Context Length**: Maximum characters for context
- **Auto-save**: Automatically save chat history
- **Keyboard Shortcuts**: Customize hotkeys
- **Privacy Settings**: Control data collection

### Backend Requirements

The extension requires a NotebookLM backend with these endpoints:
- `POST /auth/login` - User authentication
- `GET /users/me` - User information
- `POST /ai/query` - Chat functionality
- `GET /chatbots` - Available chatbots
- `POST /chatbots/{id}/chat-http` - Chat with specific bot

## Security Notes

- **Local Storage**: All data stored locally in Chrome
- **HTTPS Recommended**: Use HTTPS for backend communication
- **Token Security**: Authentication tokens stored securely
- **No Data Collection**: Extension doesn't collect personal data

## Support

If you encounter issues:

1. **Check the troubleshooting section** above
2. **Review Chrome console** for error messages
3. **Verify backend connectivity** and configuration
4. **Create an issue** in the repository if problems persist

## Uninstallation

To remove the extension:

1. **Go to** `chrome://extensions/`
2. **Find "AI Grow Assistant"**
3. **Click "Remove"**
4. **Confirm removal**

This will remove the extension and all associated data.
