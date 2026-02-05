/**
 * Chrome Identity API utility untuk Google OAuth
 */

export const loginWithGoogle = () => {
  return new Promise((resolve, reject) => {
    if (!chrome?.identity) {
      reject(new Error('Chrome identity API not available'))
      return
    }

    chrome.identity.getAuthToken({ interactive: true }, (token) => {
      if (chrome.runtime.lastError) {
        console.error('Chrome identity error:', chrome.runtime.lastError)
        reject(new Error(chrome.runtime.lastError.message))
        return
      }

      if (!token) {
        reject(new Error('No token received'))
        return
      }

      console.log('Google token received:', token)
      resolve(token)
    })
  })
}

export const getUserInfo = async (token) => {
  try {
    const response = await fetch(`https://www.googleapis.com/oauth2/v1/userinfo?access_token=${token}`)
    
    if (!response.ok) {
      throw new Error('Failed to get user info')
    }

    const userInfo = await response.json()
    console.log('User info:', userInfo)
    return userInfo
  } catch (error) {
    console.error('Error getting user info:', error)
    throw error
  }
}

export const logoutFromGoogle = () => {
  return new Promise((resolve, reject) => {
    if (!chrome?.identity) {
      reject(new Error('Chrome identity API not available'))
      return
    }

    chrome.identity.getAuthToken({ interactive: false }, (token) => {
      if (chrome.runtime.lastError || !token) {
        resolve() // Already logged out
        return
      }

      chrome.identity.removeCachedAuthToken({ token }, () => {
        if (chrome.runtime.lastError) {
          console.error('Error removing token:', chrome.runtime.lastError)
          reject(new Error(chrome.runtime.lastError.message))
        } else {
          console.log('Successfully logged out from Google')
          resolve()
        }
      })
    })
  })
}
