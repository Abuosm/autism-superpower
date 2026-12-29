
import { LogOut, Sparkles } from 'lucide-react'

import Home from './Home'
import AuthScreen from './auth/AuthScreen'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/authClient'

function AppContent() {
  const {
    user,
    isAuthenticated,
    isLoading,
    logout,
  } = useAuth()

  if (isLoading) {
    return (
      <main className="auth-loading">
        <div className="auth-loading-icon">
          <Sparkles size={30} />
        </div>
        <p>Preparing your learning world...</p>
      </main>
    )
  }

  if (!isAuthenticated) {
    return <AuthScreen />
  }

  return (
    <>
      <div className="account-bar">
        <div className="account-welcome">
          <span className="account-avatar" aria-hidden="true">
            {user?.full_name?.trim().charAt(0).toUpperCase() || '?'}
          </span>

          <span>
            Welcome, <strong>{user?.full_name}</strong>
          </span>
        </div>

        <button
          type="button"
          className="account-logout"
          onClick={logout}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>

      <Home />
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
