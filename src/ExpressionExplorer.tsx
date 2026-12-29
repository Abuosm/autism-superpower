
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Heart,
  RotateCcw,
  Sparkles,
  Trophy,
  History,
  LoaderCircle,
} from 'lucide-react'
import { authenticatedFetch } from './auth/authClient'
import './ExpressionExplorer.css'

const questions = [
  {
    question: 'You notice that the corners of a character’s mouth turn upward. What can you conclude?',
    answers: [
      'The person is definitely happy.',
      'You have noticed a visible feature, but their feelings are not certain.',
      'The person wants to talk.',
    ],
    correct: 1,
    explanation:
      'Exactly! You can describe what you see without assuming how the person feels.',
  },
  {
    question:
      'A character has raised eyebrows and wide-open eyes. What might this mean?',
    answers: [
      'It always means fear.',
      'It always means excitement.',
      'It could have several explanations, depending on the person and situation.',
    ],
    correct: 2,
    explanation:
      'Right! Similar facial features can occur in different situations and for different reasons.',
  },
  {
    question: 'You are unsure how another person feels. What could you do?',
    answers: [
      'Assume you already know.',
      'Respect their space or ask kindly, if appropriate.',
      'Insist that they explain immediately.',
    ],
    correct: 1,
    explanation:
      'Well done! Respectful communication, context, and personal boundaries matter more than guessing.',
  },
]

const expressions = [
  {
    id: 'smile',
    name: 'A smile',
    color: '#f5c7a9',
    background: '#fff0e4',
    clues: [
      'The corners of the mouth turn upward.',
      'The cheeks may lift.',
    ],
    possibilities:
      'A smile can accompany happiness, friendliness, nervousness, politeness, or other experiences.',
    highlight: 'mouth',
  },
  {
    id: 'surprise',
    name: 'Raised eyebrows',
    color: '#c9b7fa',
    background: '#f0eaff',
    clues: ['The eyebrows may lift.', 'The eyes may open wider.'],
    possibilities:
      'These features can appear with surprise, curiosity, uncertainty, or other reactions.',
    highlight: 'brows',
  },
  {
    id: 'thinking',
    name: 'A thoughtful look',
    color: '#a9dfe4',
    background: '#e7f8f8',
    clues: [
      'The eyebrows may draw slightly differently.',
      'The gaze may move away from the viewer.',
    ],
    possibilities:
      'Someone might be concentrating, remembering something, feeling unsure, or simply looking elsewhere.',
    highlight: 'eyes',
  },
  {
    id: 'frown',
    name: 'A downturned mouth',
    color: '#f0b8d8',
    background: '#fcebf5',
    clues: [
      'The corners of the mouth point downward.',
      'The forehead or eyebrows may angle slightly.',
    ],
    possibilities:
      'This appearance can have many explanations. The person may be disappointed, concentrating, uncomfortable, or feeling something else.',
    highlight: 'mouth',
  },
  {
    id: 'calm',
    name: 'A calm, neutral look',
    color: '#cfe8d5',
    background: '#effaf2',
    clues: [
      'The mouth rests in a relaxed, gentle line.',
      'The eyebrows and eyes appear soft and relaxed.',
    ],
    possibilities:
      'A neutral face is very common. It does not mean someone is upset or bored — they may feel calm, comfortable, listening, or focused.',
    highlight: 'mouth',
  },
  {
    id: 'focused',
    name: 'A focused look',
    color: '#d8e2ff',
    background: '#f0f4ff',
    clues: [
      'The eyebrows move slightly closer together.',
      'The eyes narrow a little as attention deepens.',
    ],
    possibilities:
      'People often look focused when solving a problem, reading, listening carefully, or enjoying a special interest.',
    highlight: 'brows',
  },
]

type Attempt = {
  id: number
  learner_id: number
  activity_id: string
  score: number
  total_questions: number
  answers: number[]
  completed_at: string
  created_at: string
}

type AttemptHistoryResponse = {
  total: number
  attempts: Attempt[]
}

type ProgressSummary = {
  total_attempts: number
  best_score: number | null
  latest_score: number | null
  average_score: number | null
  total_questions: number
}

function FaceIllustration({
  expression,
  color,
  showHighlights = false,
}: {
  expression: string
  color: string
  showHighlights?: boolean
}) {
  const browY = expression === 'surprise' ? 43 : expression === 'focused' ? 60 : 57
  const eyeY = expression === 'surprise' ? 72 : 78
  const pupilOffsetX = expression === 'thinking' ? 3 : 0
  const pupilOffsetY = expression === 'thinking' ? -3 : 0
  const ariaMap: Record<string, string> = {
    smile: 'an upturned mouth',
    surprise: 'raised eyebrows and wide eyes',
    thinking: 'a thoughtful-looking expression with gaze shifted upward',
    frown: 'a downturned mouth and gently angled eyebrows',
    calm: 'a relaxed, neutral expression',
    focused: 'eyebrows drawn slightly together in concentration',
  }

  return (
    <svg
      viewBox="0 0 220 220"
      role="img"
      aria-label={`Illustration of a face with ${ariaMap[expression] ?? 'a facial expression'}`}
      style={{
        width: '100%',
        maxWidth: 220,
        display: 'block',
        margin: 'auto',
      }}
    >
      {/* Ears */}
      <ellipse cx="34" cy="112" rx="11" ry="16" fill={color} />
      <ellipse cx="186" cy="112" rx="11" ry="16" fill={color} />

      {/* Face base */}
      <ellipse cx="110" cy="112" rx="76" ry="84" fill={color} />
      <path
        d="M43 90 Q36 32 110 30 Q184 32 177 90 Q165 51 110 49 Q55 51 43 90"
        fill="#795b6d"
        opacity=".85"
      />

      {/* Eyebrow highlight */}
      {showHighlights && (expression === 'surprise' || expression === 'focused' || expression === 'thinking' || expression === 'frown') && (
        <rect
          x="52"
          y={browY - 14}
          width="116"
          height="24"
          rx="12"
          fill="none"
          stroke="#7b52dc"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
      )}

      {/* Eyebrows matching each expression */}
      {expression === 'thinking' ? (
        <>
          <path
            d={`M64 ${browY + 6} Q77 ${browY - 4} 89 ${browY + 8}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={`M131 ${browY - 3} Q143 ${browY - 9} 156 ${browY - 1}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : expression === 'frown' ? (
        <>
          <path
            d={`M64 ${browY + 4} Q76 ${browY - 1} 89 ${browY - 5}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={`M131 ${browY - 5} Q144 ${browY - 1} 156 ${browY + 4}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : expression === 'focused' ? (
        <>
          <path
            d={`M64 ${browY - 2} Q78 ${browY + 2} 91 ${browY + 5}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={`M129 ${browY + 5} Q142 ${browY + 2} 156 ${browY - 2}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d={`M65 ${browY} Q77 ${browY - (expression === 'surprise' ? 13 : expression === 'smile' ? 6 : 2)} 89 ${browY}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={`M131 ${browY} Q143 ${browY - (expression === 'surprise' ? 13 : expression === 'smile' ? 6 : 2)} 155 ${browY}`}
            fill="none"
            stroke="#624956"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Eye highlight */}
      {showHighlights && (expression === 'thinking' || expression === 'surprise' || expression === 'focused') && (
        <rect
          x="56"
          y={eyeY - 14}
          width="108"
          height="28"
          rx="14"
          fill="none"
          stroke="#258eae"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
      )}

      {/* Eyes */}
      <ellipse
        cx="77"
        cy={eyeY}
        rx={expression === 'surprise' ? 9 : 7.5}
        ry={expression === 'surprise' ? 12 : expression === 'focused' ? 6.5 : 8.5}
        fill="#ffffff"
        opacity={expression === 'surprise' ? 0.95 : 0.28}
      />
      <ellipse
        cx="143"
        cy={eyeY}
        rx={expression === 'surprise' ? 9 : 7.5}
        ry={expression === 'surprise' ? 12 : expression === 'focused' ? 6.5 : 8.5}
        fill="#ffffff"
        opacity={expression === 'surprise' ? 0.95 : 0.28}
      />
      <ellipse
        cx={77 + pupilOffsetX}
        cy={eyeY + pupilOffsetY}
        rx={expression === 'surprise' ? 6.5 : 6.5}
        ry={expression === 'surprise' ? 8.5 : expression === 'focused' ? 5.5 : 7.5}
        fill="#443543"
      />
      <ellipse
        cx={143 + pupilOffsetX}
        cy={eyeY + pupilOffsetY}
        rx={expression === 'surprise' ? 6.5 : 6.5}
        ry={expression === 'surprise' ? 8.5 : expression === 'focused' ? 5.5 : 7.5}
        fill="#443543"
      />
      <ellipse cx={79 + pupilOffsetX} cy={eyeY - 2.5 + pupilOffsetY} rx="2.3" ry="2.6" fill="#fff" />
      <ellipse cx={145 + pupilOffsetX} cy={eyeY - 2.5 + pupilOffsetY} rx="2.3" ry="2.6" fill="#fff" />

      {/* Gentle nose */}
      <path
        d="M110 92 Q106 105 112 108"
        fill="none"
        stroke="#8d6265"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity=".45"
      />

      {/* Cheeks */}
      <ellipse
        cx="57"
        cy={expression === 'smile' ? 106 : 112}
        rx="13"
        ry="7"
        fill="#ed9c9c"
        opacity={expression === 'smile' ? '.6' : '.42'}
      />
      <ellipse
        cx="163"
        cy={expression === 'smile' ? 106 : 112}
        rx="13"
        ry="7"
        fill="#ed9c9c"
        opacity={expression === 'smile' ? '.6' : '.42'}
      />

      {/* Mouth highlight */}
      {showHighlights && (expression === 'smile' || expression === 'frown' || expression === 'calm') && (
        <ellipse
          cx="110"
          cy="134"
          rx="42"
          ry="21"
          fill="none"
          stroke="#c95994"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
      )}

      {/* Mouths */}
      {expression === 'smile' ? (
        <path
          d="M77 125 Q110 158 143 125"
          fill="none"
          stroke="#80505b"
          strokeWidth="6"
          strokeLinecap="round"
        />
      ) : expression === 'surprise' ? (
        <ellipse cx="110" cy="135" rx="10" ry="13" fill="#80505b" />
      ) : expression === 'thinking' ? (
        <path
          d="M92 135 Q111 128 131 134"
          fill="none"
          stroke="#80505b"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      ) : expression === 'calm' ? (
        <path
          d="M89 135 Q110 139 131 135"
          fill="none"
          stroke="#80505b"
          strokeWidth="5"
          strokeLinecap="round"
        />
      ) : expression === 'focused' ? (
        <path
          d="M94 137 L126 137"
          fill="none"
          stroke="#80505b"
          strokeWidth="5"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M79 144 Q110 119 141 144"
          fill="none"
          stroke="#80505b"
          strokeWidth="6"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

function formatDate(value: string) {
  if (!value) return 'Date unavailable'

  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function ExpressionExplorer({
  onBack,
}: {
  onBack: () => void
}) {
  const [tab, setTab] = useState<'explore' | 'quiz'>('explore')
  const [selectedFace, setSelectedFace] = useState(0)
  const [showHighlights, setShowHighlights] = useState(false)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [finished, setFinished] = useState(false)
  const pageRef = useRef<HTMLElement | null>(null)

  const [saving, setSaving] = useState(false)
  const [loadingProgress, setLoadingProgress] = useState(true)
  const [saveError, setSaveError] = useState('')
  const [progressError, setProgressError] = useState('')
  const [savedAttempt, setSavedAttempt] = useState<Attempt | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [summary, setSummary] = useState<ProgressSummary | null>(null)

  const face = expressions[selectedFace]
  const question = questions[questionIndex]
  const hasAnswered = answers[questionIndex] !== undefined

  useEffect(() => {
    let cancelled = false

    async function loadProgress() {
      setLoadingProgress(true)
      setProgressError('')

      try {
        const [historyResponse, summaryResponse] = await Promise.all([
          authenticatedFetch('/expression-progress/'),
          authenticatedFetch('/expression-progress/summary'),
        ])

        if (!historyResponse.ok) {
          throw new Error(
            `Could not load quiz history (${historyResponse.status}).`,
          )
        }

        if (!summaryResponse.ok) {
          throw new Error(
            `Could not load progress summary (${summaryResponse.status}).`,
          )
        }

        const historyData =
          (await historyResponse.json()) as AttemptHistoryResponse
        const summaryData =
          (await summaryResponse.json()) as ProgressSummary

        if (!cancelled) {
          setAttempts(historyData.attempts ?? [])
          setSummary(summaryData)
        }
      } catch (error) {
        if (!cancelled) {
          setProgressError(
            error instanceof Error
              ? error.message
              : 'Unable to load your quiz progress.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoadingProgress(false)
        }
      }
    }

    loadProgress()

    return () => {
      cancelled = true
    }
  }, [])

  const localScore = questions.filter(
    (item, index) => answers[index] === item.correct,
  ).length

  function scrollToTop() {
    const overlay = pageRef.current?.closest('.expression-overlay')
    if (overlay) {
      overlay.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  function startQuiz() {
    setTab('quiz')
    setQuestionIndex(0)
    setAnswers({})
    setFinished(false)
    setSavedAttempt(null)
    setSaveError('')
    scrollToTop()
  }

  function chooseAnswer(answerIndex: number) {
    if (hasAnswered || saving) return

    setAnswers((current) => ({
      ...current,
      [questionIndex]: answerIndex,
    }))
  }

  function nextQuestion() {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((current) => current + 1)
    }
  }

  async function submitQuiz() {
    if (saving || savedAttempt) return

    const orderedAnswers = questions.map((_, index) => answers[index])

    if (orderedAnswers.some((answer) => answer === undefined)) {
      setSaveError('Please answer all questions before submitting.')
      return
    }

    setSaving(true)
    setSaveError('')

    try {
      const response = await authenticatedFetch(
        '/expression-progress/attempts',
        {
          method: 'POST',
          body: JSON.stringify({
            activity_id: 'expression-basics-v1',
            answers: orderedAnswers,
          }),
        },
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        const detail =
          typeof errorData?.detail === 'string'
            ? errorData.detail
            : `Could not save your result (${response.status}).`

        throw new Error(detail)
      }

      const attempt = (await response.json()) as Attempt
      setSavedAttempt(attempt)
      setFinished(true)

      // Refresh the learner's history and summary after saving.
      const [historyResponse, summaryResponse] = await Promise.all([
        authenticatedFetch('/expression-progress/'),
        authenticatedFetch('/expression-progress/summary'),
      ])

      if (historyResponse.ok) {
        const historyData =
          (await historyResponse.json()) as AttemptHistoryResponse
        setAttempts(historyData.attempts ?? [])
      }

      if (summaryResponse.ok) {
        const summaryData =
          (await summaryResponse.json()) as ProgressSummary
        setSummary(summaryData)
      }
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while saving your result.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="expression-page" ref={pageRef}>
      <header className="expression-header">
        <button className="expression-back" onClick={onBack}>
          <ArrowLeft size={17} /> Back to my world
        </button>
        <span className="expression-badge">
          <Sparkles size={15} /> LEARN AT YOUR PACE
        </span>
      </header>

      <section className="expression-intro">
        <span className="expression-kicker">
          YOUR FIRST LEARNING ADVENTURE
        </span>
        <h1>
          Expression <span>Explorer</span>
        </h1>
        <p>
          Notice facial features, explore different possibilities, and choose
          what you would like to learn. There are no trick questions.
        </p>
      </section>

      <div
        className="expression-tabs"
        role="tablist"
        aria-label="Learning activities"
      >
        <button
          id="tab-explore"
          role="tab"
          aria-selected={tab === 'explore'}
          aria-controls="panel-explore"
          className={
            tab === 'explore' ? 'expression-tab active' : 'expression-tab'
          }
          onClick={() => setTab('explore')}
        >
          <Heart size={17} /> Explore expressions
        </button>

        <button
          id="tab-quiz"
          role="tab"
          aria-selected={tab === 'quiz'}
          aria-controls="panel-quiz"
          className={
            tab === 'quiz' ? 'expression-tab active' : 'expression-tab'
          }
          onClick={() => setTab('quiz')}
        >
          <CheckCircle2 size={17} /> Practice quiz
        </button>
      </div>

      {tab === 'explore' && (
        <section
          id="panel-explore"
          role="tabpanel"
          aria-labelledby="tab-explore"
          className="expression-content"
        >
          <div className="expression-picker">
            <h2>Choose a face to explore</h2>
            <p>You can revisit any card whenever you like.</p>

            <div className="expression-card-grid">
              {expressions.map((item, index) => (
                <button
                  key={item.id}
                  className={
                    selectedFace === index
                      ? 'face-card selected'
                      : 'face-card'
                  }
                  onClick={() => setSelectedFace(index)}
                  aria-pressed={selectedFace === index}
                  style={{ '--face-bg': item.background } as React.CSSProperties}
                >
                  <FaceIllustration
                    expression={item.id}
                    color={item.color}
                  />
                  <strong>{item.name}</strong>
                  <span>
                    {selectedFace === index
                      ? 'Currently exploring'
                      : 'Explore this face'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <article
            className="face-detail"
            style={{ '--face-bg': face.background } as React.CSSProperties}
          >
            <div className="face-detail-art">
              <FaceIllustration
                expression={face.id}
                color={face.color}
                showHighlights={showHighlights}
              />
              <button
                type="button"
                className={`highlight-toggle ${showHighlights ? 'active' : ''}`}
                onClick={() => setShowHighlights((value) => !value)}
                aria-pressed={showHighlights}
              >
                <Eye size={15} />
                {showHighlights ? 'Hide feature highlights' : 'Highlight facial clues'}
              </button>
            </div>

            <div className="face-detail-copy">
              <span className="expression-kicker">LET'S NOTICE</span>
              <h2>{face.name}</h2>
              <p>Here are some visible features you might notice:</p>

              <ul>
                {face.clues.map((clue) => (
                  <li key={clue}>{clue}</li>
                ))}
              </ul>

              <div className="possibility-note">
                <Sparkles size={19} />
                <div>
                  <strong>Many possibilities</strong>
                  <p>{face.possibilities}</p>
                </div>
              </div>

              <button
                className="expression-primary"
                onClick={startQuiz}
              >
                Try a practice quiz <ArrowRight size={17} />
              </button>
            </div>
          </article>
        </section>
      )}

      {tab === 'quiz' && (
        <section
          id="panel-quiz"
          role="tabpanel"
          aria-labelledby="tab-quiz"
          className="quiz-panel"
        >
          {!finished ? (
            <>
              <div className="quiz-progress">
                <span>
                  Question {questionIndex + 1} of {questions.length}
                </span>
                <div className="quiz-progress-track">
                  <div
                    style={{
                      width: `${
                        ((questionIndex + 1) / questions.length) * 100
                      }%`,
                    }}
                  />
                </div>
              </div>

              <h2>{question.question}</h2>
              <p className="quiz-guidance">
                Choose the answer that feels most appropriate to you.
              </p>

              <div className="quiz-answers">
                {question.answers.map((answer, index) => {
                  const isChosen = answers[questionIndex] === index
                  const isCorrect = index === question.correct

                  return (
                    <button
                      key={answer}
                      className={[
                        'quiz-answer',
                        isChosen ? 'chosen' : '',
                        hasAnswered && isCorrect ? 'correct' : '',
                      ].join(' ')}
                      onClick={() => chooseAnswer(index)}
                      disabled={hasAnswered || saving}
                    >
                      <span className="answer-letter">
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span>{answer}</span>
                      {hasAnswered && isCorrect && (
                        <CheckCircle2 size={19} />
                      )}
                    </button>
                  )
                })}
              </div>

              {hasAnswered && (() => {
                const matched = answers[questionIndex] === question.correct
                return (
                  <div
                    className={`quiz-feedback ${matched ? '' : 'quiz-feedback-alt'}`}
                    role="status"
                    aria-live="polite"
                  >
                    <Sparkles size={19} />
                    <p>
                      {matched
                        ? question.explanation
                        : `Good pause to think about. ${question.explanation}`}
                    </p>
                  </div>
                )
              })()}

              {hasAnswered && questionIndex < questions.length - 1 && (
                <button
                  className="expression-primary"
                  onClick={nextQuestion}
                >
                  Next question <ArrowRight size={17} />
                </button>
              )}

              {hasAnswered && questionIndex === questions.length - 1 && (
                <button
                  className="expression-primary"
                  onClick={submitQuiz}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className="expression-spin" />
                      Saving your result...
                    </>
                  ) : (
                    <>
                      See my results <ArrowRight size={17} />
                    </>
                  )}
                </button>
              )}

              {saveError && (
                <p role="alert" className="expression-api-error">
                  {saveError}
                </p>
              )}
            </>
          ) : (
            <div className="quiz-results">
              <div className="results-icon">
                <Sparkles size={30} />
              </div>

              <span className="expression-kicker">
                PRACTICE COMPLETE
              </span>

              <h2>You explored something new!</h2>

              <p className="results-score">
                {savedAttempt
                  ? `${savedAttempt.score} of ${savedAttempt.total_questions} answers matched our suggested answers.`
                  : `${localScore} of ${questions.length} answers matched our suggested answers.`}
              </p>

              <p>
                This score reflects this practice activity, not your ability
                to understand people. Learning takes time, and different
                interpretations can be reasonable.
              </p>

              {savedAttempt && (
                <p className="expression-save-confirmation" role="status">
                  <CheckCircle2 size={17} />
                  Your result has been saved to your learning progress.
                </p>
              )}

              <div className="results-actions">
                <button
                  className="expression-primary"
                  onClick={startQuiz}
                >
                  <RotateCcw size={17} /> Try again
                </button>

                <button
                  className="expression-secondary"
                  onClick={() => setTab('explore')}
                >
                  Explore the faces
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <section
        className="expression-progress-section"
        aria-label="Your expression quiz progress"
      >
        <div className="expression-progress-heading">
          <div>
            <span className="expression-kicker">YOUR LEARNING JOURNEY</span>
            <h2>
              <Trophy size={21} /> Your quiz progress
            </h2>
          </div>
          <span className="expression-history-count">
            {summary?.total_attempts ?? attempts.length} attempts
          </span>
        </div>

        {loadingProgress ? (
          <p className="expression-progress-message">
            <LoaderCircle size={17} className="expression-spin" />
            Loading your progress...
          </p>
        ) : progressError ? (
          <p className="expression-api-error" role="alert">
            {progressError}
          </p>
        ) : (
          <>
            <div className="expression-stats-grid">
              <div className="expression-stat-card">
                <span>Total attempts</span>
                <strong>{summary?.total_attempts ?? 0}</strong>
              </div>
              <div className="expression-stat-card">
                <span>Best score</span>
                <strong>
                  {summary && summary.total_attempts > 0 && summary.best_score !== null
                    ? `${summary.best_score}/${summary.total_questions}`
                    : '—'}
                </strong>
              </div>
              <div className="expression-stat-card">
                <span>Latest score</span>
                <strong>
                  {summary && summary.total_attempts > 0 && summary.latest_score !== null
                    ? `${summary.latest_score}/${summary.total_questions}`
                    : '—'}
                </strong>
              </div>
              <div className="expression-stat-card">
                <span>Average score</span>
                <strong>
                  {summary && summary.total_attempts > 0 && summary.average_score !== null
                    ? Number(summary.average_score).toFixed(1)
                    : '—'}
                </strong>
              </div>
            </div>

            <div className="expression-history">
              <h3>
                <History size={18} /> Previous attempts
              </h3>

              {attempts.length === 0 ? (
                <p className="expression-progress-message">
                  Your completed quizzes will appear here. Try your first
                  practice quiz whenever you are ready.
                </p>
              ) : (
                <div className="expression-history-list">
                  {attempts.map((attempt) => (
                    <div
                      className="expression-history-item"
                      key={attempt.id}
                    >
                      <div>
                        <strong>Expression Explorer</strong>
                        <span>{formatDate(attempt.completed_at)}</span>
                      </div>
                      <strong className="expression-history-score">
                        {attempt.score}/{attempt.total_questions}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <footer className="expression-footer">
        <Heart size={16} />
        You can pause, revisit a card, or leave whenever you want.
      </footer>
    </main>
  )
}
