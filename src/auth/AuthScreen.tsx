
import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Heart,
  LockKeyhole,
  Mail,
  Sparkles,
  UserRound,
} from 'lucide-react'

import { useAuth } from './authClient'
import './AuthScreen.css'

type AuthMode = 'login' | 'register'

export default function AuthScreen() {
  const { login, register } = useAuth()

  const [mode, setMode] = useState<AuthMode>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError('')
    setSuccess('')
    setPassword('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      if (mode === 'register') {
        await register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        })
      } else {
        await login(email.trim(), password)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page" id="welcome">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <section className="auth-layout">
        <div className="auth-intro">
          <a href="#welcome" className="auth-brand">
            <span className="auth-brand-icon">
              <Sparkles size={25} />
            </span>

            <span>
              autism<span className="auth-brand-highlight">superpower</span>
              <small>YOUR WORLD. YOUR PACE.</small>
            </span>
          </a>

          <div className="auth-intro-content">
            <div className="auth-eyebrow">
              <Heart size={16} />
              A SPACE FOR EVERY KIND OF MIND
            </div>

            <h1>
              Your journey.
              <br />
              Your <span>own pace.</span>
            </h1>

            <p>
              A welcoming world to explore expressions, discover
              everyday skills, and learn in a way that feels
              comfortable to you.
            </p>

            <div className="auth-benefits">
              <div>
                <span><BookOpen size={19} /></span>
                <p>
                  <strong>Explore and learn</strong>
                  <small>Discover at your own pace.</small>
                </p>
              </div>

              <div>
                <span><Heart size={19} /></span>
                <p>
                  <strong>A space without pressure</strong>
                  <small>Your comfort and choices matter.</small>
                </p>
              </div>

              <div>
                <span><Sparkles size={19} /></span>
                <p>
                  <strong>Celebrate your progress</strong>
                  <small>Every little step counts.</small>
                </p>
              </div>
            </div>
          </div>

          <p className="auth-footer-note">
            Built for exploration. Designed with care.
          </p>
        </div>

        <div className="auth-form-side">
          <div className="auth-card">
            <div className="auth-card-icon">
              <Sparkles size={25} />
            </div>

            <div className="auth-card-heading">
              <span className="auth-welcome">WELCOME TO YOUR WORLD</span>

              <h2>
                {mode === 'login'
                  ? 'Welcome back!'
                  : 'Create your account'}
              </h2>

              <p>
                {mode === 'login'
                  ? 'Sign in and continue your learning journey.'
                  : 'Let’s create a space that belongs to you.'}
              </p>
            </div>

            <div className="auth-tabs" role="tablist" aria-label="Account access">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={mode === 'login' ? 'active' : ''}
                onClick={() => changeMode('login')}
              >
                Sign in
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={mode === 'register' ? 'active' : ''}
                onClick={() => changeMode('register')}
              >
                Create account
              </button>
            </div>

            {error && (
              <div className="auth-message auth-error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="auth-message auth-success" role="status">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">
              {mode === 'register' && (
                <label className="auth-field">
                  <span>Full name</span>
                  <div className="auth-input-wrap">
                    <UserRound size={18} />
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      minLength={2}
                      maxLength={150}
                      autoComplete="name"
                      required
                    />
                  </div>
                </label>
              )}

              <label className="auth-field">
                <span>Email address</span>
                <div className="auth-input-wrap">
                  <Mail size={18} />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Password</span>
                <div className="auth-input-wrap">
                  <LockKeyhole size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={
                      mode === 'register'
                        ? 'At least 8 characters'
                        : 'Enter your password'
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={
                      mode === 'register'
                        ? 'new-password'
                        : 'current-password'
                    }
                    minLength={mode === 'register' ? 8 : undefined}
                    maxLength={128}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              <button
                className="auth-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign in to your world'
                    : 'Create my account'}

                {!submitting && <ArrowRight size={18} />}
              </button>
            </form>

            <p className="auth-switch">
              {mode === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}

              <button
                type="button"
                onClick={() =>
                  changeMode(mode === 'login' ? 'register' : 'login')
                }
              >
                {mode === 'login' ? 'Create one' : 'Sign in'}
              </button>
            </p>

            <div className="auth-privacy">
              <LockKeyhole size={14} />
              Your learning space is personal to you.
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
