import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import {
  X,
  Bot,
  Brain,
  Check,
  Copy,
  CircleHelp,
  Eraser,
  Lightbulb,
  LoaderCircle,
  Send,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { authenticatedFetch } from './auth/authClient'
import './AICompanion.css'

type Mode = 'chat' | 'explain' | 'practice'
type MessageRole = 'user' | 'assistant'

type ChatMessage = {
  id: string
  role: MessageRole
  content: string
}

type AICompanionProps = {
  onBack: () => void
  reducedMotion?: boolean
}

const MODES: { id: Mode; label: string; description: string }[] = [
  {
    id: 'chat',
    label: 'Chat',
    description: 'Ask questions and explore ideas.',
  },
  {
    id: 'explain',
    label: 'Explain simply',
    description: 'Break a topic into small, clear steps.',
  },
  {
    id: 'practice',
    label: 'Practice',
    description: 'Try a gentle everyday conversation.',
  },
]

const STARTER_PROMPTS = [
  'How can I ask someone for help?',
  'Explain personal boundaries simply.',
  'Let’s practise ordering a drink at a café.',
  'What can I do when a place feels too noisy?',
]

const createId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

async function readError(response: Response): Promise<string> {
  try {
    const data = await response.json()
    if (typeof data.detail === 'string') return data.detail
    if (Array.isArray(data.detail)) {
      return data.detail.map((item: { msg?: string }) => item.msg ?? 'Invalid input').join(', ')
    }
  } catch {
    // Keep the friendly fallback below.
  }
  return `The assistant could not respond (HTTP ${response.status}).`
}

export default function AICompanion({ onBack, reducedMotion = false }: AICompanionProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [mode, setMode] = useState<Mode>('chat')
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const [showPrivacyNote, setShowPrivacyNote] = useState(true)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'end',
    })
  }, [messages, isSending, reducedMotion])

  async function copyMessage(id: string, content: string) {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(id)
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current))
      }, 1800)
    } catch {
      // Clipboard API unavailable in some browsers/contexts.
    }
  }

  async function sendMessage(rawMessage: string) {
    const message = rawMessage.trim()
    if (!message || isSending) return

    const previousMessages = messages
    const userMessage: ChatMessage = {
      id: createId(),
      role: 'user',
      content: message,
    }

    setMessages((current) => [...current, userMessage])
    setDraft('')
    setError('')
    setIsSending(true)

    try {
      const response = await authenticatedFetch('/ai-assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message,
          mode,
          history: previousMessages.slice(-10).map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      })

      if (!response.ok) {
        throw new Error(await readError(response))
      }

      const data = (await response.json()) as { reply?: string; mode?: string }
      if (!data.reply?.trim()) {
        throw new Error('The assistant returned an empty response. Please try again.')
      }

      setMessages((current) => [
        ...current,
        {
          id: createId(),
          role: 'assistant',
          content: data.reply!.trim(),
        },
      ])
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setIsSending(false)
      inputRef.current?.focus()
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(draft)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void sendMessage(draft)
    }
  }

  function clearConversation() {
    if (isSending) return
    setMessages([])
    setError('')
    setDraft('')
    inputRef.current?.focus()
  }

  const activeMode = MODES.find((item) => item.id === mode)!

  return (
    <section className="ai-companion" aria-label="Superpower AI learning companion">
      <header className="ai-header">
        <button className="ai-back-button" type="button" onClick={onBack} aria-label="Close Superpower AI">
          <X size={19} />
        </button>

        <div className="ai-brand-mark">
          <Sparkles size={22} />
        </div>

        <div className="ai-heading-copy">
          <p className="ai-eyebrow">YOUR LEARNING COMPANION</p>
          <h1>Superpower AI</h1>
          <span className="ai-local-status"><span /> Runs on your computer</span>
        </div>

        <button
          className="ai-clear-button"
          type="button"
          onClick={clearConversation}
          disabled={messages.length === 0 || isSending}
          title="Clear this conversation"
        >
          <Eraser size={17} />
          <span>Clear</span>
        </button>
      </header>

      <div className="ai-workspace">
        <aside className="ai-sidebar">
          <div className="ai-sidebar-intro">
            <span className="ai-sidebar-icon"><Brain size={21} /></span>
            <h2>Learn your way</h2>
            <p>Choose the kind of support that feels useful right now.</p>
          </div>

          <div className="ai-mode-list" aria-label="Assistant mode">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`ai-mode-button ${mode === item.id ? 'active' : ''}`}
                onClick={() => setMode(item.id)}
                aria-pressed={mode === item.id}
                disabled={isSending}
              >
                <span className="ai-mode-check">{mode === item.id ? <Check size={14} /> : null}</span>
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                </span>
              </button>
            ))}
          </div>

          <div className="ai-sidebar-tip">
            <Lightbulb size={18} />
            <p>You can ask for a shorter answer, an example, or one step at a time.</p>
          </div>
        </aside>

        <main className="ai-chat-panel">
          {showPrivacyNote && (
            <div className="ai-privacy-note">
              <CircleHelp size={17} />
              <p>
                This chat runs through the local AI service on this computer. Messages are not saved
                to your Autism Superpower account. Avoid sharing names, addresses, passwords, or
                other private details.
              </p>
              <button type="button" onClick={() => setShowPrivacyNote(false)} aria-label="Dismiss privacy note" title="Dismiss note">
                <X size={16} />
              </button>
            </div>
          )}

          <div className="ai-messages" aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 ? (
              <div className="ai-welcome">
                <div className="ai-welcome-orb"><Sparkles size={30} /></div>
                <p className="ai-welcome-kicker">NO PRESSURE. JUST EXPLORATION.</p>
                <h2>What would you like to explore?</h2>
                <p className="ai-welcome-description">
                  Ask a question, learn something step by step, or practise an everyday situation.
                  We can take it one message at a time.
                </p>

                <div className="ai-starters">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      onClick={() => void sendMessage(prompt)}
                      disabled={isSending}
                    >
                      {prompt}
                      <Send size={14} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="ai-message-list">
                {messages.map((message) => (
                  <article className={`ai-message ${message.role}`} key={message.id}>
                    <span className="ai-message-avatar">
                      {message.role === 'assistant' ? <Bot size={18} /> : <UserRound size={18} />}
                    </span>
                    <div className="ai-message-content">
                      <div className="ai-message-header">
                        <span className="ai-message-author">
                          {message.role === 'assistant' ? 'Superpower AI' : 'You'}
                        </span>
                        {message.role === 'assistant' && (
                          <button
                            type="button"
                            className="ai-copy-button"
                            onClick={() => void copyMessage(message.id, message.content)}
                            aria-label="Copy reply"
                            title="Copy reply"
                          >
                            {copiedId === message.id ? <Check size={13} /> : <Copy size={13} />}
                            <span>{copiedId === message.id ? 'Copied' : 'Copy'}</span>
                          </button>
                        )}
                      </div>
                      <p>{message.content}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {isSending && (
              <div className="ai-thinking" role="status">
                <span className="ai-thinking-avatar"><Bot size={18} /></span>
                <span className="ai-thinking-dots"><i /><i /><i /></span>
                <span>Thinking at your pace…</span>
                <LoaderCircle className="ai-spinner" size={15} />
              </div>
            )}

            {error && (
              <div className="ai-error" role="alert">
                <p>{error}</p>
                <button type="button" onClick={() => setError('')}>Dismiss</button>
              </div>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          <div className="ai-composer-wrap">
            <div className="ai-current-mode">
              <span>{activeMode.label}</span>
              <small>{activeMode.description}</small>
            </div>

            <form className="ai-composer" onSubmit={handleSubmit}>
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type what you'd like help with…"
                rows={2}
                maxLength={2000}
                aria-label="Your message"
                disabled={isSending}
              />
              <div className="ai-composer-footer">
                <span>Enter to send · Shift + Enter for a new line</span>
                <span>{draft.length}/2000</span>
                <button type="submit" disabled={!draft.trim() || isSending} aria-label="Send message">
                  {isSending ? <LoaderCircle className="ai-spinner" size={18} /> : <Send size={18} />}
                </button>
              </div>
            </form>
            <p className="ai-disclaimer">
              AI can make mistakes. This is a learning companion, not medical or emergency support.
            </p>
          </div>
        </main>
      </div>
    </section>
  )
}
