
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  API_BASE_URL,
  AuthContext,
  EXPIRY_KEY,
  TOKEN_KEY,
  getApiErrorMessage,
} from './authClient'

import type {
  AuthContextValue,
  AuthUser,
  LoginResponse,
  RegisterData,
} from './types'

// Authenticated API request helper.
// Used by LearnerDashboard and other protected modules.
export async function authenticatedFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  let token: string | null

  try {
    token = localStorage.getItem(TOKEN_KEY)
  } catch {
    throw new Error('Unable to access your login session.')
  }

  if (!token) {
    window.dispatchEvent(new Event('auth-session-expired'))
    throw new Error('Please log in again to continue.')
  }

  const headers = new Headers(init.headers)

  headers.set('Accept', 'application/json')
  headers.set('Authorization', `Bearer ${token}`)

  const url = path.startsWith('http')
    ? path
    : `${API_BASE_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`

  const response = await fetch(url, {
    ...init,
    headers,
  })

  if (response.status === 401) {
    window.dispatchEvent(new Event('auth-session-expired'))
  }

  return response
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const clearSession = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(EXPIRY_KEY)
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }

    setUser(null)
    setToken(null)
  }, [])

  const acceptLogin = useCallback((data: LoginResponse) => {
    if (data.user.role !== 'learner') {
      throw new Error(
        'This learning area is currently available to learner accounts only.',
      )
    }

    if (!data.user.is_active) {
      throw new Error('This account is inactive.')
    }

    localStorage.setItem(TOKEN_KEY, data.access_token)

    localStorage.setItem(
      EXPIRY_KEY,
      String(Date.now() + data.expires_in * 1000),
    )

    setToken(data.access_token)
    setUser(data.user)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response))
      }

      const data = (await response.json()) as LoginResponse
      acceptLogin(data)
    },
    [acceptLogin],
  )

  const register = useCallback(
    async (data: RegisterData) => {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          full_name: data.full_name,
          email: data.email,
          password: data.password,
          role: 'learner',
        }),
      })

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response))
      }

      await login(data.email, data.password)
    },
    [login],
  )

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      let savedToken: string | null = null
      let expiry = 0

      try {
        savedToken = localStorage.getItem(TOKEN_KEY)
        expiry = Number(localStorage.getItem(EXPIRY_KEY))
      } catch {
        if (!cancelled) {
          setIsLoading(false)
        }
        return
      }

      if (!savedToken || !expiry || Date.now() >= expiry) {
        clearSession()

        if (!cancelled) {
          setIsLoading(false)
        }

        return
      }

      try {
        // Backend endpoint confirmed by OpenAPI: GET /api/v1/me
        const response = await fetch(`${API_BASE_URL}/me`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${savedToken}`,
          },
        })

        if (!response.ok) {
          throw new Error('Your session has expired.')
        }

        const currentUser = (await response.json()) as AuthUser

        if (
          currentUser.role !== 'learner' ||
          !currentUser.is_active
        ) {
          throw new Error('Learner account required.')
        }

        if (!cancelled) {
          setToken(savedToken)
          setUser(currentUser)
        }
      } catch {
        if (!cancelled) {
          clearSession()
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void restoreSession()

    return () => {
      cancelled = true
    }
  }, [clearSession])

  useEffect(() => {
    function handleExpiredSession() {
      clearSession()
    }

    window.addEventListener(
      'auth-session-expired',
      handleExpiredSession,
    )

    return () => {
      window.removeEventListener(
        'auth-session-expired',
        handleExpiredSession,
      )
    }
  }, [clearSession])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, login, register, logout],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
