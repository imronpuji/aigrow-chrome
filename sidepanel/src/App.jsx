import { useState, useEffect } from 'react'
import './App.css'
import LoginScreen from './components/LoginScreen'
import ChatScreen from './components/ChatScreen'
import LoadingScreen from './components/LoadingScreen'
import ErrorScreen from './components/ErrorScreen'
import { APIService } from '../utils/api'
import { StorageService } from '../utils/storage'

function App() {
  const [currentScreen, setCurrentScreen] = useState('loading')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [error, setError] = useState(null)
  const [apiService] = useState(() => new APIService())
  const [storageService] = useState(() => new StorageService())

  useEffect(() => {
    initializeApp()
  }, [])

  const initializeApp = async () => {
    try {
      setCurrentScreen('loading')
      
      // Check if we're in a Chrome extension context
      if (typeof chrome === 'undefined' || !chrome.storage) {
        console.warn('Chrome extension APIs not available, running in development mode')
        setCurrentScreen('login')
        return
      }
      
      // Check authentication status
      const authStatus = await apiService.isAuthenticated()
      setIsAuthenticated(authStatus)
      
      if (authStatus) {
        // Verify token is still valid
        try {
          await apiService.getCurrentUser()
          setCurrentScreen('chat')
        } catch (error) {
          console.log('Token invalid, logging out')
          await apiService.logout()
          setIsAuthenticated(false)
          setCurrentScreen('login')
        }
      } else {
        setCurrentScreen('login')
      }
    } catch (error) {
      console.error('Initialization error:', error)
      setError('Failed to initialize the extension')
      setCurrentScreen('error')
    }
  }

  const handleLogin = async (email, password, authMethod = 'email') => {
    try {
      if (authMethod === 'google') {
        // Google auth is handled in LoginScreen, just verify we're authenticated
        const authStatus = await apiService.isAuthenticated()
        if (authStatus) {
          setIsAuthenticated(true)
          setCurrentScreen('chat')
        } else {
          throw new Error('Google authentication failed')
        }
      } else {
        await apiService.login(email, password)
        setIsAuthenticated(true)
        setCurrentScreen('chat')
      }
    } catch (error) {
      throw error
    }
  }

  const handleLogout = async () => {
    try {
      // Check if user is logged in with Google
      const token = await apiService.getStoredToken()
      if (token) {
        // Try to logout from Google first
        await apiService.logoutFromGoogle()
      } else {
        // Regular logout
        await apiService.logout()
      }
      setIsAuthenticated(false)
      setCurrentScreen('login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  const retry = () => {
    setError(null)
    initializeApp()
  }

  return (
    <div className="w-full h-screen bg-gray-50" style={{
      all: 'initial',
      fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif',
      fontSize: '14px',
      lineHeight: '1.5',
      color: '#111827',
      backgroundColor: '#f9fafb',
      boxSizing: 'border-box',
      margin: 0,
      padding: 0
    }}>
      {currentScreen === 'loading' && <LoadingScreen />}
      {currentScreen === 'login' && (
        <LoginScreen onLogin={handleLogin} />
      )}
      {currentScreen === 'chat' && (
        <ChatScreen 
          apiService={apiService}
          storageService={storageService}
          onLogout={handleLogout}
        />
      )}
      {currentScreen === 'error' && (
        <ErrorScreen error={error} onRetry={retry} />
      )}
    </div>
  )
}

export default App