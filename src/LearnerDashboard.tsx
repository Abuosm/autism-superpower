import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { authenticatedFetch } from './auth/AuthContext'
import './LearnerDashboard.css'

type Lesson = {
  id: number
  title: string
  slug: string
  duration_minutes: number
}

type LessonProgress = {
  id: number
  learner_id: number
  lesson_id: number
  is_completed: boolean
  is_bookmarked: boolean
  completed_at: string | null
  created_at: string
  updated_at: string
}

type SocialProgress = {
  id: number
  learner_id: number
  scenario_id: string
  selected_choice_id: string | null
  is_completed: boolean
  is_bookmarked: boolean
  completed_at: string | null
  created_at: string
  updated_at: string
}

type ExpressionAttempt = {
  id: number
  learner_id: number
  activity_id: string
  score: number
  total_questions: number
  answers: number[]
  completed_at: string
  created_at: string
}

type ExpressionSummary = {
  total_attempts: number
  best_score: number
  latest_score: number
  average_score: number
  total_questions: number
}

type ApiList<T> = {
  total: number
  progress?: T[]
  attempts?: T[]
}

type DashboardData = {
  lessons: Lesson[]
  lessonProgress: LessonProgress[]
  socialProgress: SocialProgress[]
  expressionAttempts: ExpressionAttempt[]
  expressionSummary: ExpressionSummary
}

const scenarioTitles: Record<string, string> = {
  'class-question': 'You have a question',
  'class-noise': 'The classroom feels noisy',
  'class-group': 'A group activity begins',
  'cafe-order': 'You want to order a drink',
  'cafe-menu': 'You are unsure about an ingredient',
  'cafe-wait': 'The café is busy',
  'park-play': 'People are playing a game',
  'park-space': 'Someone stands too close',
  'park-break': 'You need a quiet moment',
  'shop-item': 'You cannot find an item',
  'shop-change': 'Your preferred item is unavailable',
  'shop-queue': 'The queue is moving slowly',
}

function formatDate(value: string | null): string {
  if (!value) return 'Not completed yet'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json()
      if (typeof body.detail === 'string') message = body.detail
      else if (Array.isArray(body.detail)) {
        message = body.detail.map((item: { msg?: string }) => item.msg ?? 'Invalid request').join(', ')
      }
    } catch {
      // Keep the fallback message.
    }
    throw new Error(message)
  }
  return response.json() as Promise<T>
}

const emptySummary: ExpressionSummary = {
  total_attempts: 0,
  best_score: 0,
  latest_score: 0,
  average_score: 0,
  total_questions: 0,
}

export default function LearnerDashboard({
  onBack,
  onOpenModule,
}: {
  onBack: () => void
  onOpenModule: (moduleId: string) => void
}) {
  const [data, setData] = useState<DashboardData>({
    lessons: [],
    lessonProgress: [],
    socialProgress: [],
    expressionAttempts: [],
    expressionSummary: emptySummary,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadDashboard() {
      setLoading(true)
      setError('')

      try {
        const [lessonResponse, lessonProgressResponse, socialResponse, attemptsResponse, summaryResponse] =
          await Promise.all([
            authenticatedFetch('/learning/lessons', { signal: controller.signal }),
            authenticatedFetch('/learner-progress/', { signal: controller.signal }),
            authenticatedFetch('/social-progress/', { signal: controller.signal }),
            authenticatedFetch('/expression-progress/', { signal: controller.signal }),
            authenticatedFetch('/expression-progress/summary', { signal: controller.signal }),
          ])

        const [lessonData, lessonProgressData, socialData, attemptsData, summaryData] =
          await Promise.all([
            readResponse<{ total: number; lessons: Lesson[] }>(lessonResponse),
            readResponse<ApiList<LessonProgress>>(lessonProgressResponse),
            readResponse<ApiList<SocialProgress>>(socialResponse),
            readResponse<ApiList<ExpressionAttempt>>(attemptsResponse),
            readResponse<ExpressionSummary>(summaryResponse),
          ])

        setData({
          lessons: lessonData.lessons ?? [],
          lessonProgress: lessonProgressData.progress ?? [],
          socialProgress: socialData.progress ?? [],
          expressionAttempts: attemptsData.attempts ?? [],
          expressionSummary: summaryData,
        })
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === 'AbortError') return
        setError(loadError instanceof Error ? loadError.message : 'Unable to load your dashboard.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadDashboard()
    return () => controller.abort()
  }, [refreshKey])

  const lessonById = useMemo(
    () => new Map(data.lessons.map((lesson) => [lesson.id, lesson])),
    [data.lessons],
  )

  const completedLessons = data.lessonProgress.filter((item) => item.is_completed)
  const bookmarkedLessons = data.lessonProgress.filter((item) => item.is_bookmarked)
  const completedScenarios = data.socialProgress.filter((item) => item.is_completed)
  const bookmarkedScenarios = data.socialProgress.filter((item) => item.is_bookmarked)
  const latestAttempt = data.expressionAttempts[0]
  const totalLessonCount = data.lessons.length
  const completionText = totalLessonCount
    ? `${completedLessons.length} of ${totalLessonCount} lessons explored`
    : `${completedLessons.length} lessons completed`

  return (
    <main className="learner-dashboard">
      <div className="learner-dashboard__ambient learner-dashboard__ambient--one" />
      <div className="learner-dashboard__ambient learner-dashboard__ambient--two" />

      <header className="learner-dashboard__topbar">
        <button className="learner-dashboard__back" onClick={onBack}>
          <ArrowLeft size={18} /> Back to your world
        </button>
        <button
          className="learner-dashboard__refresh"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
          aria-label="Refresh dashboard"
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </header>

      <section className="learner-dashboard__hero">
        <div>
          <span className="learner-dashboard__eyebrow"><Sparkles size={15} /> YOUR PERSONAL SPACE</span>
          <h1>Your learning <span>journey.</span></h1>
          <p>
            A gentle overview of what you have explored. There is no race and
            no perfect pace — take things one step at a time.
          </p>
        </div>
        <div className="learner-dashboard__hero-art" aria-hidden="true">
          <div className="learner-dashboard__hero-orbit learner-dashboard__hero-orbit--outer" />
          <div className="learner-dashboard__hero-orbit learner-dashboard__hero-orbit--inner" />
          <div className="learner-dashboard__hero-star"><Sparkles size={35} /></div>
        </div>
      </section>

      {loading && (
        <div className="learner-dashboard__notice">
          <span className="learner-dashboard__spinner" />
          Gathering your learning activity…
        </div>
      )}

      {!loading && error && (
        <div className="learner-dashboard__error" role="alert">
          <strong>We could not load your dashboard.</strong>
          <span>{error}</span>
          <button onClick={() => setRefreshKey((value) => value + 1)}>Try again</button>
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="learner-dashboard__stats" aria-label="Learning overview">
            <article className="learner-dashboard__stat learner-dashboard__stat--purple">
              <span className="learner-dashboard__stat-icon"><BookOpen size={21} /></span>
              <strong>{completedLessons.length}</strong>
              <span>Lessons completed</span>
              <small>{completionText}</small>
            </article>
            <article className="learner-dashboard__stat learner-dashboard__stat--mint">
              <span className="learner-dashboard__stat-icon"><CheckCircle2 size={21} /></span>
              <strong>{completedScenarios.length}</strong>
              <span>Practice scenarios explored</span>
              <small>{bookmarkedScenarios.length} saved for later</small>
            </article>
            <article className="learner-dashboard__stat learner-dashboard__stat--peach">
              <span className="learner-dashboard__stat-icon"><GraduationCap size={21} /></span>
              <strong>{data.expressionSummary.total_attempts}</strong>
              <span>Expression quiz attempts</span>
              <small>
                {data.expressionSummary.total_attempts
                  ? `Latest: ${data.expressionSummary.latest_score}/${latestAttempt?.total_questions ?? 3}`
                  : 'Try an expression activity whenever you like'}
              </small>
            </article>
          </section>

          <section className="learner-dashboard__section">
            <div className="learner-dashboard__section-heading">
              <div>
                <span className="learner-dashboard__eyebrow">YOUR ACTIVITY</span>
                <h2>Learning Library</h2>
                <p>Your completed lessons and the ideas you saved.</p>
              </div>
              <button className="learner-dashboard__text-link" onClick={() => onOpenModule('library')}>
                Open library <ArrowRight size={16} />
              </button>
            </div>

            <div className="learner-dashboard__content-grid">
              <article className="learner-dashboard__panel">
                <h3><CheckCircle2 size={18} /> Completed lessons</h3>
                {completedLessons.length ? (
                  <ul className="learner-dashboard__activity-list">
                    {completedLessons.map((item) => {
                      const lesson = lessonById.get(item.lesson_id)
                      return (
                        <li key={item.id}>
                          <span className="learner-dashboard__list-icon"><BookOpen size={16} /></span>
                          <span className="learner-dashboard__activity-copy">
                            <strong>{lesson?.title ?? `Lesson #${item.lesson_id}`}</strong>
                            <small>Completed {formatDate(item.completed_at)}</small>
                          </span>
                          <CheckCircle2 className="learner-dashboard__done-icon" size={18} />
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="learner-dashboard__empty">Your completed lessons will appear here when you choose to finish one.</p>
                )}
              </article>

              <article className="learner-dashboard__panel">
                <h3><Bookmark size={18} /> Saved lessons</h3>
                {bookmarkedLessons.length ? (
                  <ul className="learner-dashboard__activity-list">
                    {bookmarkedLessons.map((item) => {
                      const lesson = lessonById.get(item.lesson_id)
                      return (
                        <li key={item.id}>
                          <span className="learner-dashboard__list-icon"><Bookmark size={16} /></span>
                          <span className="learner-dashboard__activity-copy">
                            <strong>{lesson?.title ?? `Lesson #${item.lesson_id}`}</strong>
                            <small>{lesson?.duration_minutes ? `${lesson.duration_minutes} min` : 'Saved for later'}</small>
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="learner-dashboard__empty">Bookmark a lesson to keep it close for another day.</p>
                )}
              </article>
            </div>
          </section>

          <section className="learner-dashboard__section">
            <div className="learner-dashboard__section-heading">
              <div>
                <span className="learner-dashboard__eyebrow">EVERYDAY EXPLORATION</span>
                <h2>Social Practice Town</h2>
                <p>Scenarios you have tried and moments you want to revisit.</p>
              </div>
              <button className="learner-dashboard__text-link" onClick={() => onOpenModule('practice')}>
                Visit the town <ArrowRight size={16} />
              </button>
            </div>

            <div className="learner-dashboard__content-grid">
              <article className="learner-dashboard__panel">
                <h3><CheckCircle2 size={18} /> Explored scenarios</h3>
                {completedScenarios.length ? (
                  <ul className="learner-dashboard__activity-list">
                    {completedScenarios.map((item) => (
                      <li key={item.id}>
                        <span className="learner-dashboard__list-icon"><Sparkles size={16} /></span>
                        <span className="learner-dashboard__activity-copy">
                          <strong>{scenarioTitles[item.scenario_id] ?? item.scenario_id}</strong>
                          <small>Completed {formatDate(item.completed_at)}</small>
                        </span>
                        <CheckCircle2 className="learner-dashboard__done-icon" size={18} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="learner-dashboard__empty">When you complete a scenario, it will be listed here. You can explore in any order.</p>
                )}
              </article>

              <article className="learner-dashboard__panel">
                <h3><Bookmark size={18} /> Saved scenarios</h3>
                {bookmarkedScenarios.length ? (
                  <ul className="learner-dashboard__activity-list">
                    {bookmarkedScenarios.map((item) => (
                      <li key={item.id}>
                        <span className="learner-dashboard__list-icon"><Bookmark size={16} /></span>
                        <span className="learner-dashboard__activity-copy">
                          <strong>{scenarioTitles[item.scenario_id] ?? item.scenario_id}</strong>
                          <small>Saved to revisit</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="learner-dashboard__empty">Save a scenario whenever you want to return to it later.</p>
                )}
              </article>
            </div>
          </section>

          <section className="learner-dashboard__section">
            <div className="learner-dashboard__section-heading">
              <div>
                <span className="learner-dashboard__eyebrow">CURIOUS MINDS</span>
                <h2>Expression Explorer</h2>
                <p>Quiz activity is a chance to explore visible features — not to guess what someone feels.</p>
              </div>
              <button className="learner-dashboard__text-link" onClick={() => onOpenModule('expressions')}>
                Explore expressions <ArrowRight size={16} />
              </button>
            </div>

            <div className="learner-dashboard__quiz-card">
              <div className="learner-dashboard__quiz-icon"><Trophy size={25} /></div>
              <div className="learner-dashboard__quiz-main">
                <h3>Your quiz snapshot</h3>
                {data.expressionSummary.total_attempts ? (
                  <p>
                    You have tried the activity {data.expressionSummary.total_attempts} time{data.expressionSummary.total_attempts === 1 ? '' : 's'}.
                    Your latest result was {data.expressionSummary.latest_score}/3 and your best was {data.expressionSummary.best_score}/3.
                  </p>
                ) : (
                  <p>No attempts yet. You can try the activity whenever you feel ready.</p>
                )}
                {latestAttempt && (
                  <small>Most recent attempt: {formatDate(latestAttempt.completed_at)}</small>
                )}
              </div>
              <div className="learner-dashboard__quiz-metrics">
                <span><strong>{data.expressionSummary.total_attempts ? data.expressionSummary.best_score : '—'}</strong>Best score</span>
                <span><strong>{data.expressionSummary.total_attempts ? data.expressionSummary.average_score.toFixed(1) : '—'}</strong>Average</span>
              </div>
            </div>
          </section>

          <section className="learner-dashboard__closing">
            <div className="learner-dashboard__closing-icon"><Clock3 size={22} /></div>
            <div>
              <strong>Your pace is the right pace.</strong>
              <p>There are no streaks, rankings, deadlines, or required targets here. Your dashboard is simply a place to see what you have explored.</p>
            </div>
          </section>
        </>
      )}

      <footer className="learner-dashboard__footer">
        <span>YOUR WORLD. YOUR PACE.</span>
        <button onClick={onBack}>Return to your world <ArrowRight size={15} /></button>
      </footer>
    </main>
  )
}
