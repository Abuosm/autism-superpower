
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  MessageCircleHeart,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react'
import { API_BASE_URL, authenticatedFetch, useAuth } from './auth/authClient'
import './LearningLibrary.css'

type LessonSection = {
  heading: string
  body: string
}

type LessonCategory = {
  id: number
  name: string
  slug: string
}

type Lesson = {
  id: number
  slug: string
  title: string
  category: LessonCategory
  duration_minutes: number
  color: string
  summary: string
  sections: LessonSection[]
  activity: string
  sort_order: number
}

type LessonListResponse = {
  total: number
  lessons: Lesson[]
}

type Category = {
  id: number
  name: string
  slug: string
  description: string | null
  sort_order: number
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

type LessonProgressListResponse = {
  total: number
  progress: LessonProgress[]
}

type ProgressUpdate = {
  is_completed?: boolean
  is_bookmarked?: boolean
}

async function fetchApi<T>(
  endpoint: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  })

  if (!response.ok) {
    throw await createApiError(response)
  }

  return response.json() as Promise<T>
}

async function createApiError(response: Response): Promise<Error> {
  let message = `Request failed (${response.status})`

  try {
    const errorData = await response.json()

    if (typeof errorData.detail === 'string') {
      message = errorData.detail
    } else if (Array.isArray(errorData.detail)) {
      message = errorData.detail
        .map((item: { msg?: string }) => item.msg ?? 'Invalid request')
        .join(', ')
    }
  } catch {
    // Keep the default message.
  }

  return new Error(message)
}

async function fetchProgressApi<T>(
  endpoint: string,
  method: 'GET' | 'PUT',
  body?: ProgressUpdate,
  signal?: AbortSignal,
): Promise<T> {
  const response = await authenticatedFetch(endpoint, {
    method,
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal,
  })

  if (!response.ok) {
    throw await createApiError(response)
  }

  return response.json() as Promise<T>
}

function formatDuration(minutes: number): string {
  return `${minutes} min`
}

export default function LearningLibrary({
  onBack,
}: {
  onBack: () => void
}) {
  const { token } = useAuth()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All lessons')
  const [showBookmarks, setShowBookmarks] = useState(false)

  const [categories, setCategories] = useState<Category[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [totalLessons, setTotalLessons] = useState(0)

  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null)

  // These IDs come from the learner's MySQL progress records.
  const [completed, setCompleted] = useState<number[]>([])
  const [bookmarks, setBookmarks] = useState<number[]>([])

  const [loadingCategories, setLoadingCategories] = useState(true)
  const [loadingLessons, setLoadingLessons] = useState(true)
  const [loadingAllLessons, setLoadingAllLessons] = useState(true)
  const [loadingProgress, setLoadingProgress] = useState(true)
  const [loadingLessonDetails, setLoadingLessonDetails] = useState(false)

  const [savingProgress, setSavingProgress] = useState(false)
  const [error, setError] = useState('')
  const [progressError, setProgressError] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const pageRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function scrollOverlayToTop() {
    const overlay = pageRef.current?.closest('.library-overlay')
    if (overlay) {
      overlay.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  function stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
  }

  function toggleReadLesson(lesson: Lesson) {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return
    }

    if (isSpeaking) {
      stopSpeech()
      return
    }

    const text = [
      lesson.title,
      lesson.summary,
      ...lesson.sections.map((s) => `${s.heading}. ${s.body}`),
      `Try it your way. ${lesson.activity}`,
    ].join('. ')

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.88
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  // Load categories.
  useEffect(() => {
    const controller = new AbortController()

    async function loadCategories() {
      try {
        setLoadingCategories(true)

        const data = await fetchApi<Category[]>(
          '/learning/categories',
          controller.signal,
        )

        setCategories(data)
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCategories(false)
        }
      }
    }

    loadCategories()

    return () => controller.abort()
  }, [])

  // Load every published lesson.
  // This list is used for the overall progress calculation and ID mapping.
  useEffect(() => {
    const controller = new AbortController()

    async function loadAllLessons() {
      try {
        setLoadingAllLessons(true)

        const data = await fetchApi<LessonListResponse>(
          '/learning/lessons',
          controller.signal,
        )

        setTotalLessons(data.total)
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingAllLessons(false)
        }
      }
    }

    loadAllLessons()

    return () => controller.abort()
  }, [])

  // Load the visible lessons whenever search or category changes.
  useEffect(() => {
    const controller = new AbortController()

    async function loadLessons() {
      try {
        setLoadingLessons(true)
        setError('')

        const params = new URLSearchParams()

        if (category !== 'All lessons') {
          params.set('category', category)
        }

        if (search.trim()) {
          params.set('search', search.trim())
        }

        const query = params.toString()
        const endpoint = query
          ? `/learning/lessons?${query}`
          : '/learning/lessons'

        const data = await fetchApi<LessonListResponse>(
          endpoint,
          controller.signal,
        )

        setLessons(data.lessons)
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message)
          setLessons([])
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingLessons(false)
        }
      }
    }

    loadLessons()

    return () => controller.abort()
  }, [category, search])

  // Load the current learner's progress from MySQL.
  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()
    async function loadProgress() {
      try {
        setLoadingProgress(true)
        setProgressError('')

        const data = await fetchProgressApi<LessonProgressListResponse>(
          '/learner-progress/',
          'GET',
          undefined,
          controller.signal,
        )

        setCompleted(
          data.progress
            .filter((item) => item.is_completed)
            .map((item) => item.lesson_id),
        )

        setBookmarks(
          data.progress
            .filter((item) => item.is_bookmarked)
            .map((item) => item.lesson_id),
        )
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setProgressError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProgress(false)
        }
      }
    }

    void loadProgress()

    return () => controller.abort()
  }, [token])

  const effectiveCompleted = useMemo(
    () => (token ? completed : []),
    [token, completed],
  )
  const effectiveBookmarks = useMemo(
    () => (token ? bookmarks : []),
    [token, bookmarks],
  )
  const effectiveLoadingProgress = token ? loadingProgress : false

  const filteredLessons = useMemo(() => {
    if (!showBookmarks) {
      return lessons
    }

    return lessons.filter((lesson) =>
      effectiveBookmarks.includes(lesson.id),
    )
  }, [lessons, showBookmarks, effectiveBookmarks])

  const completedCount = effectiveCompleted.length

  const progress = totalLessons > 0
    ? Math.min(100, Math.round((completedCount / totalLessons) * 100))
    : 0

  // Save a bookmark or completion change to the backend.
  async function updateLessonProgress(
    lesson: Lesson,
    update: ProgressUpdate,
  ) {
    if (!token || savingProgress) {
      return
    }

    setSavingProgress(true)
    setProgressError('')

    try {
      const result = await fetchProgressApi<LessonProgress>(
        `/learner-progress/${lesson.id}`,
        'PUT',
        update,
      )

      // Update the UI only after the backend confirms the change.
      setCompleted((current) => {
        if (update.is_completed === undefined) {
          return current
        }

        if (result.is_completed) {
          return current.includes(lesson.id)
            ? current
            : [...current, lesson.id]
        }

        return current.filter((id) => id !== lesson.id)
      })

      setBookmarks((current) => {
        if (update.is_bookmarked === undefined) {
          return current
        }

        if (result.is_bookmarked) {
          return current.includes(lesson.id)
            ? current
            : [...current, lesson.id]
        }

        return current.filter((id) => id !== lesson.id)
      })
    } catch (err) {
      if (err instanceof Error) {
        setProgressError(err.message)
      }
    } finally {
      setSavingProgress(false)
    }
  }

  function toggleBookmark(lesson: Lesson) {
    const currentlyBookmarked = bookmarks.includes(lesson.id)

    void updateLessonProgress(lesson, {
      is_bookmarked: !currentlyBookmarked,
    })
  }

  function toggleCompleted(lesson: Lesson) {
    const currentlyCompleted = completed.includes(lesson.id)

    void updateLessonProgress(lesson, {
      is_completed: !currentlyCompleted,
    })
  }

  async function openLesson(slug: string) {
    stopSpeech()
    setLoadingLessonDetails(true)
    setError('')
    setActiveLesson(null)
    scrollOverlayToTop()

    try {
      const lesson = await fetchApi<Lesson>(
        `/learning/lessons/${encodeURIComponent(slug)}`,
      )

      setActiveLesson(lesson)
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      }
    } finally {
      setLoadingLessonDetails(false)
    }
  }

  async function openNextLesson() {
    if (lessons.length === 0 || !activeLesson) {
      return
    }

    const currentIndex = lessons.findIndex(
      (lesson) => lesson.slug === activeLesson.slug,
    )

    const nextIndex = (currentIndex + 1) % lessons.length
    await openLesson(lessons[nextIndex].slug)
  }

  function showAllLessons() {
    setSearch('')
    setCategory('All lessons')
    setShowBookmarks(false)
  }

  function isCompleted(lesson: Lesson): boolean {
    return effectiveCompleted.includes(lesson.id)
  }

  function isBookmarked(lesson: Lesson): boolean {
    return effectiveBookmarks.includes(lesson.id)
  }

  const isProgressReady = !effectiveLoadingProgress && !loadingAllLessons

  return (
    <main className="library-page" ref={pageRef}>
      <header className="library-header">
        <button className="library-back" onClick={onBack}>
          <ArrowLeft size={17} /> Back to my world
        </button>

        <span className="library-badge">
          <Sparkles size={15} /> YOUR PERSONAL LEARNING SPACE
        </span>
      </header>

      {error && (
        <div className="library-empty" role="alert">
          <h3>Unable to load learning content</h3>
          <p>{error}</p>
          <p>
            Check that your FastAPI backend is running and try again.
          </p>
          <button
            className="library-secondary"
            onClick={() => setError('')}
          >
            Close message
          </button>
        </div>
      )}

      {progressError && (
        <div className="library-empty" role="alert">
          <h3>Unable to save or load your progress</h3>
          <p>{progressError}</p>
          <p>
            Your lesson content is still available. Please check your
            connection and try again.
          </p>
          <button
            className="library-secondary"
            onClick={() => setProgressError('')}
          >
            Close message
          </button>
        </div>
      )}

      {loadingLessonDetails && (
        <div className="library-empty" role="status">
          <p>Loading lesson...</p>
        </div>
      )}

      {activeLesson ? (
        <article className="lesson-reader">
          <button
            className="library-back"
            onClick={() => {
              stopSpeech()
              setActiveLesson(null)
              scrollOverlayToTop()
            }}
          >
            <ArrowLeft size={17} /> All lessons
          </button>

          <div
            className="lesson-art lesson-art-large"
            style={{
              '--lesson-color': activeLesson.color,
            } as CSSProperties}
          >
            <BookIcon categorySlug={activeLesson.category.slug} />
          </div>

          <div className="library-kicker">
            {activeLesson.category.name}
          </div>

          <h1>{activeLesson.title}</h1>

          <p className="lesson-summary">
            {activeLesson.summary}
          </p>

          <div className="lesson-meta">
            <span>
              <Clock3 size={15} />
              {formatDuration(activeLesson.duration_minutes)}
            </span>

            {isCompleted(activeLesson) && (
              <span className="lesson-completed">
                <CheckCircle2 size={16} /> Completed
              </span>
            )}
          </div>

          <div className="lesson-sections">
            {activeLesson.sections.map((section, index) => (
              <section
                key={`${activeLesson.slug}-${section.heading}`}
                className="lesson-section"
              >
                <span className="lesson-step">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <div>
                  <h2>{section.heading}</h2>
                  <p>{section.body}</p>
                </div>
              </section>
            ))}
          </div>

          <aside className="lesson-activity">
            <Sparkles size={21} />

            <div>
              <h2>Try it your way</h2>
              <p>{activeLesson.activity}</p>
              <p className="activity-note">
                This is optional. You can skip it or return whenever you like.
              </p>
            </div>
          </aside>

          <div className="lesson-reader-actions">
            <button
              className="library-primary"
              onClick={() => toggleCompleted(activeLesson)}
              disabled={savingProgress || effectiveLoadingProgress}
            >
              <Check size={17} />
              {isCompleted(activeLesson)
                ? 'Mark as not completed'
                : 'Mark lesson complete'}
            </button>

            <button
              className="library-secondary"
              onClick={() => toggleBookmark(activeLesson)}
              disabled={savingProgress || effectiveLoadingProgress}
            >
              <Bookmark
                size={17}
                fill={
                  isBookmarked(activeLesson)
                    ? 'currentColor'
                    : 'none'
                }
              />
              {isBookmarked(activeLesson)
                ? 'Saved'
                : 'Save for later'}
            </button>

            <button
              className="library-secondary"
              onClick={() => toggleReadLesson(activeLesson)}
              aria-pressed={isSpeaking}
            >
              {isSpeaking ? <VolumeX size={17} /> : <Volume2 size={17} />}
              {isSpeaking ? 'Stop reading' : 'Read lesson aloud'}
            </button>
          </div>

          {savingProgress && (
            <p role="status">Saving your progress...</p>
          )}

          <button
            className="library-next"
            onClick={openNextLesson}
            disabled={lessons.length === 0}
          >
            Explore another lesson <ArrowRight size={17} />
          </button>
        </article>
      ) : (
        <>
          <section className="library-intro">
            <div className="library-kicker">
              A LITTLE KNOWLEDGE, AT YOUR PACE
            </div>

            <h1>
              Your <span>Learning Library.</span>
            </h1>

            <p>
              Practical ideas for everyday life, communication, and sensory
              comfort. Explore what interests you and leave the rest for
              another day.
            </p>
          </section>

          <section className="library-progress">
            <div className="progress-heading">
              <div>
                <span className="library-kicker">YOUR JOURNEY</span>
                <h2>Every small step counts.</h2>
              </div>

              <strong>
                {effectiveLoadingProgress || loadingAllLessons
                  ? '...'
                  : `${completedCount} / ${totalLessons}`}
              </strong>
            </div>

            <div
              className="library-progress-track"
              role="progressbar"
              aria-label="Lesson completion"
              aria-valuemin={0}
              aria-valuemax={totalLessons}
              aria-valuenow={completedCount}
            >
              <div style={{ width: `${progress}%` }} />
            </div>

            <p>
              {!isProgressReady
                ? 'Loading your learning progress...'
                : completedCount === 0
                  ? 'Choose any lesson to begin.'
                  : `${progress}% of the available lessons completed. You can revisit any lesson.`}
            </p>
          </section>

          <section
            className="library-controls"
            aria-label="Search and filter lessons"
          >
            <label className="library-search">
              <Search size={19} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search lessons or topics..."
                aria-label="Search lessons"
              />

              {search && (
                <button
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  type="button"
                >
                  <X size={17} />
                </button>
              )}
            </label>

            <button
              className={showBookmarks ? 'saved-filter active' : 'saved-filter'}
              onClick={() => setShowBookmarks((value) => !value)}
              aria-pressed={showBookmarks}
            >
              <Bookmark size={17} />
              Saved ({effectiveBookmarks.length})
            </button>
          </section>

          <div className="library-categories" aria-label="Lesson categories">
            <button
              className={
                category === 'All lessons'
                  ? 'category-chip active'
                  : 'category-chip'
              }
              onClick={() => setCategory('All lessons')}
              aria-pressed={category === 'All lessons'}
            >
              All lessons
            </button>

            {categories.map((item) => (
              <button
                key={item.slug}
                className={
                  category === item.slug
                    ? 'category-chip active'
                    : 'category-chip'
                }
                onClick={() => setCategory(item.slug)}
                aria-pressed={category === item.slug}
              >
                {item.name}
              </button>
            ))}
          </div>

          <section className="library-results">
            <div className="library-results-heading">
              <h2>
                {showBookmarks
                  ? 'Your saved lessons'
                  : 'Explore the collection'}
              </h2>

              <span>
                {loadingCategories || loadingLessons || effectiveLoadingProgress
                  ? 'Loading...'
                  : `${filteredLessons.length} lessons`}
              </span>
            </div>

            {loadingCategories || loadingLessons || effectiveLoadingProgress ? (
              <div className="library-empty" role="status">
                <p>Loading your learning library...</p>
              </div>
            ) : filteredLessons.length > 0 ? (
              <div className="library-grid">
                {filteredLessons.map((lesson, index) => (
                  <article className="library-card" key={lesson.slug}>
                    <div
                      className="lesson-art"
                      style={{
                        '--lesson-color': lesson.color,
                      } as CSSProperties}
                    >
                      <BookIcon categorySlug={lesson.category.slug} />

                      <span className="lesson-card-number">
                        {String(lesson.sort_order || index + 1).padStart(2, '0')}
                      </span>

                      <button
                        className="bookmark-button"
                        onClick={() => toggleBookmark(lesson)}
                        disabled={savingProgress}
                        aria-label={
                          isBookmarked(lesson)
                            ? `Remove ${lesson.title} from saved lessons`
                            : `Save ${lesson.title}`
                        }
                        aria-pressed={isBookmarked(lesson)}
                      >
                        <Bookmark
                          size={18}
                          fill={
                            isBookmarked(lesson)
                              ? 'currentColor'
                              : 'none'
                          }
                        />
                      </button>
                    </div>

                    <div className="library-card-body">
                      <div className="lesson-card-meta">
                        <span>{lesson.category.name}</span>

                        <span>
                          <Clock3 size={13} />
                          {formatDuration(lesson.duration_minutes)}
                        </span>
                      </div>

                      <h3>{lesson.title}</h3>
                      <p>{lesson.summary}</p>

                      <div className="library-card-bottom">
                        {isCompleted(lesson) ? (
                          <span className="lesson-completed">
                            <CheckCircle2 size={15} /> Completed
                          </span>
                        ) : (
                          <span className="lesson-unread">
                            Ready when you are
                          </span>
                        )}

                        <button onClick={() => openLesson(lesson.slug)}>
                          Read lesson <ArrowRight size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="library-empty">
                <Search size={27} />
                <h3>
                  {showBookmarks
                    ? 'No saved lessons yet'
                    : 'No lessons found'}
                </h3>

                <p>
                  {showBookmarks
                    ? 'Save a lesson using the bookmark icon and it will appear here.'
                    : 'Try another search, select a different category, or explore all lessons.'}
                </p>

                <button
                  className="library-secondary"
                  onClick={showAllLessons}
                >
                  Show all lessons
                </button>
              </div>
            )}
          </section>
        </>
      )}

      <footer className="library-footer">
        <Sparkles size={16} />
        Your pace, your choices, your learning journey.
      </footer>
    </main>
  )
}

function BookIcon({ categorySlug }: { categorySlug?: string }) {
  const Icon =
    categorySlug === 'daily-routines'
      ? CalendarClock
      : categorySlug === 'sensory-awareness'
        ? Waves
        : categorySlug === 'communication'
          ? MessageCircleHeart
          : categorySlug === 'personal-boundaries'
            ? ShieldCheck
            : BookOpen

  return (
    <div className="book-illustration book-illustration-icon" aria-hidden="true">
      <div className="book-cover">
        <Icon size={28} strokeWidth={2} color="#ffffff" />
      </div>
      <span />
    </div>
  )
}
