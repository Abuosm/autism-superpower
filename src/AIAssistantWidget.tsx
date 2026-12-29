import { useEffect, useState } from 'react'
import { MessageCircle, Sparkles, X } from 'lucide-react'
import AICompanion from './AICompanion'
import './AIAssistantWidget.css'

type AIAssistantWidgetProps = {
  reducedMotion?: boolean
}

export default function AIAssistantWidget({
  reducedMotion = false,
}: AIAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [isOpen])

  return (
    <div
      className={[
        'ai-widget',
        isOpen ? 'ai-widget-open' : '',
        reducedMotion ? 'ai-widget-reduced-motion' : '',
      ].filter(Boolean).join(' ')}
    >
      <div
        id="superpower-ai-panel"
        className="ai-widget-panel"
        aria-hidden={!isOpen}
        inert={!isOpen}
        role="dialog"
        aria-label="Superpower AI chat assistant"
        aria-modal="false"
      >
        <AICompanion onBack={() => setIsOpen(false)} reducedMotion={reducedMotion} />
      </div>

      <button
        type="button"
        className="ai-widget-launcher"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close Superpower AI assistant' : 'Open Superpower AI assistant'}
        aria-expanded={isOpen}
        aria-controls="superpower-ai-panel"
        title={isOpen ? 'Close AI assistant' : 'Chat with Superpower AI'}
      >
        <span className="ai-widget-launcher-glow" />
        <span className="ai-widget-launcher-icon">
          {isOpen ? <X size={25} /> : <MessageCircle size={25} />}
        </span>
        {!isOpen && <span className="ai-widget-sparkle"><Sparkles size={13} /></span>}
      </button>
      <span className={`ai-widget-hint ${isOpen ? 'ai-widget-hint-hidden' : ''}`}>
        Ask Superpower AI
      </span>
    </div>
  )
}
