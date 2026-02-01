# AI Grow Assistant Chrome Extension

A powerful Chrome extension that integrates with your NotebookLM backend to provide AI assistance while browsing any website.

## Features

### 🤖 AI Chat Interface
- Clean, modern chat interface in the extension popup
- Real-time conversation with AI models
- Message history persistence
- Typing indicators and smooth animations

### 🎯 Context-Aware Assistance
- Right-click on selected text to ask AI questions
- Page summarization with one click
- Code explanation for programming websites
- Text translation capabilities

### ⚡ Quick Access
- Keyboard shortcuts for instant access
- Floating button appears when text is selected
- Context menu integration
- One-click popup opening

### 🔧 Customizable Settings
- Multiple AI model support (GPT-4o, GPT-4o Mini, DeepSeek, Ollama)
- Theme customization (Light, Dark, Auto)
- Keyboard shortcut configuration
- Privacy and data management options

### 🔐 Secure Authentication
- Integration with NotebookLM backend authentication
- Secure token storage
- User session management

## Installation

### Development Installation

1. **Clone or download this extension**
   ```bash
   git clone <repository-url>
   cd aigrow-chrome
   ```

2. **Open Chrome Extensions page**
   - Go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)

3. **Load the extension**
   - Click "Load unpacked"
   - Select the `aigrow-chrome` folder

4. **Configure the backend**
   - Click the extension icon
   - Go to Settings (gear icon)
   - Set your NotebookLM backend URL (default: `https://dev-api.aigrow.id/api/v1`)

### Production Installation

1. **Download from Chrome Web Store** (when available)
2. **Click "Add to Chrome"**
3. **Configure your backend URL in settings**

## Configuration

### Backend Setup

The extension requires a running NotebookLM backend instance. Make sure your backend is running and accessible at the configured URL.

**Default Configuration:**
- API Endpoint: `https://dev-api.aigrow.id/api/v1`
- Authentication: Email/Password via NotebookLM backend
- Models: GPT-4o, GPT-4o Mini, DeepSeek, Ollama

### Settings

Access settings by clicking the gear icon in the extension popup:

- **API Configuration**: Set your backend URL and API key
- **General Settings**: Choose theme, AI model, and context length
- **Chat Settings**: Configure auto-save and typing indicators
- **Context Menu**: Enable/disable right-click options
- **Keyboard Shortcuts**: Customize hotkeys
- **Privacy**: Control data collection and storage

## Usage

### Basic Chat

1. **Click the extension icon** to open the chat interface
2. **Type your question** in the input field
3. **Press Enter or click Send** to get AI response
4. **Continue the conversation** as needed

### Context Menu Actions

1. **Select any text** on a webpage
2. **Right-click** to see context menu options:
   - "Ask AI about this text" - Get explanations or answers
   - "Explain this code" - Get code explanations
   - "Translate this text" - Translate selected text

### Page Summarization

1. **Right-click on any page** (without selecting text)
2. **Choose "Summarize this page"**
3. **View the summary** in the chat interface

### Keyboard Shortcuts

- **Ctrl+Shift+A**: Open extension popup
- **Ctrl+Shift+Q**: Quick ask with selected text
- **Escape**: Close floating button

## API Integration

The extension integrates with the following NotebookLM backend endpoints:

- `POST /auth/login` - User authentication
- `GET /users/me` - Get user information
- `POST /ai/query` - Send chat messages
- `GET /chatbots` - List available chatbots
- `POST /chatbots/{id}/chat-http` - Chat with specific bot

## Development

### Project Structure

```
aigrow-chrome/
├── manifest.json              # Extension manifest
├── popup/                     # Popup interface
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── content/                   # Content scripts
│   ├── content.js
│   └── content.css
├── background/                # Service worker
│   └── service-worker.js
├── options/                   # Settings page
│   ├── options.html
│   ├── options.css
│   └── options.js
├── utils/                     # Utility functions
│   ├── api.js
│   ├── storage.js
│   └── constants.js
└── assets/                    # Icons and images
    └── icons/
```

### Building

The extension uses vanilla JavaScript and doesn't require a build process. Simply load the folder as an unpacked extension in Chrome.

### Testing

1. **Load the extension** in developer mode
2. **Test on various websites** to ensure compatibility
3. **Check console logs** for any errors
4. **Verify API integration** with your backend

## Troubleshooting

### Common Issues

**Extension not loading:**
- Check that all files are present
- Verify manifest.json syntax
- Check Chrome console for errors

**Authentication failing:**
- Verify backend URL is correct
- Check that backend is running
- Ensure credentials are valid

**API requests failing:**
- Check CORS settings on backend
- Verify API endpoint URL
- Check network connectivity

**Context menu not appearing:**
- Ensure extension has proper permissions
- Check if context menu is enabled in settings
- Refresh the page and try again

### Debug Mode

Enable debug logging by opening Chrome DevTools and checking the console for detailed error messages.

## Privacy & Security

- **Local Storage**: All chat history and settings stored locally
- **API Communication**: Encrypted HTTPS communication with backend
- **No Data Collection**: Extension doesn't collect personal data
- **User Control**: Full control over data export/import/clear

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the Chrome extension documentation

## Changelog

### Version 1.0.0
- Initial release
- Basic chat interface
- Context menu integration
- Settings page
- Multiple AI model support
- Keyboard shortcuts
- Data export/import
# aigrow-chrome
# aigrow-chrome
