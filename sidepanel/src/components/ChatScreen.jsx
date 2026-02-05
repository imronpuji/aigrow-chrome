import { useState, useEffect, useRef } from 'react'
import { 
  Button, 
  Textarea, 
  Card, 
  Avatar, 
  Badge, 
  Dropdown,
  Spinner,
  Alert
} from 'flowbite-react'
import { 
  HiPaperAirplane, 
  HiCog, 
  HiLogout, 
  HiTrash, 
  HiDownload,
  HiExclamation,
  HiRefresh,
  HiLink,
  HiOutlineLink
} from 'react-icons/hi'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function ChatScreen({ apiService, storageService, onLogout }) {
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [currentChatId, setCurrentChatId] = useState(null)
  const [pageContext, setPageContext] = useState(null)
  const [includePageContext, setIncludePageContext] = useState(true)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadChatHistory()
    getPageContext()
    loadTogglePreference()
    
    // Listen for tab changes to update page context
    const handleTabUpdate = () => {
      getPageContext()
    }
    
    // Listen for tab activation
    chrome.tabs.onActivated.addListener(handleTabUpdate)
    chrome.tabs.onUpdated.addListener(handleTabUpdate)
    
    // Listen for context menu actions
    const handleContextMenuAction = (request, sender, sendResponse) => {
      if (request.type === 'CONTEXT_MENU_ACTION') {
        console.log('Context menu action received:', request)
        
        if (request.action === 'ask_about_text') {
          setInputMessage(`Can you explain this text: "${request.data.selectedText}"`)
          setIncludePageContext(true)
        } else if (request.action === 'summarize_page') {
          setInputMessage('Please summarize this page for me')
          setIncludePageContext(true)
        } else if (request.action === 'explain_code') {
          setInputMessage(`Can you explain this code: "${request.data.selectedText}"`)
          setIncludePageContext(true)
        } else if (request.action === 'translate_text') {
          setInputMessage(`Please translate this text to English: "${request.data.selectedText}"`)
          setIncludePageContext(true)
        }
      }
    }
    
    chrome.runtime.onMessage.addListener(handleContextMenuAction)
    
    return () => {
      chrome.tabs.onActivated.removeListener(handleTabUpdate)
      chrome.tabs.onUpdated.removeListener(handleTabUpdate)
      chrome.runtime.onMessage.removeListener(handleContextMenuAction)
    }

  }, [])

  const loadTogglePreference = async () => {
    try {
      const saved = await storageService.get('includePageContext')
      if (saved !== null) {
        setIncludePageContext(saved)
      }
    } catch (error) {
      console.log('Could not load toggle preference:', error)
    }
  }

  const saveTogglePreference = async (value) => {
    try {
      await storageService.set('includePageContext', value)
    } catch (error) {
      console.log('Could not save toggle preference:', error)
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const getPageContext = async () => {
    try {
      console.log('Getting page context...')
      // Get page context from content script
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
      console.log('Active tab:', tabs[0])
      
      if (tabs[0]) {
        try {
          const response = await chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_PAGE_CONTEXT' })
          console.log('Page context response:', response)
          
          if (response && response.pageContext) {
            setPageContext(response.pageContext)
            console.log('Page context set:', response.pageContext)
          } else {
            console.log('No page context received')
            setPageContext(null)
          }
        } catch (sendMessageError) {
          console.log('Error sending message to content script:', sendMessageError)
          // Content script might not be loaded yet, try again after a delay
          setTimeout(() => {
            getPageContext()
          }, 1000)
        }
      }
    } catch (error) {
      console.log('Could not get page context:', error)
      setPageContext(null)
    }
  }



  const loadChatHistory = async () => {
    try {
      // Skip chat history loading for now - no need to save/get history
      setMessages([])
    } catch (error) {
      console.error('Load chat history error:', error)
      setMessages([])
    }
  }

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      content: inputMessage.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      withPageContext: includePageContext && !!pageContext
    }

    setMessages(prev => [...prev, userMessage])
    setInputMessage('')
    setIsLoading(true)
    setError('')

    try {
      // Build context with page information (only if enabled)
      let context = ''
      if (includePageContext && pageContext) {
        context = `Page Context:
Title: ${pageContext.title}
URL: ${pageContext.url}
Domain: ${pageContext.domain}
${pageContext.metaDescription ? `Description: ${pageContext.metaDescription}` : ''}
${pageContext.headings.length > 0 ? `Headings: ${pageContext.headings.map(h => h.text).join(', ')}` : ''}
${pageContext.selectedText ? `Selected Text: ${pageContext.selectedText}` : ''}
${pageContext.isCodePage ? 'This appears to be a code-related page.' : ''}

Page Content:
${pageContext.content}`
      }

      const response = await apiService.sendChatMessage(inputMessage.trim(), [], context)
      
      const aiMessage = {
        id: Date.now() + 1,
        sender: 'assistant',
        content: response.response,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        commands: response.commands || []
      }

      setMessages(prev => [...prev, aiMessage])
      

      
      // Skip saving chat history - no need to save/get history
    } catch (error) {
      console.error('Send message error:', error)
      setError('Failed to send message. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Removed saveChatHistory - no need to save/get history

  const clearChat = async () => {
    if (confirm('Are you sure you want to clear the chat?')) {
      setMessages([])
      setCurrentChatId(null)
      // No need to save to storage
    }
  }

  const exportChat = () => {
    if (messages.length === 0) return

    let exportText = 'AI Grow Assistant Chat Export\n'
    exportText += '============================\n\n'
    exportText += `Export Date: ${new Date().toLocaleString()}\n\n`

    messages.forEach(message => {
      const sender = message.sender === 'user' ? 'User' : 'AI Assistant'
      exportText += `[${message.timestamp}] ${sender}:\n${message.content}\n\n`
    })

    const blob = new Blob([exportText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ai-grow-chat-${new Date().toISOString().split('T')[0]}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar img="./assets/icons/icon-32.png" size="sm" />
            <div>
              <h2 className="font-semibold text-gray-900">AI Assistant</h2>
              <Badge color="success" size="xs">Online</Badge>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button size="sm" color="gray" className="px-3" onClick={getPageContext}>
              <HiRefresh className="w-4 h-4" />
            </Button>
            <Button 
              size="sm" 
              color={includePageContext ? "blue" : "gray"} 
              className="px-3"
              onClick={() => {
                const newValue = !includePageContext
                setIncludePageContext(newValue)
                saveTogglePreference(newValue)
              }}
              title={pageContext ? 
                (includePageContext ? 'Page attached - AI can see this page' : 'Page detached - AI won\'t see this page') :
                'No page context available'
              }
            >
              {includePageContext ? <HiLink className="w-4 h-4" /> : <HiOutlineLink className="w-4 h-4" />}
            </Button>
          <Dropdown label="" dismissOnClick={false} renderTrigger={() => (
            <Button size="sm" color="gray" className="px-3">
              <HiCog className="w-4 h-4" />
            </Button>
          )}>
            <Dropdown.Item icon={HiTrash} onClick={clearChat}>
              Clear Chat
            </Dropdown.Item>
            <Dropdown.Item icon={HiDownload} onClick={exportChat}>
              Export Chat
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item icon={HiLogout} onClick={onLogout}>
              Logout
            </Dropdown.Item>
          </Dropdown>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <Card className="text-center py-8">
            <div className="text-4xl mb-4">🤖</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2 text-center">
              Welcome to AI Grow Assistant!
            </h3>
            <p className="text-gray-600 text-center mb-4">
              I'm here to help you with any questions while you browse. 
              Try asking me about the current page or any selected text.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-left">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${pageContext ? 'bg-blue-500' : 'bg-gray-400'}`}></div>
                  <span className="text-sm font-medium text-blue-800">
                    {pageContext ? 'Page Context Loaded' : 'Loading Page Context...'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    const newValue = !includePageContext
                    setIncludePageContext(newValue)
                    saveTogglePreference(newValue)
                  }}
                  className={`text-xs px-2 py-1 rounded ${
                    includePageContext 
                      ? 'bg-blue-200 text-blue-800' 
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {includePageContext ? 'Attached' : 'Detached'}
                </button>
              </div>
              {pageContext ? (
                <p className="text-xs text-blue-700">
                  <strong>{pageContext.title}</strong><br/>
                  <span className="text-blue-600">{pageContext.domain}</span>
                </p>
              ) : (
                <p className="text-xs text-gray-600">
                  Visit any website to enable page context
                </p>
              )}
            </div>
          </Card>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender === 'user' ? 'justify-end' : message.sender === 'system' ? 'justify-center' : 'justify-start'}`}
          >
            {message.sender === 'system' ? (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2 text-center max-w-[90%]">
                <p className="text-sm text-yellow-800">{message.content}</p>
                <p className="text-xs text-yellow-600 mt-1">{message.timestamp}</p>
              </div>
            ) : (
            <div className={`flex gap-3 max-w-[80%] ${message.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <Avatar
                img={message.sender === 'user' ? undefined : undefined}
                placeholderInitials={message.sender === 'user' ? 'U' : 'AI'}
                size="sm"
                color={message.sender === 'user' ? 'primary' : 'success'}
              />
              <div className={`rounded-lg px-4 py-2 ${
                message.sender === 'user' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-white border border-gray-200'
              }`}>
                  {message.sender === 'assistant' ? (
                    <div className='prose prose-sm max-w-none'>
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({ children }) => <p className='mb-2 last:mb-0'>{children}</p>,
                          h1: ({ children }) => <h1 className='text-lg font-bold mb-2'>{children}</h1>,
                          h2: ({ children }) => <h2 className='text-base font-bold mb-2'>{children}</h2>,
                          h3: ({ children }) => <h3 className='text-sm font-bold mb-1'>{children}</h3>,
                          code: ({ children, className }) => {
                            const isInline = !className
                            return isInline ? (
                              <code className='bg-gray-100 px-1 py-0.5 rounded text-xs'>{children}</code>
                            ) : (
                              <code className='block bg-gray-100 p-2 rounded text-xs overflow-x-auto'>{children}</code>
                            )
                          },
                          pre: ({ children }) => <pre className='bg-gray-100 p-2 rounded text-xs overflow-x-auto mb-2'>{children}</pre>,
                          ul: ({ children }) => <ul className='list-disc list-inside mb-2 space-y-1'>{children}</ul>,
                          ol: ({ children }) => <ol className='list-decimal list-inside mb-2 space-y-1'>{children}</ol>,
                          li: ({ children }) => <li className='text-sm'>{children}</li>,
                          blockquote: ({ children }) => <blockquote className='border-l-4 border-gray-300 pl-3 italic mb-2'>{children}</blockquote>,
                          a: ({ children, href }) => <a href={href} className='text-blue-600 hover:text-blue-800 underline' target='_blank' rel='noopener noreferrer'>{children}</a>,
                          strong: ({ children }) => <strong className='font-bold'>{children}</strong>,
                          em: ({ children }) => <em className='italic'>{children}</em>
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className={`text-sm whitespace-pre-wrap ${message.sender === 'user' ? 'text-justify' : 'text-justify'}`}>{message.content}</p>
                  )}
                  <div className={`flex items-center gap-1 mt-1 ${
                    message.sender === 'user' ? 'text-blue-100 justify-end' : 'text-gray-500 justify-start'
                  }`}>
                    <span className="text-xs">{message.timestamp}</span>
                    {message.sender === 'user' && message.withPageContext && (
                      <span className="text-xs flex items-center gap-1">
                        <HiLink className="w-3 h-3" />
                        Page
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-3">
              <Avatar placeholderInitials="AI" size="sm" color="success" />
              <div className="bg-white border border-gray-200 rounded-lg px-4 py-2 flex items-center gap-2">
                <Spinner size="sm" />
                <span className="text-sm text-gray-600">AI is typing...</span>
              </div>
            </div>
          </div>
        )}


        <div ref={messagesEndRef} />
      </div>

      {/* Error Alert */}
      {error && (
        <div className="px-4">
          <Alert color="failure" icon={HiExclamation} onDismiss={() => setError('')}>
            {error}
          </Alert>
        </div>
      )}

      {/* Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        {/* Page Context Toggle */}
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const newValue = !includePageContext
                setIncludePageContext(newValue)
                saveTogglePreference(newValue)
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                includePageContext 
                  ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                  : 'bg-gray-100 text-gray-600 border border-gray-200'
              }`}
            >
              {includePageContext ? (
                <HiLink className="w-4 h-4" />
              ) : (
                <HiOutlineLink className="w-4 h-4" />
              )}
              {includePageContext ? 'Page Attached' : 'Attach Page'}
            </button>
            <span className="text-xs text-gray-500">
              {includePageContext ? 'AI can see this page' : 'AI won\'t see this page'}
            </span>
          </div>
          <div className="text-xs text-gray-400">
            {pageContext ? 
              (pageContext.title.length > 30 ? pageContext.title.substring(0, 30) + '...' : pageContext.title) :
              'No page context'
            }
          </div>
        </div>
        
        <div className="flex gap-2">
          <Textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything..."
            rows={1}
            className="flex-1 resize-none"
            disabled={isLoading}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading}
            color="blue"
            size="sm"
            className="px-3"
          >
            <HiPaperAirplane className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
          <span>{inputMessage.length}/4000</span>
          <div className="flex gap-4">
            <button onClick={clearChat} className="text-blue-500 hover:text-blue-700">
              Clear
            </button>
            <button onClick={exportChat} className="text-blue-500 hover:text-blue-700">
              Export
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
