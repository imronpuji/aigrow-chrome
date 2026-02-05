import { useState, useEffect } from 'react'
import { Button, TextInput, Label, Card, Alert, Spinner } from 'flowbite-react'
import { HiExclamation, HiEye, HiEyeOff, HiSparkles, HiShieldCheck } from 'react-icons/hi'
import { FcGoogle } from 'react-icons/fc'
import { loginWithGoogle, getUserInfo } from '../utils/chrome-identity'
import { debugOAuth, debugTokenStorage } from '../utils/oauth-debug'

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    // Debug OAuth info on component mount
    debugOAuth()
  }, [])

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true)
      setError('')
      
      // Get Google token using chrome.identity
      const googleToken = await loginWithGoogle()
      console.log('Google token received:', googleToken)
      
      // Get user info from Google
      const userInfo = await getUserInfo(googleToken)
      console.log('User info received:', userInfo)
      
      // Send Google token to backend to get API token
      const response = await fetch('https://dev-api.aigrow.id/api/v1/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: googleToken
        })
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Backend auth error:', errorText)
        throw new Error(`Backend authentication failed: ${response.status}`)
      }
      
      const authData = await response.json()
      console.log('Backend auth data:', authData)
      
      // Store API token and user info in Chrome storage
      await chrome.storage.local.set({
        authToken: authData.access_token, // Use authToken for API
        token: googleToken, // Keep Google token for reference
        full_name: authData.full_name || userInfo.name,
        user_id: authData.user_id || userInfo.id,
        email: authData.email || userInfo.email
      })
      
      // Debug token storage
      await debugTokenStorage()
      
      // Call onLogin with Google auth data
      await onLogin(userInfo.email, null, 'google')
      
    } catch (error) {
      console.error('Google login error:', error)
      setError(error.message || 'Google authentication failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!email || !password) {
      setError('Please enter both email and password')
      return
    }

    try {
      setIsLoading(true)
      setError('')
      await onLogin(email, password)
    } catch (error) {
      setError(error.message || 'Login failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }


  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat'
        }}></div>
      </div>
      
      {/* Floating Elements */}
      <div className="absolute top-20 left-20 w-32 h-32 bg-blue-500/20 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute bottom-20 right-20 w-40 h-40 bg-purple-500/20 rounded-full blur-xl animate-pulse delay-1000"></div>
      <div className="absolute top-1/2 left-10 w-24 h-24 bg-pink-500/20 rounded-full blur-xl animate-pulse delay-500"></div>

      <div className="relative z-10 w-full max-w-md">
        {/* Main Card */}
        <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <div className="p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="relative inline-block">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg">
                  <HiSparkles className="w-10 h-10 text-white" />
                </div>
                <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <HiShieldCheck className="w-4 h-4 text-white" />
                </div>
              </div>
              
              <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
                AI Grow Assistant
              </h1>
              <p className="text-gray-600 text-sm">
                Connect to your NotebookLM account and unlock AI-powered insights
              </p>
            </div>

            {/* Error Alert */}
            {error && (
              <Alert color="failure" icon={HiExclamation} className="mb-6 border-red-200 bg-red-50">
                <div className="text-sm font-medium text-red-800">{error}</div>
              </Alert>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" value="Email Address" className="text-sm font-medium text-gray-700" />
                <TextInput
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="h-12 text-sm"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" value="Password" className="text-sm font-medium text-gray-700" />
                <div className="relative">
                  <TextInput
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-12 text-sm pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-lg transition-all duration-200 transform hover:scale-[1.02] shadow-lg"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <Spinner size="sm" />
                    <span>Signing in...</span>
                  </div>
                ) : (
                  'Sign In to AI Grow'
                )}
              </Button>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500">or continue with</span>
              </div>
            </div>

            {/* Google Sign-In Button */}
            <div className="flex justify-center">
              <Button
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full h-12 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <Spinner size="sm" className="mr-2" />
                    <span>Signing in with Google...</span>
                  </div>
                ) : (
                  <>
                    <FcGoogle className="w-5 h-5 mr-2" />
                    Sign in with Google
                  </>
                )}
              </Button>
            </div>

            {/* Footer */}
            <div className="mt-8 text-center">
              <p className="text-xs text-gray-500">
                By signing in, you agree to our Terms of Service and Privacy Policy
              </p>
            </div>
          </div>
        </Card>

            {/* Additional Info */}
            <div className="mt-6 text-center">
              <p className="text-white/80 text-sm">
                New to AI Grow? Contact your administrator for access
              </p>
            </div>
      </div>
    </div>
  )
}
