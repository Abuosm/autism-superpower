
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronRight,
  Coffee,
  Copy,
  Heart,
  MapPin,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trees,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { authenticatedFetch, useAuth } from './auth/authClient'
import './SocialPracticeTown.css'

type LocationId = 'classroom' | 'cafe' | 'park' | 'shop'

type Choice = {
  id: string
  label: string
  explanation: string
  supportive: string
}

type Scenario = {
  id: string
  title: string
  situation: string
  prompt: string
  choices: Choice[]
  takeaway: string
}

type TownLocation = {
  id: LocationId
  name: string
  subtitle: string
  description: string
  color: string
  icon: typeof Users
  scenarios: Scenario[]
}

type SocialScenarioProgress = {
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

type SocialScenarioProgressListResponse = {
  total: number
  progress: SocialScenarioProgress[]
}

type ProgressUpdate = {
  selected_choice_id?: string | null
  is_completed?: boolean
  is_bookmarked?: boolean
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

const locations: TownLocation[] = [
  {
    id: 'classroom',
    name: 'Classroom',
    subtitle: 'Learn in your own way',
    description: 'Explore questions, learning preferences, and taking breaks.',
    color: '#ded2ff',
    icon: Users,
    scenarios: [
      {
        id: 'class-question',
        title: 'You have a question',
        situation: 'Your teacher explains a new topic. You are unsure what one part means.',
        prompt: 'What could you do next?',
        choices: [
          {
            id: 'ask',
            label: 'Ask the teacher to explain it again',
            explanation: 'Asking for clarification is a useful way to get the information you need.',
            supportive: 'You deserve explanations that help you understand. Asking aloud is one option.',
          },
          {
            id: 'write',
            label: 'Write your question or show it on a device',
            explanation: 'Writing or typing can be a comfortable way to communicate a question.',
            supportive: 'Communication does not have to happen through speech.',
          },
          {
            id: 'later',
            label: 'Make a note and ask about it later',
            explanation: 'If it is comfortable and practical, you can save the question for a quieter moment.',
            supportive: 'Taking time to organise your thoughts is okay.',
          },
        ],
        takeaway: 'You can ask for clarification in the way that works best for you.',
      },
      {
        id: 'class-noise',
        title: 'The classroom feels noisy',
        situation: 'Several people are talking at once, and the noise makes it difficult to concentrate.',
        prompt: 'Which option might help?',
        choices: [
          {
            id: 'quiet',
            label: 'Ask whether a quieter place is available',
            explanation: 'A quieter workspace may make it easier to focus.',
            supportive: 'It is reasonable to ask for an environment that better supports your needs.',
          },
          {
            id: 'headphones',
            label: 'Use permitted noise-reducing headphones',
            explanation: 'Headphones may reduce some distracting sounds when their use is appropriate.',
            supportive: 'Sensory tools can be helpful. Choose what feels comfortable and safe.',
          },
          {
            id: 'break',
            label: 'Ask for a short break',
            explanation: 'A short pause may help you recover from a busy sensory environment.',
            supportive: 'You can communicate that you need a break without having to justify every detail.',
          },
        ],
        takeaway: 'Different sensory supports work for different people. You can explore your options.',
      },
      {
        id: 'class-group',
        title: 'A group activity begins',
        situation: 'Your class is starting a group project. You want to participate, but you are unsure how to begin.',
        prompt: 'What could you try?',
        choices: [
          {
            id: 'role',
            label: 'Ask what task you could work on',
            explanation: 'A specific task can make the activity easier to understand.',
            supportive: 'Clear roles can help everyone contribute.',
          },
          {
            id: 'write-idea',
            label: 'Share an idea in writing',
            explanation: 'Written contributions are a valid way to participate.',
            supportive: 'Your ideas matter even if you prefer not to speak in a group.',
          },
          {
            id: 'observe',
            label: 'Ask for a moment to understand the plan',
            explanation: 'Taking time to process instructions can help you decide how to contribute.',
            supportive: 'You can ask for clearer instructions or a little more time.',
          },
        ],
        takeaway: 'Participation can look different for different people. Choose a way that suits you.',
      },
    ],
  },
  {
    id: 'cafe',
    name: 'Café',
    subtitle: 'Make choices comfortably',
    description: 'Explore ordering, asking questions, and communicating preferences.',
    color: '#ffe0ca',
    icon: Coffee,
    scenarios: [
      {
        id: 'cafe-order',
        title: 'You want to order a drink',
        situation: 'You enter a café and decide what you would like. There are several ways to place an order.',
        prompt: 'How might you communicate your order?',
        choices: [
          {
            id: 'say-order',
            label: 'Tell the staff what you would like',
            explanation: 'Speaking is one possible way to place an order.',
            supportive: 'You can use a short sentence or simply name the item.',
          },
          {
            id: 'point-menu',
            label: 'Point to the item on the menu',
            explanation: 'Pointing to a menu can communicate a choice without saying the item aloud.',
            supportive: 'Gestures and pointing can be useful forms of communication.',
          },
          {
            id: 'show-order',
            label: 'Show a written or typed order',
            explanation: 'A note or device can help you share your order.',
            supportive: 'You can use the communication method that works for you.',
          },
        ],
        takeaway: 'There are multiple ways to communicate a preference. You can choose your own.',
      },
      {
        id: 'cafe-menu',
        title: 'You are unsure about an ingredient',
        situation: 'A menu item looks interesting, but you do not know what is in it.',
        prompt: 'What could you do?',
        choices: [
          {
            id: 'ask-menu',
            label: 'Ask a staff member about the ingredients',
            explanation: 'Asking can help you understand the available options.',
            supportive: 'It is okay to ask for information before deciding.',
          },
          {
            id: 'written-menu',
            label: 'Ask to see a more detailed menu',
            explanation: 'Reading more detail may help you make a comfortable choice.',
            supportive: 'You can take the time you need to decide.',
          },
          {
            id: 'choose-known',
            label: 'Choose a familiar item instead',
            explanation: 'Selecting something familiar is a reasonable choice.',
            supportive: 'You do not have to try an unfamiliar food or drink.',
          },
        ],
        takeaway: 'You can ask questions, choose familiar options, or decide not to order that item.',
      },
      {
        id: 'cafe-wait',
        title: 'The café is busy',
        situation: 'The queue is long, the room is loud, and waiting feels uncomfortable.',
        prompt: 'Which option could work for you?',
        choices: [
          {
            id: 'takeaway',
            label: 'Ask whether takeaway is available',
            explanation: 'Taking your order away may be an alternative to staying in a busy room.',
            supportive: 'Changing your plan to support your comfort is okay.',
          },
          {
            id: 'quiet-seat',
            label: 'Look for a quieter seat if one is available',
            explanation: 'A less busy spot may feel more comfortable.',
            supportive: 'You can choose the environment that works best for you.',
          },
          {
            id: 'return-later',
            label: 'Decide to return at a quieter time',
            explanation: 'You can leave and come back if that works for you.',
            supportive: 'You do not need to stay somewhere that feels overwhelming.',
          },
        ],
        takeaway: 'It is okay to adjust plans to support your sensory comfort.',
      },
    ],
  },
  {
    id: 'park',
    name: 'Park',
    subtitle: 'Explore connection and space',
    description: 'Explore joining activities, taking quiet time, and personal boundaries.',
    color: '#c9f0dc',
    icon: Trees,
    scenarios: [
      {
        id: 'park-play',
        title: 'People are playing a game',
        situation: 'You notice a group playing a game. You might like to join, but you are not sure whether there is space.',
        prompt: 'What could you try?',
        choices: [
          {
            id: 'ask-join',
            label: 'Ask if there is room for another player',
            explanation: 'A simple question can help you find out whether you can join.',
            supportive: 'It is okay to ask. You can also decide not to join.',
          },
          {
            id: 'watch-first',
            label: 'Watch for a while before deciding',
            explanation: 'Observing can help you understand how a game works.',
            supportive: 'You can take time to decide whether an activity interests you.',
          },
          {
            id: 'own-activity',
            label: 'Choose another activity you enjoy',
            explanation: 'You do not need to join a group to enjoy your time in the park.',
            supportive: 'Spending time independently is a valid choice.',
          },
        ],
        takeaway: 'You can join, observe, or choose your own activity. All are reasonable options.',
      },
      {
        id: 'park-space',
        title: 'Someone stands too close',
        situation: 'Someone is standing closer to you than you would like.',
        prompt: 'What could help communicate your preference?',
        choices: [
          {
            id: 'step-away',
            label: 'Move to a more comfortable distance',
            explanation: 'Moving away can be a nonverbal way to create more space.',
            supportive: 'You can adjust your space when it is safe to do so.',
          },
          {
            id: 'say-space',
            label: 'Ask for a little more space',
            explanation: 'A direct request can help another person understand your preference.',
            supportive: 'Your personal space matters.',
          },
          {
            id: 'get-support',
            label: 'Ask someone you trust for support',
            explanation: 'Support from another person can help when communicating feels difficult.',
            supportive: 'You do not have to handle every situation alone.',
          },
        ],
        takeaway: 'You can communicate boundaries in different ways, and other people should respect them.',
      },
      {
        id: 'park-break',
        title: 'You need a quiet moment',
        situation: 'The park is busier than expected, and you would like some time away from the activity.',
        prompt: 'What could you do?',
        choices: [
          {
            id: 'quiet-area',
            label: 'Find a quieter area if it is safe',
            explanation: 'A quieter location may help you feel more comfortable.',
            supportive: 'Taking a break is a reasonable way to care for yourself.',
          },
          {
            id: 'tell-friend',
            label: 'Let your companion know you need a pause',
            explanation: 'A short message can help others understand your plan.',
            supportive: 'You can explain your needs in a way that feels manageable.',
          },
          {
            id: 'end-visit',
            label: 'Choose to leave if you want to',
            explanation: 'You can end an outing when it no longer works for you.',
            supportive: 'You are allowed to change your plans.',
          },
        ],
        takeaway: 'Noticing your needs and choosing a break can be a useful skill.',
      },
    ],
  },
  {
    id: 'shop',
    name: 'Shop',
    subtitle: 'Find your own solution',
    description: 'Explore asking for assistance, finding items, and adapting plans.',
    color: '#d4e8ff',
    icon: ShoppingBag,
    scenarios: [
      {
        id: 'shop-item',
        title: 'You cannot find an item',
        situation: 'You are looking for an item, but you cannot find it on the shelves.',
        prompt: 'What could you do next?',
        choices: [
          {
            id: 'shop-staff',
            label: 'Ask a staff member where it is',
            explanation: 'Staff may be able to direct you to the right section.',
            supportive: 'Asking for help is a practical option.',
          },
          {
            id: 'shop-signs',
            label: 'Check the signs or store directory',
            explanation: 'Signs may help you find the correct aisle.',
            supportive: 'You can solve the problem independently if you prefer.',
          },
          {
            id: 'shop-device',
            label: 'Use a shopping list or store app',
            explanation: 'A list or app may help you organise what you need.',
            supportive: 'Tools and reminders can make everyday tasks easier.',
          },
        ],
        takeaway: 'You can ask for assistance or use information and tools to help you.',
      },
      {
        id: 'shop-change',
        title: 'Your preferred item is unavailable',
        situation: 'You planned to buy a familiar product, but it is out of stock.',
        prompt: 'How might you handle the change?',
        choices: [
          {
            id: 'shop-alternative',
            label: 'Ask whether another version is available',
            explanation: 'There may be an alternative that meets your preferences.',
            supportive: 'You can gather information before choosing.',
          },
          {
            id: 'shop-later',
            label: 'Check whether it will be available later',
            explanation: 'Knowing when the item returns may help you plan.',
            supportive: 'It is okay to prefer familiar items and routines.',
          },
          {
            id: 'shop-skip',
            label: 'Decide not to buy a replacement today',
            explanation: 'You can leave the decision for another time.',
            supportive: 'You do not have to settle for an alternative you do not want.',
          },
        ],
        takeaway: 'You can explore alternatives, seek information, or postpone the decision.',
      },
      {
        id: 'shop-queue',
        title: 'The queue is moving slowly',
        situation: 'You are waiting to pay, and the delay is longer than expected.',
        prompt: 'What options might help?',
        choices: [
          {
            id: 'shop-checkout',
            label: 'Check whether another checkout is open',
            explanation: 'Another checkout may offer a shorter wait.',
            supportive: 'Looking for practical alternatives is okay.',
          },
          {
            id: 'shop-ground',
            label: 'Use a familiar calming strategy',
            explanation: 'A preferred object, a written list, or another comfortable strategy may help while waiting.',
            supportive: 'Choose a strategy that feels right for you.',
          },
          {
            id: 'shop-leave',
            label: 'Leave the queue if you need to',
            explanation: 'You can decide whether to continue shopping or return later.',
            supportive: 'You can change your plans to support your comfort.',
          },
        ],
        takeaway: 'You can look for alternatives or choose to leave when waiting is not manageable.',
      },
    ],
  },
]

export default function SocialPracticeTown({
  onBack,
}: {
  onBack: () => void
}) {
  const { token } = useAuth()

  const [activeLocation, setActiveLocation] = useState<LocationId | null>(null)
  const [scenarioIndex, setScenarioIndex] = useState(0)

  // These records are loaded from the authenticated learner's MySQL data.
  const [progressRecords, setProgressRecords] = useState<SocialScenarioProgress[]>([])

  const [showSaved, setShowSaved] = useState(false)
  const [loadingProgress, setLoadingProgress] = useState(true)
  const [savingScenarioIds, setSavingScenarioIds] = useState<string[]>([])
  const [progressError, setProgressError] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [copiedPhrase, setCopiedPhrase] = useState(false)
  const pageRef = useRef<HTMLElement | null>(null)

  const allScenarios = useMemo(
    () => locations.flatMap((location) =>
      location.scenarios.map((scenario) => ({
        ...scenario,
        locationId: location.id,
        locationName: location.name,
        locationColor: location.color,
      })),
    ),
    [],
  )

  const effectiveProgressRecords = useMemo(
    () => (token ? progressRecords : []),
    [token, progressRecords],
  )
  const effectiveLoadingProgress = token ? loadingProgress : false

  const location = locations.find((item) => item.id === activeLocation)
  const scenario = location?.scenarios[scenarioIndex]
  const activeRecord = scenario
    ? effectiveProgressRecords.find((item) => item.scenario_id === scenario.id)
    : undefined
  const selectedChoice = activeRecord?.selected_choice_id ?? null
  const choice = scenario?.choices.find((item) => item.id === selectedChoice)

  const totalScenarios = allScenarios.length

  const completedScenarios = effectiveProgressRecords
    .filter((record) => record.is_completed)
    .map((record) => record.scenario_id)

  const savedScenarios = effectiveProgressRecords
    .filter((record) => record.is_bookmarked)
    .map((record) => record.scenario_id)

  const progress = totalScenarios > 0
    ? Math.min(
        100,
        Math.round((completedScenarios.length / totalScenarios) * 100),
      )
    : 0

  const visibleScenarios = showSaved
    ? allScenarios.filter((item) => savedScenarios.includes(item.id))
    : allScenarios

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function scrollOverlayToTop() {
    const overlay = pageRef.current?.closest('.town-overlay')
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

  function toggleReadScenario() {
    if (
      !scenario ||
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
      scenario.title,
      scenario.situation,
      scenario.prompt,
      choice ? `${choice.explanation} ${choice.supportive}` : '',
    ]
      .filter(Boolean)
      .join('. ')

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.88
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  async function copyChoicePhrase(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedPhrase(true)
      window.setTimeout(() => setCopiedPhrase(false), 1800)
    } catch {
      // Clipboard unavailable.
    }
  }

  // Load this learner's Social Practice Town progress from MySQL.
  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()

    async function loadProgress() {
      try {
        setLoadingProgress(true)
        setProgressError('')

        const data = await fetchProgressApi<SocialScenarioProgressListResponse>(
          '/social-progress/',
          'GET',
          undefined,
          controller.signal,
        )

        setProgressRecords(data.progress)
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

  function getScenarioRecord(
    scenarioId: string,
  ): SocialScenarioProgress | undefined {
    return effectiveProgressRecords.find(
      (record) => record.scenario_id === scenarioId,
    )
  }

  function isCompleted(scenarioId: string): boolean {
    return getScenarioRecord(scenarioId)?.is_completed ?? false
  }

  function isSaved(scenarioId: string): boolean {
    return getScenarioRecord(scenarioId)?.is_bookmarked ?? false
  }

  function isSaving(scenarioId: string): boolean {
    return savingScenarioIds.includes(scenarioId)
  }

  // Merge the backend-confirmed record into local React state.
  function mergeProgressRecord(record: SocialScenarioProgress) {
    setProgressRecords((current) => {
      const existing = current.some(
        (item) => item.scenario_id === record.scenario_id,
      )

      if (existing) {
        return current.map((item) =>
          item.scenario_id === record.scenario_id ? record : item,
        )
      }

      return [...current, record]
    })
  }

  // Save an update to the backend and update the interface after confirmation.
  async function updateScenarioProgress(
    scenarioId: string,
    update: ProgressUpdate,
  ): Promise<SocialScenarioProgress | null> {
    if (!token || isSaving(scenarioId)) {
      return null
    }

    setSavingScenarioIds((current) =>
      current.includes(scenarioId)
        ? current
        : [...current, scenarioId],
    )

    setProgressError('')

    try {
      const result = await fetchProgressApi<SocialScenarioProgress>(
        `/social-progress/${encodeURIComponent(scenarioId)}`,
        'PUT',
        update,
      )

      mergeProgressRecord(result)

      return result
    } catch (err) {
      if (err instanceof Error) {
        setProgressError(err.message)
      }

      return null
    } finally {
      setSavingScenarioIds((current) =>
        current.filter((id) => id !== scenarioId),
      )
    }
  }

  function openLocation(id: LocationId) {
    stopSpeech()
    setCopiedPhrase(false)
    setActiveLocation(id)
    setScenarioIndex(0)
    setShowSaved(false)
    scrollOverlayToTop()
  }

  function goToTown() {
    stopSpeech()
    setCopiedPhrase(false)
    setActiveLocation(null)
    setScenarioIndex(0)
    setShowSaved(false)
    scrollOverlayToTop()
  }

  async function chooseAnswer(id: string) {
    if (!scenario || isSaving(scenario.id) || effectiveLoadingProgress) {
      return
    }

    setCopiedPhrase(false)
    await updateScenarioProgress(scenario.id, {
      selected_choice_id: id,
      is_completed: true,
    })
  }

  function nextScenario() {
    if (!location) return
    stopSpeech()
    setCopiedPhrase(false)
    setScenarioIndex((current) =>
      (current + 1) % location.scenarios.length,
    )
    scrollOverlayToTop()
  }

  async function restartScenario() {
    if (!scenario || isSaving(scenario.id)) return
    setCopiedPhrase(false)
    await updateScenarioProgress(scenario.id, {
      selected_choice_id: null,
    })
  }

  async function toggleSaved(scenarioId: string) {
    if (isSaving(scenarioId) || effectiveLoadingProgress) return

    await updateScenarioProgress(scenarioId, {
      is_bookmarked: !isSaved(scenarioId),
    })
  }

  function openSavedScenario(id: string) {
    const target = allScenarios.find((item) => item.id === id)

    if (!target) return

    stopSpeech()
    setCopiedPhrase(false)
    setActiveLocation(target.locationId)

    const targetLocation = locations.find(
      (item) => item.id === target.locationId,
    )

    setScenarioIndex(
      targetLocation?.scenarios.findIndex(
        (item) => item.id === id,
      ) ?? 0,
    )

    setShowSaved(false)
    scrollOverlayToTop()
  }

  return (
    <main className="town-page" ref={pageRef}>
      <header className="town-header">
        <button className="town-back" onClick={onBack}>
          <ArrowLeft size={17} /> Back to my world
        </button>

        <span className="town-badge">
          <Sparkles size={15} /> EXPLORE AT YOUR OWN PACE
        </span>
      </header>

      {progressError && (
        <div className="town-empty" role="alert">
          <h3>Unable to save or load your exploration progress</h3>
          <p>{progressError}</p>
          <p>
            Your scenarios are still available. Please check your connection
            and try again.
          </p>
          <button
            className="town-secondary"
            onClick={() => setProgressError('')}
          >
            Close message
          </button>
        </div>
      )}

      {effectiveLoadingProgress && (
        <div className="town-empty" role="status">
          <p>Loading your exploration progress...</p>
        </div>
      )}

      {location && scenario ? (
        <section className="town-scenario">
          <button className="town-back" onClick={goToTown}>
            <ArrowLeft size={17} /> All locations
          </button>

          <div className="scenario-location-label">
            <span
              className="scenario-location-dot"
              style={{ background: location.color }}
            />
            {location.name}
          </div>

          <div className="scenario-progress-label">
            <span>
              Scenario {scenarioIndex + 1} of {location.scenarios.length}
            </span>
            <span>
              {isCompleted(scenario.id)
                ? 'Explored'
                : 'Ready to explore'}
            </span>
          </div>

          <div className="scenario-progress-track">
            <div
              style={{
                width: `${
                  ((scenarioIndex + 1) / location.scenarios.length) * 100
                }%`,
                background: location.color,
              }}
            />
          </div>

          <div className="scenario-step-dots" aria-label="Choose a scenario in this location">
            {location.scenarios.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                className={[
                  'scenario-step-dot',
                  idx === scenarioIndex ? 'active' : '',
                  isCompleted(entry.id) ? 'done' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => {
                  stopSpeech()
                  setCopiedPhrase(false)
                  setScenarioIndex(idx)
                  scrollOverlayToTop()
                }}
                aria-label={`Scenario ${idx + 1}: ${entry.title}`}
                aria-current={idx === scenarioIndex ? 'step' : undefined}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <div
            className="scenario-art"
            style={{ '--town-color': location.color } as CSSProperties}
          >
            <location.icon size={45} strokeWidth={1.5} />
            <Sparkles className="scenario-sparkle" size={22} />
            <span>{location.name.toUpperCase()}</span>
          </div>

          <div className="scenario-content">
            <div className="town-kicker">LET'S EXPLORE A SITUATION</div>

            <div className="scenario-title-row">
              <h1>{scenario.title}</h1>
              <button
                type="button"
                className="town-secondary town-read-button"
                onClick={toggleReadScenario}
                aria-pressed={isSpeaking}
              >
                {isSpeaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
                {isSpeaking ? 'Stop reading' : 'Read aloud'}
              </button>
            </div>

            <p className="scenario-situation">
              {scenario.situation}
            </p>

            <h2>{scenario.prompt}</h2>

            <p className="scenario-hint">
              There is no single perfect response. Choose an option that
              interests you.
            </p>

            <div className="scenario-choices">
              {scenario.choices.map((item, index) => (
                <button
                  key={item.id}
                  className={[
                    'scenario-choice',
                    selectedChoice === item.id ? 'chosen' : '',
                  ].filter(Boolean).join(' ')}
                  onClick={() => void chooseAnswer(item.id)}
                  disabled={
                    effectiveLoadingProgress || isSaving(scenario.id)
                  }
                  aria-pressed={selectedChoice === item.id}
                >
                  <span className="scenario-choice-letter">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span className="scenario-choice-label">
                    {item.label}
                  </span>

                  {selectedChoice === item.id && (
                    <CheckCircle2 size={19} />
                  )}
                </button>
              ))}
            </div>

            {choice && (
              <div className="scenario-feedback" aria-live="polite">
                <div className="feedback-icon">
                  <Heart size={20} />
                </div>

                <div>
                  <span className="town-kicker">
                    A THOUGHT TO TAKE WITH YOU
                  </span>

                  <h3>{choice.explanation}</h3>

                  <p>{choice.supportive}</p>

                  <div className="scenario-takeaway">
                    <Sparkles size={16} />
                    <span>{scenario.takeaway}</span>
                  </div>

                  <button
                    type="button"
                    className="scenario-copy-phrase"
                    onClick={() => void copyChoicePhrase(choice.label)}
                  >
                    {copiedPhrase ? <Check size={15} /> : <Copy size={15} />}
                    {copiedPhrase ? 'Copied choice phrase' : 'Copy this option to save or share'}
                  </button>
                </div>
              </div>
            )}

            {isSaving(scenario.id) && (
              <p role="status">Saving your response...</p>
            )}

            <div className="scenario-actions">
              <button
                className="town-secondary"
                onClick={() => void restartScenario()}
                disabled={
                  effectiveLoadingProgress || isSaving(scenario.id) || !selectedChoice
                }
              >
                <RotateCcw size={16} /> Try another response
              </button>

              {scenarioIndex === location.scenarios.length - 1 ? (
                <button
                  className="town-primary"
                  onClick={goToTown}
                  disabled={isSaving(scenario.id)}
                >
                  Explore another place <ArrowRight size={17} />
                </button>
              ) : (
                <button
                  className="town-primary"
                  onClick={nextScenario}
                  disabled={isSaving(scenario.id)}
                >
                  Next situation <ArrowRight size={17} />
                </button>
              )}
            </div>

            <button
              className="scenario-save"
              onClick={() => void toggleSaved(scenario.id)}
              disabled={effectiveLoadingProgress || isSaving(scenario.id)}
              aria-pressed={isSaved(scenario.id)}
            >
              <Bookmark
                size={17}
                fill={isSaved(scenario.id) ? 'currentColor' : 'none'}
              />

              {isSaving(scenario.id)
                ? 'Saving...'
                : isSaved(scenario.id)
                  ? 'Saved for later'
                  : 'Save this situation'}
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="town-intro">
            <div className="town-kicker">
              SMALL STEPS, EVERYDAY POSSIBILITIES
            </div>

            <h1>
              Welcome to your <span>Social Practice Town.</span>
            </h1>

            <p>
              Explore familiar places, consider different choices, and discover
              what feels comfortable for you. You can pause, skip, or revisit
              anything whenever you like.
            </p>
          </section>

          <section className="town-progress">
            <div>
              <span className="town-kicker">YOUR EXPLORATION</span>

              <h2>Every choice is a chance to learn.</h2>

              <p>
                {effectiveLoadingProgress
                  ? 'Loading your progress...'
                  : `${completedScenarios.length} of ${totalScenarios} situations explored`}
              </p>
            </div>

            <strong>
              {effectiveLoadingProgress ? '...' : `${progress}%`}
            </strong>

            <div className="town-progress-track">
              <div
                style={{
                  width: `${effectiveLoadingProgress ? 0 : progress}%`,
                }}
              />
            </div>
          </section>

          <div className="town-section-heading">
            <div>
              <span className="town-kicker">CHOOSE YOUR DESTINATION</span>
              <h2>Where shall we go?</h2>
            </div>

            <button
              className={
                showSaved
                  ? 'town-secondary saved-active'
                  : 'town-secondary'
              }
              onClick={() => setShowSaved((current) => !current)}
              aria-pressed={showSaved}
            >
              <Bookmark size={16} /> Saved ({savedScenarios.length})
            </button>
          </div>

          {!showSaved ? (
            <div className="town-location-grid">
              {locations.map((item, index) => {
                const Icon = item.icon

                const explored = item.scenarios.filter((entry) =>
                  isCompleted(entry.id),
                ).length

                return (
                  <button
                    className="town-location-card"
                    key={item.id}
                    onClick={() => openLocation(item.id)}
                    style={{
                      '--town-color': item.color,
                    } as CSSProperties}
                  >
                    <div className="town-location-art">
                      <span className="town-location-number">
                        0{index + 1}
                      </span>

                      <span className="town-location-icon">
                        <Icon size={39} />
                      </span>

                      <Sparkles
                        className="town-location-sparkle"
                        size={19}
                      />
                    </div>

                    <div className="town-location-body">
                      <span className="town-location-subtitle">
                        {item.subtitle}
                      </span>

                      <h3>{item.name}</h3>

                      <p>{item.description}</p>

                      <div className="town-location-footer">
                        <span>
                          {explored}/{item.scenarios.length} explored
                        </span>

                        <span className="town-explore-link">
                          Visit <ChevronRight size={16} />
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="town-saved-list">
              {visibleScenarios.length ? (
                visibleScenarios.map((item) => (
                  <button
                    key={item.id}
                    className="town-saved-item"
                    onClick={() => openSavedScenario(item.id)}
                  >
                    <span
                      className="town-saved-icon"
                      style={{ background: item.locationColor }}
                    >
                      <MapPin size={20} />
                    </span>

                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.locationName}</small>
                    </span>

                    <ChevronRight size={18} />
                  </button>
                ))
              ) : (
                <div className="town-empty">
                  <Bookmark size={27} />

                  <h3>No saved situations yet</h3>

                  <p>
                    Open any location and save a situation to find it here
                    later.
                  </p>

                  <button
                    className="town-primary"
                    onClick={() => setShowSaved(false)}
                  >
                    Explore the town <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
          )}

          <section className="town-note">
            <Heart size={22} />

            <div>
              <h3>Your way is a valid way.</h3>

              <p>
                These activities are for exploration, not for judging or
                changing who you are. You can communicate differently, choose a
                different response, or decide not to participate.
              </p>
            </div>
          </section>
        </>
      )}

      <footer className="town-footer">
        <span>
          <Volume2 size={15} /> Take your time. Breaks are welcome.
        </span>

        <span>
          Made with care <Heart size={13} />
        </span>
      </footer>
    </main>
  )
}
