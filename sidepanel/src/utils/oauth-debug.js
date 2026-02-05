/**
 * OAuth Debug utility untuk Chrome extension
 */

export const debugOAuth = () => {
  console.log('=== OAuth Debug Info ===')
  console.log('Chrome identity available:', !!chrome?.identity)
  console.log('Chrome runtime available:', !!chrome?.runtime)
  
  if (chrome?.identity) {
    console.log('Redirect URL:', chrome.identity.getRedirectURL())
    console.log('Extension ID:', chrome.runtime.id)
  }
  
  // Check manifest
  if (chrome?.runtime?.getManifest) {
    const manifest = chrome.runtime.getManifest()
    console.log('OAuth2 config:', manifest.oauth2)
  }
}

export const testOAuth = async () => {
  try {
    console.log('Testing OAuth...')
    const token = await new Promise((resolve, reject) => {
      chrome.identity.getAuthToken({ interactive: true }, (token) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message))
        } else {
          resolve(token)
        }
      })
    })
    console.log('OAuth token received:', token)
    return token
  } catch (error) {
    console.error('OAuth test failed:', error)
    throw error
  }
}

export const debugTokenStorage = async () => {
  console.log('=== Token Storage Debug ===')
  const result = await chrome.storage.local.get(['authToken', 'token', 'full_name', 'email'])
  console.log('Stored tokens:', result)
  console.log('AuthToken exists:', !!result.authToken)
  console.log('Google token exists:', !!result.token)
  return result
}
