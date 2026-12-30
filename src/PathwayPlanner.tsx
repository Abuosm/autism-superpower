
import { useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CircleStop,
  Play,
  Plus,
  RefreshCw,
  Route,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react'

import { authenticatedFetch } from './auth/AuthContext'
import './PathwayPlanner.css'

type ActivityType =
  | 'social_scenario'
  | 'expression_activity'
  | 'ar_activity'

type ActivityOption = {
  type: ActivityType
  key: string
  title: string
  description: string
}

type PathwayStep = {
  id: number
  sequence_order: number
  activity_type: string
  activity_key: string
  title: string
  rationale: string | null
  relevance_score: number
  preference_match_score: number
  status: string
}

type Pathway = {
  id: number
  learner_id: number
  goal_id: number
  status: string
  algorithm_version: string
  preference_snapshot: Record<string, unknown> | null
  steps: PathwayStep[]
}

type GenerationResponse = {
  pathway: Pathway
  eligible_activity_count: number
  excluded_activity_count: number
}

type ActionResponse = {
  pathway: Pathway
  event_id: number
  replayed: boolean
}

const ACTIVITY_OPTIONS: ActivityOption[] = [
  {
    type: 'social_scenario',
    key: 'cafe-order',
    title: 'Ordering at a cafÃ©',
    description: 'Practise a cafÃ© ordering scenario.',
  },
  {
    type: 'social_scenario',
    key: 'cafe-menu',
    title: 'Exploring a cafÃ© menu',
    description: 'Explore choices from a cafÃ© menu.',
  },
  {
    type: 'social_scenario',
    key: 'cafe-wait',
    title: 'Waiting at a cafÃ©',
    description: 'Explore a cafÃ© waiting situation.',
  },
  {
    type: 'social_scenario',
    key: 'class-question',
    title: 'Asking a classroom question',
    description: 'Practise asking a question in class.',
  },
  {
    type: 'social_scenario',
    key: 'class-noise',
    title: 'Responding to classroom noise',
    description: 'Explore choices in a noisy classroom.',
  },
  {
    type: 'social_scenario',
    key: 'class-group',
    title: 'Joining a classroom group',
    description: 'Explore different ways to join a group.',
  },
  {
    type: 'social_scenario',
    key: 'park-play',
    title: 'Exploring park play',
    description: 'Practise choices in a park setting.',
  },
  {
    type: 'social_scenario',
    key: 'park-space',
    title: 'Personal space at the park',
    description: 'Explore personal-space choices.',
  },
  {
    type: 'social_scenario',
    key: 'park-break',
    title: 'Taking a break at the park',
    description: 'Explore taking a comfortable break.',
  },
  {
    type: 'social_scenario',
    key: 'shop-item',
    title: 'Choosing a shop item',
    description: 'Practise selecting an item in a shop.',
  },
  {
    type: 'social_scenario',
    key: 'shop-change',
    title: 'Understanding shop change',
    description: 'Explore a simple shopping situation.',
  },
  {
    type: 'social_scenario',
    key: 'shop-queue',
    title: 'Waiting in a shop queue',
    description: 'Explore choices while waiting.',
  },
  {
    type: 'expression_activity',
    key: 'expression-basics-v1',
    title: 'Expression Explorer basics',
    description: 'Explore facial features and expressions.',
  },
  {
    type: 'ar_activity',
    key: 'earth',
    title: 'Explore Earth',
    description: 'Explore a three-dimensional Earth object.',
  },
  {
    type: 'ar_activity',
    key: 'sun',
    title: 'Explore the Sun',
    description: 'Explore a three-dimensional Sun object.',
  },
  {
    type: 'ar_activity',
    key: 'crystal',
    title: 'Explore a crystal',
    description: 'Explore a three-dimensional crystal.',
  },
  {
    type: 'ar_activity',
    key: 'cube',
    title: 'Explore a cube',
    description: 'Explore a three-dimensional cube.',
  },
  {
    type: 'ar_activity',
    key: 'ring',
    title: 'Explore a ring',
    description: 'Explore a three-dimensional ring.',
  },
  {
    type: 'ar_activity',
    key: 'cone',
    title: 'Explore a cone',
    description: 'Explore a three-dimensional cone.',
  },
  {
    type: 'ar_activity',
    key: 'gem',
    title: 'Explore a gem',
    description: 'Explore a three-dimensional gem.',
  },
  {
    type: 'ar_activity',
    key: 'prism',
    title: 'Explore a prism',
    description: 'Explore a three-dimensional prism.',
  },
]

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      data &&
      typeof data === 'object' &&
      'detail' in data
        ? data.detail
        : null

    throw new Error(
      typeof detail === 'string'
        ? detail
        : `Request failed with status ${response.status}.`,
    )
  }

  return data as T
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `pathway-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function formatActivityType(type: string): string {
  const labels: Record<string, string> = {
    lesson: 'Learning Library',
    social_scenario: 'Social Practice Town',
    expression_activity: 'Expression Explorer',
    ar_activity: 'AR Discovery Lab',
  }

  return labels[type] ?? type.replaceAll('_', ' ')
}

function formatStatus(status: string): string {
  return status.replaceAll('_', ' ')
}

export default function PathwayPlanner({
  onBack,
}: {
  onBack: () => void
}) {
  const [goalTitle, setGoalTitle] = useState('')
  const [goalDescription, setGoalDescription] = useState('')
  const [selectedActivities, setSelectedActivities] = useState<string[]>([])
  const [pathway, setPathway] = useState<Pathway | null>(null)
  const [eligibleCount, setEligibleCount] = useState(0)
  const [excludedCount, setExcludedCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function toggleActivity(activity: ActivityOption) {
    const id = `${activity.type}:${activity.key}`

    setSelectedActivities((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    )
  }

  async function generatePathway() {
    if (goalTitle.trim().length < 2) {
      setError('Please enter a goal with at least two characters.')
      return
    }

    if (selectedActivities.length === 0) {
      setError('Choose at least one activity for your pathway.')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setPathway(null)

    try {
      const goalResponse = await authenticatedFetch('pathways/goals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: goalTitle.trim(),
          description: goalDescription.trim() || null,
        }),
      })

      const goal = await readResponse<{ id: number }>(goalResponse)

      for (const selectedId of selectedActivities) {
        const activity = ACTIVITY_OPTIONS.find(
          (item) => `${item.type}:${item.key}` === selectedId,
        )

        if (!activity) {
          throw new Error('One of the selected activities is unavailable.')
        }

        const mappingResponse = await authenticatedFetch(
          `pathways/goals/${goal.id}/activities`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              activity_type: activity.type,
              activity_key: activity.key,
              relevance_weight: 1,
            }),
          },
        )

        await readResponse(mappingResponse)
      }

      const generationResponse = await authenticatedFetch(
        `pathways/goals/${goal.id}/generate`,
        {
          method: 'POST',
        },
      )

      const result = await readResponse<GenerationResponse>(
        generationResponse,
      )

      setPathway(result.pathway)
      setEligibleCount(result.eligible_activity_count)
      setExcludedCount(result.excluded_activity_count)
      setMessage('Your proposed pathway is ready for review.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate your pathway.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function performAction(
    action: string,
    stepId?: number,
    targetSequenceOrder?: number,
  ) {
    if (!pathway) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const response = await authenticatedFetch(
        `pathways/${pathway.id}/actions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action,
            ...(stepId !== undefined ? { step_id: stepId } : {}),
            ...(targetSequenceOrder !== undefined
              ? { target_sequence_order: targetSequenceOrder }
              : {}),
            idempotency_key: createIdempotencyKey(),
          }),
        },
      )

      const result = await readResponse<ActionResponse>(response)

      setPathway(result.pathway)
      setMessage(
        result.replayed
          ? 'This action was already recorded.'
          : `Your choice to ${action} was recorded.`,
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update your pathway.',
      )
    } finally {
      setLoading(false)
    }
  }

  function resetPlanner() {
    setGoalTitle('')
    setGoalDescription('')
    setSelectedActivities([])
    setPathway(null)
    setEligibleCount(0)
    setExcludedCount(0)
    setMessage('')
    setError('')
  }

  return (
    <div className="pathway-shell">
      <header className="pathway-header">
        <button
          type="button"
          className="pathway-back"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Back to your world
        </button>

        <div className="pathway-brand">
          <span className="pathway-brand-icon">
            <Route size={21} />
          </span>
          <span>
            <strong>My Pathway Planner</strong>
            <small>YOUR GOALS. YOUR CHOICES.</small>
          </span>
        </div>
      </header>

      <div className="pathway-content">
        <section className="pathway-intro">
          <span className="pathway-eyebrow">
            <Sparkles size={15} />
            LEARNER-GUIDED EXPLORATION
          </span>

          <h1>Build a path that feels right for you.</h1>

          <p>
            Choose something you would like to explore. Select activities
            that interest you and review a suggested pathway. You stay in
            control of every step.
          </p>
        </section>

        {!pathway ? (
          <section className="pathway-builder">
            <div className="pathway-section-heading">
              <span className="pathway-step-number">01</span>
              <div>
                <h2>What would you like to explore?</h2>
                <p>Start with a goal that matters to you.</p>
              </div>
            </div>

            <label className="pathway-label" htmlFor="pathway-goal">
              Your learning goal
            </label>

            <input
              id="pathway-goal"
              className="pathway-input"
              value={goalTitle}
              onChange={(event) => setGoalTitle(event.target.value)}
              placeholder="Example: Ordering food at a cafÃ©"
              maxLength={200}
              disabled={loading}
            />

            <label
              className="pathway-label"
              htmlFor="pathway-description"
            >
              A little more detail (optional)
            </label>

            <textarea
              id="pathway-description"
              className="pathway-textarea"
              value={goalDescription}
              onChange={(event) => setGoalDescription(event.target.value)}
              placeholder="What would you like to learn or explore?"
              rows={3}
              disabled={loading}
            />

            <div className="pathway-divider" />

            <div className="pathway-section-heading">
              <span className="pathway-step-number">02</span>
              <div>
                <h2>Choose activities</h2>
                <p>
                  Select one or more activities. You can choose what
                  interests you.
                </p>
              </div>
            </div>

            <div className="pathway-activity-groups">
              {(
                [
                  ['social_scenario', 'Social Practice Town'],
                  ['expression_activity', 'Expression Explorer'],
                  ['ar_activity', 'AR Discovery Lab'],
                ] as [ActivityType, string][]
              ).map(([type, title]) => {
                const activities = ACTIVITY_OPTIONS.filter(
                  (activity) => activity.type === type,
                )

                return (
                  <div className="pathway-activity-group" key={type}>
                    <h3>{title}</h3>

                    <div className="pathway-activity-grid">
                      {activities.map((activity) => {
                        const id = `${activity.type}:${activity.key}`
                        const checked = selectedActivities.includes(id)

                        return (
                          <button
                            type="button"
                            key={id}
                            className={
                              checked
                                ? 'pathway-activity selected'
                                : 'pathway-activity'
                            }
                            onClick={() => toggleActivity(activity)}
                            aria-pressed={checked}
                            disabled={loading}
                          >
                            <span className="pathway-activity-check">
                              {checked ? <Check size={16} /> : <Plus size={16} />}
                            </span>
                            <strong>{activity.title}</strong>
                            <small>{activity.description}</small>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="pathway-selection-summary">
              {selectedActivities.length} activities selected
            </div>

            {error && (
              <div className="pathway-message error" role="alert">
                <X size={17} />
                {error}
              </div>
            )}

            <button
              type="button"
              className="pathway-primary-button"
              onClick={generatePathway}
              disabled={loading}
            >
              {loading ? (
                'Creating your proposal...'
              ) : (
                <>
                  Generate my proposed pathway
                  <Sparkles size={18} />
                </>
              )}
            </button>

            <p className="pathway-privacy-note">
              Generating a proposal does not start activities or commit you
              to following the suggested order.
            </p>
          </section>
        ) : (
          <section className="pathway-result">
            <div className="pathway-result-heading">
              <div>
                <span className="pathway-eyebrow">YOUR PROPOSED PATHWAY</span>
                <h2>{goalTitle}</h2>
                <p>
                  Review the suggested activities. You decide whether and
                  how to continue.
                </p>
              </div>

              <span className={`pathway-status status-${pathway.status}`}>
                {formatStatus(pathway.status)}
              </span>
            </div>

            <div className="pathway-stats">
              <div>
                <strong>{pathway.steps.length}</strong>
                <span>Suggested steps</span>
              </div>
              <div>
                <strong>{eligibleCount}</strong>
                <span>Eligible activities</span>
              </div>
              <div>
                <strong>{excludedCount}</strong>
                <span>Excluded activities</span>
              </div>
            </div>

            <div className="pathway-version">
              Algorithm version: {pathway.algorithm_version}
            </div>

            {pathway.steps.length === 0 ? (
              <div className="pathway-empty">
                No activities were eligible for this goal. You can return
                and choose different activities.
              </div>
            ) : (
              <div className="pathway-timeline">
                {pathway.steps.map((step, index) => (
                  <article className="pathway-step-card" key={step.id}>
                    <div className="pathway-step-top">
                      <span className="pathway-step-number">
                        {String(step.sequence_order).padStart(2, '0')}
                      </span>
                      <span className={`pathway-status status-${step.status}`}>
                        {formatStatus(step.status)}
                      </span>
                    </div>

                    <h3>{step.title}</h3>

                    <span className="pathway-step-type">
                      {formatActivityType(step.activity_type)}
                    </span>

                    {step.rationale && (
                      <p className="pathway-rationale">{step.rationale}</p>
                    )}

                                        <div className="pathway-step-actions">
                      {pathway.status === 'active' &&
                        ['proposed', 'accepted'].includes(step.status) && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                performAction(
                                  'reorder',
                                  step.id,
                                  Math.max(1, step.sequence_order - 1),
                                )
                              }
                              disabled={loading || index === 0}
                              aria-label={`Move ${step.title} up`}
                            >
                              <ArrowUp size={16} />
                              Move up
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                performAction(
                                  'reorder',
                                  step.id,
                                  Math.min(
                                    pathway.steps.length,
                                    step.sequence_order + 1,
                                  ),
                                )
                              }
                              disabled={
                                loading || index === pathway.steps.length - 1
                              }
                              aria-label={`Move ${step.title} down`}
                            >
                              <ArrowDown size={16} />
                              Move down
                            </button>
                          </>
                        )}

                      {pathway.status === 'active' &&
                        step.status === 'accepted' && (
                          <>
                            <button
                              type="button"
                              onClick={() => performAction('start', step.id)}
                              disabled={loading}
                            >
                              <Play size={15} />
                              Start
                            </button>

                            <button
                              type="button"
                              onClick={() => performAction('skip', step.id)}
                              disabled={loading}
                            >
                              <SkipForward size={15} />
                              Skip
                            </button>
                          </>
                        )}

                      {pathway.status === 'active' &&
                        step.status === 'in_progress' && (
                          <>
                            <button
                              type="button"
                              onClick={() => performAction('complete', step.id)}
                              disabled={loading}
                            >
                              <Check size={15} />
                              Complete
                            </button>

                            <button
                              type="button"
                              onClick={() => performAction('skip', step.id)}
                              disabled={loading}
                            >
                              <SkipForward size={15} />
                              Skip
                            </button>
                          </>
                        )}

                      {['active', 'completed'].includes(pathway.status) &&
                        ['completed', 'skipped'].includes(step.status) && (
                          <button
                            type="button"
                            onClick={() => performAction('repeat', step.id)}
                            disabled={loading}
                          >
                            <RefreshCw size={15} />
                            Repeat
                          </button>
                        )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {pathway.status === 'proposed' && (
              <div className="pathway-decision">
                <h3>Would you like to follow this pathway?</h3>
                <p>
                  You can accept the proposal or leave it as it is. Nothing
                  starts automatically.
                </p>

                <button
                  type="button"
                  className="pathway-primary-button"
                  onClick={() => performAction('accept')}
                  disabled={loading || pathway.steps.length === 0}
                >
                  <Check size={17} />
                  Accept pathway
                </button>
              </div>
            )}

            {['proposed', 'active'].includes(pathway.status) && (
              <button
                type="button"
                className="pathway-stop-button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Would you like to stop this pathway? You can choose to stop at any time.',
                    )
                  ) {
                    void performAction('stop')
                  }
                }}
                disabled={loading}
              >
                <CircleStop size={17} />
                Stop pathway
              </button>
            )}

            {['completed', 'stopped'].includes(pathway.status) && (
              <div className="pathway-finished">
                <Check size={19} />
                This pathway is {formatStatus(pathway.status)}.
                You can create another goal whenever you are ready.
              </div>
            )}

            {error && (
              <div className="pathway-message error" role="alert">
                <X size={17} />
                {error}
              </div>
            )}

            {message && (
              <div className="pathway-message success" role="status">
                <Check size={17} />
                {message}
              </div>
            )}

            {loading && (
              <p className="pathway-loading" role="status">
                Updating your pathway...
              </p>
            )}

            <button
              type="button"
              className="pathway-reset-button"
              onClick={resetPlanner}
              disabled={loading}
            >
              <Plus size={17} />
              Create another goal
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
