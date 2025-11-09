import { useMemo, useRef, useState } from 'react'
import './App.css'

const INITIAL_TASKS = [
  { id: 1, name: 'Notification: Delivery', progress: 0.82, value: 145000, cost: 52000 },
  { id: 2, name: 'Notification: Front-end UX', progress: 0.42, value: 86000, cost: 38000 },
  { id: 3, name: 'Calendar Sync', progress: 0.64, value: 120000, cost: 47000 },
  { id: 4, name: 'Audit Logs', progress: 0.18, value: 68000, cost: 31000 },
]

const DEFAULT_TIMELINE = {
  startDate: '2024-03-01',
  endDate: '2024-04-30',
}

const currencyFormatter = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

function formatCurrency(value) {
  return currencyFormatter.format(Math.max(0, Math.round(value ?? 0)))
}

function formatRoi(value, cost) {
  if (!cost || cost <= 0) {
    return 'ROI —'
  }
  const roi = ((value - cost) / cost) * 100
  const formatted = `${roi >= 0 ? '+' : ''}${Math.round(roi)}% ROI`
  return formatted
}

const INITIAL_TOUCHPOINTS = [
  {
    id: 'internal-preview',
    label: 'Internal Preview',
    summary: 'Team dogfooding begins',
    progress: 0.22,
    date: '2024-03-04',
  },
  {
    id: 'beta-launch',
    label: 'Beta Launch',
    summary: 'First customers invited',
    progress: 0.48,
    date: '2024-03-21',
  },
  {
    id: 'ga-release',
    label: 'GA Release',
    summary: 'Public launch window',
    progress: 0.72,
    date: '2024-04-08',
  },
  {
    id: 'adoption-target',
    label: 'Adoption Target',
    summary: '50% active usage goal',
    progress: 0.9,
    date: '2024-04-30',
  },
]

function App() {
  const [tasks, setTasks] = useState(INITIAL_TASKS)
  const [selectedTaskId, setSelectedTaskId] = useState(INITIAL_TASKS[0]?.id ?? null)
  const [newTaskName, setNewTaskName] = useState('')
  const [timelineBounds, setTimelineBounds] = useState(() => ({ ...DEFAULT_TIMELINE }))
  const [touchpoints, setTouchpoints] = useState(() =>
    INITIAL_TOUCHPOINTS.map((point) => {
      const progressFromDate = point.date
        ? computeProgressForDate(point.date, DEFAULT_TIMELINE.startDate, DEFAULT_TIMELINE.endDate)
        : null
      const normalizedProgress = Number.isFinite(progressFromDate)
        ? clamp(progressFromDate)
        : clamp(point.progress ?? 0.5)
      const derivedDate =
        point.date ??
        computeDateForProgress(
          normalizedProgress,
          DEFAULT_TIMELINE.startDate,
          DEFAULT_TIMELINE.endDate,
        )
      return {
        ...point,
        progress: normalizedProgress,
        date: derivedDate,
      }
    }),
  )
  const [newTouchpoint, setNewTouchpoint] = useState({
    label: '',
    summary: '',
    progress: 50,
  })

  const totals = useMemo(() => {
    const initial = {
      uphill: { count: 0, value: 0, cost: 0 },
      downhill: { count: 0, value: 0, cost: 0 },
    }
    return tasks.reduce((acc, task) => {
      const bucket = task.progress < 0.5 ? 'uphill' : 'downhill'
      acc[bucket].count += 1
      acc[bucket].value += task.value ?? 0
      acc[bucket].cost += task.cost ?? 0
      return acc
    }, initial)
  }, [tasks])

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  const upcomingTouchpointId = useMemo(() => {
    if (!selectedTask) return null
    const upcoming = [...touchpoints]
      .filter((point) => point.progress > selectedTask.progress)
      .sort((a, b) => a.progress - b.progress)[0]
    return upcoming?.id ?? null
  }, [selectedTask, touchpoints])

  const upcomingTouchpoint = useMemo(
    () => touchpoints.find((point) => point.id === upcomingTouchpointId) ?? null,
    [touchpoints, upcomingTouchpointId],
  )

  const newTouchpointProgressRatio = clamp(
    Number.isFinite(newTouchpoint.progress) ? newTouchpoint.progress / 100 : 0.5,
  )
  const newTouchpointDateLabel = formatDisplayDate(
    computeDateForProgress(
      newTouchpointProgressRatio,
      timelineBounds.startDate,
      timelineBounds.endDate,
    ),
  )

  const handleProgressChange = (id, progress) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, progress } : task,
      ),
    )
  }

  const handleSelectTask = (id) => {
    setSelectedTaskId(id)
  }

  const handleAddTask = (event) => {
    event.preventDefault()
    const name = newTaskName.trim()
    if (!name) return

    setTasks((prev) => {
      const nextId = prev.length ? Math.max(...prev.map((item) => item.id)) + 1 : 1
      const nextTasks = [
        ...prev,
        { id: nextId, name, progress: 0.12, value: 0, cost: 0 },
      ]
      setSelectedTaskId(nextId)
      return nextTasks
    })
    setNewTaskName('')
  }

  const handleTaskFinancialChange = (id, field, rawValue) => {
    const numericValue = Number(rawValue)
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              [field]: Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0,
            }
          : task,
      ),
    )
  }

  const handleTouchpointFieldChange = (id, field, value) => {
    setTouchpoints((prev) =>
      prev.map((point) =>
        point.id === id ? { ...point, [field]: value } : point,
      ),
    )
  }

  const handleTouchpointProgressChange = (id, progress) => {
    if (!Number.isFinite(progress)) {
      return
    }
    const normalized = clamp(progress)
    const nextDate = computeDateForProgress(
      normalized,
      timelineBounds.startDate,
      timelineBounds.endDate,
    )
    setTouchpoints((prev) =>
      prev.map((point) =>
        point.id === id
          ? { ...point, progress: normalized, date: nextDate }
          : point,
      ),
    )
  }

  const handleNewTouchpointChange = (field, value) => {
    setNewTouchpoint((prev) => ({
      ...prev,
      [field]: field === 'progress' ? Number(value) : value,
    }))
  }

  const handleAddTouchpoint = (event) => {
    event.preventDefault()
    const label = newTouchpoint.label.trim()
    const summary = newTouchpoint.summary.trim()
    if (!label) return

    const percentValue = Number(newTouchpoint.progress)
    const progress = clamp(Number.isFinite(percentValue) ? percentValue / 100 : 0.5)
    const computedDate = computeDateForProgress(
      progress,
      timelineBounds.startDate,
      timelineBounds.endDate,
    )

    const newPoint = {
      id: `touchpoint-${Date.now()}`,
      label,
      summary,
      date: computedDate,
      progress,
    }

    setTouchpoints((prev) => [...prev, newPoint])
    setNewTouchpoint({
      label: '',
      summary: '',
      progress: 50,
    })
  }

  const handleTimelineBoundsChange = (field, value) => {
    if (!value) {
      return
    }
    setTimelineBounds((prev) => {
      const next = normalizeTimeline({ ...prev, [field]: value })
      setTouchpoints((prevPoints) =>
        prevPoints.map((point) => ({
          ...point,
          date: computeDateForProgress(point.progress, next.startDate, next.endDate),
        })),
      )
      return next
    })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Hill Chart</h1>
          <p className="tagline">Track progress from figuring it out to executing.</p>
        </div>
        <dl className="summary-card">
          <div>
            <dt>Figuring it out</dt>
            <dd>{totals.uphill.count}</dd>
            <span className="summary-card__roi">
              {formatCurrency(totals.uphill.value)} value · {formatCurrency(totals.uphill.cost)} cost
              <em>{formatRoi(totals.uphill.value, totals.uphill.cost)}</em>
            </span>
          </div>
          <div>
            <dt>Executing</dt>
            <dd>{totals.downhill.count}</dd>
            <span className="summary-card__roi">
              {formatCurrency(totals.downhill.value)} value · {formatCurrency(totals.downhill.cost)} cost
              <em>{formatRoi(totals.downhill.value, totals.downhill.cost)}</em>
            </span>
          </div>
        </dl>
      </header>

      <main className="app-layout">
        <section className="chart-panel">
          <HillChart
            tasks={tasks}
            selectedTaskId={selectedTaskId}
            onSelect={handleSelectTask}
            onProgressChange={handleProgressChange}
            onTouchpointProgressChange={handleTouchpointProgressChange}
            touchpoints={touchpoints}
            highlightedTouchpointId={upcomingTouchpointId}
          />
        </section>

        <aside className="details-panel">
          <section className="tasks-card">
            <div className="tasks-card__header">
              <h2>Tracked tasks</h2>
              <span>{tasks.length}</span>
            </div>
            <ul className="tasks">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className={[
                    'task-item',
                    task.id === selectedTaskId && 'is-active',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <button
                    type="button"
                    className="task-item__button"
                    onClick={() => handleSelectTask(task.id)}
                  >
                    <span className="task-item__name">{task.name}</span>
                    <span
                      className={[
                        'task-item__status',
                        task.progress < 0.5 ? 'status-uphill' : 'status-downhill',
                      ].join(' ')}
                    >
                      {task.progress < 0.5 ? 'Figuring it out' : 'Executing'}
                    </span>
                  </button>
                  {task.id === selectedTaskId ? (
                    <div className="task-finance">
                      <div className="task-finance__header">
                        <h3>Value & Cost</h3>
                        <span>{formatRoi(task.value ?? 0, task.cost ?? 0)}</span>
                      </div>
                      <div className="task-finance__grid">
                        <label className="task-finance__field">
                          <span>Expected value</span>
                          <input
                            type="number"
                            min="0"
                            step="1000"
                            value={task.value ?? 0}
                            onChange={(event) =>
                              handleTaskFinancialChange(task.id, 'value', event.target.value)
                            }
                          />
                        </label>
                        <label className="task-finance__field">
                          <span>Investment cost</span>
                          <input
                            type="number"
                            min="0"
                            step="1000"
                            value={task.cost ?? 0}
                            onChange={(event) =>
                              handleTaskFinancialChange(task.id, 'cost', event.target.value)
                            }
                          />
                        </label>
                      </div>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>

            <form className="add-task-form" onSubmit={handleAddTask}>
              <label htmlFor="new-task">Add another task</label>
              <div className="add-task-form__controls">
                <input
                  id="new-task"
                  type="text"
                  value={newTaskName}
                  placeholder="Notification: Delivery"
                  onChange={(event) => setNewTaskName(event.target.value)}
                />
                <button type="submit" className="secondary-button">
                  Add
                </button>
              </div>
            </form>
          </section>

          <section className="ttv-card">
            <div className="ttv-card__header">
              <h2>Time to Value milestones</h2>
              {selectedTask && upcomingTouchpoint ? (
                <p className="ttv-card__hint">
                  Next up for <strong>{selectedTask.name}</strong>: {upcomingTouchpoint.label}
                  {upcomingTouchpoint.date ? (
                    <span className="ttv-card__hint-date">
                      {' '}
                      · {formatDisplayDate(upcomingTouchpoint.date)}
                    </span>
                  ) : null}
                </p>
              ) : (
                <p className="ttv-card__hint">
                  Keep milestones aligned with customer value moments.
                </p>
              )}
            </div>

            <div className="ttv-card__bounds">
              <label className="ttv-card__bounds-field">
                <span>Timeline start</span>
                <input
                  type="date"
                  value={timelineBounds.startDate}
                  onChange={(event) => handleTimelineBoundsChange('startDate', event.target.value)}
                />
              </label>
              <label className="ttv-card__bounds-field">
                <span>Timeline end</span>
                <input
                  type="date"
                  value={timelineBounds.endDate}
                  onChange={(event) => handleTimelineBoundsChange('endDate', event.target.value)}
                />
              </label>
            </div>

            <ul className="ttv-card__list">
              {touchpoints.map((point) => {
                const percent = Number.isFinite(point.progress)
                  ? Math.round(point.progress * 100)
                  : 0
                const isHighlighted = point.id === upcomingTouchpointId
                return (
                  <li
                    key={point.id}
                    className={[
                      'ttv-touchpoint',
                      isHighlighted && 'is-highlighted',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="ttv-touchpoint__row">
                      <label className="ttv-touchpoint__field">
                        <span>Label</span>
                        <input
                          type="text"
                          value={point.label}
                          onChange={(event) =>
                            handleTouchpointFieldChange(point.id, 'label', event.target.value)
                          }
                        />
                      </label>
                    </div>

                    <label className="ttv-touchpoint__field">
                      <span>Summary</span>
                      <input
                        type="text"
                        value={point.summary}
                        onChange={(event) =>
                          handleTouchpointFieldChange(point.id, 'summary', event.target.value)
                        }
                        placeholder="Why this milestone matters"
                      />
                    </label>

                    <div className="ttv-touchpoint__placement">
                      <div className="ttv-touchpoint__placement-meta">
                        <span className="ttv-touchpoint__percent">{percent}% along the hill</span>
                        {point.date ? (
                          <span className="ttv-touchpoint__date">
                            {formatDisplayDate(point.date)}
                          </span>
                        ) : null}
                      </div>
                      <span className="ttv-touchpoint__hint">Drag the marker to adjust</span>
                    </div>
                  </li>
                )
              })}
            </ul>

            <form className="add-touchpoint-form" onSubmit={handleAddTouchpoint}>
              <label htmlFor="new-touchpoint-label">Add milestone</label>
              <div className="add-touchpoint-form__grid">
                <input
                  id="new-touchpoint-label"
                  type="text"
                  value={newTouchpoint.label}
                  onChange={(event) => handleNewTouchpointChange('label', event.target.value)}
                  placeholder="Launch announcement"
                />
                <input
                  type="text"
                  value={newTouchpoint.summary}
                  onChange={(event) => handleNewTouchpointChange('summary', event.target.value)}
                  placeholder="Who benefits?"
                />
              </div>
              <div className="add-touchpoint-form__controls">
                <div className="add-touchpoint-form__slider">
                  <input
                    id="new-touchpoint-progress"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={newTouchpoint.progress}
                    onChange={(event) =>
                      handleNewTouchpointChange('progress', Number(event.target.value))
                    }
                  />
                  <div className="add-touchpoint-form__slider-info">
                    <span>{Math.round(newTouchpoint.progress)}% along the hill</span>
                    {newTouchpointDateLabel ? (
                      <span className="add-touchpoint-form__date">{newTouchpointDateLabel}</span>
                    ) : null}
                  </div>
                </div>
                <button type="submit" className="secondary-button">
                  Add milestone
                </button>
              </div>
            </form>
          </section>
        </aside>
      </main>
    </div>
  )
}

function HillChart({
  tasks,
  onProgressChange,
  onSelect,
  selectedTaskId,
  touchpoints,
  highlightedTouchpointId,
  onTouchpointProgressChange,
}) {
  const svgRef = useRef(null)
  const [draggingId, setDraggingId] = useState(null)
  const width = 720
  const height = 360
  const paddingX = 36
  const paddingY = 28
  const baseY = height - paddingY
  const amplitude = height * 0.52

  const hillPoints = useMemo(() => {
    const points = []
    const samples = 72
    for (let index = 0; index <= samples; index += 1) {
      const progress = index / samples
      points.push(
        hillPoint({
          progress,
          width,
          paddingX,
          baseY,
          amplitude,
        }),
      )
    }
    return points
  }, [width, paddingX, baseY, amplitude])

  const hillPath = useMemo(() => {
    if (hillPoints.length === 0) {
      return ''
    }
    return hillPoints
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ')
  }, [hillPoints])

  const handlePointerDown = (event, task) => {
    event.preventDefault()
    setDraggingId(task.id)
    onSelect(task.id)
    event.target.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event) => {
    if (!draggingId || !svgRef.current) return
    const bounds = svgRef.current.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const normalized = clamp(
      (x - paddingX) / (width - paddingX * 2),
    )
    onProgressChange(draggingId, normalized)
  }

  const handlePointerUp = (event) => {
    if (!draggingId) return
    event.target.releasePointerCapture(event.pointerId)
    setDraggingId(null)
  }

  return (
    <div className="hill-chart">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Hill chart with draggable task markers"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <defs>
          <linearGradient id="hill-gradient" x1="0%" x2="100%" y1="0%" y2="0%">
            <stop offset="0%" stopColor="#f8d28c" />
            <stop offset="50%" stopColor="#f6b15d" />
            <stop offset="100%" stopColor="#7ed7b5" />
          </linearGradient>
        </defs>
        <path
          d={hillPath}
          fill="none"
          stroke="#d0d1d4"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d={`${hillPath} L ${width - paddingX} ${baseY + 40} L ${paddingX} ${baseY + 40} Z`}
          fill="url(#hill-gradient)"
          opacity="0.3"
        />

        {tasks.map((task) => {
          const { x, y } = hillPoint({
            progress: task.progress,
            width,
            paddingX,
            baseY,
            amplitude,
          })
          const isActive = task.id === selectedTaskId
          const color = task.progress < 0.5 ? '#f59731' : '#20b17f'
          return (
            <g
              key={task.id}
              className={[
                'hill-dot',
                isActive && 'hill-dot--active',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <circle
                cx={x}
                cy={y}
                r={isActive ? 16 : 12}
                fill={color}
                stroke={isActive ? '#1f2933' : '#ffffff'}
                strokeWidth={isActive ? 4 : 3}
                onPointerDown={(event) => handlePointerDown(event, task)}
                onPointerUp={handlePointerUp}
              />
              <text
                x={x}
                y={y - 22}
                textAnchor="middle"
                className="hill-label"
              >
                {task.name}
              </text>
            </g>
          )
        })}
      </svg>
      <TTVSwimlane
        touchpoints={touchpoints}
        width={width}
        paddingX={paddingX}
        highlightedTouchpointId={highlightedTouchpointId}
        onProgressChange={onTouchpointProgressChange}
      />
    </div>
  )
}

function hillPoint({ progress, width, paddingX, baseY, amplitude }) {
  const clamped = clamp(progress)
  const chartWidth = width - paddingX * 2
  const x = paddingX + clamped * chartWidth
  const y = baseY - bellCurveHeight(clamped) * amplitude
  return { x, y }
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

function parseISODate(value) {
  if (!value) {
    return null
  }
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) {
    return null
  }
  return new Date(Date.UTC(year, month - 1, day))
}

function formatISODate(date) {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function computeDateForProgress(progress, startISO, endISO) {
  const startDate = parseISODate(startISO)
  const endDate = parseISODate(endISO)
  if (!startDate || !endDate) {
    return ''
  }
  const totalDays = Math.max(0, Math.round((endDate.getTime() - startDate.getTime()) / MS_PER_DAY))
  if (totalDays === 0) {
    return formatISODate(startDate)
  }
  const clampedProgress = clamp(progress ?? 0.5)
  const offsetDays = Math.round(totalDays * clampedProgress)
  const targetDate = new Date(startDate)
  targetDate.setUTCDate(startDate.getUTCDate() + offsetDays)
  if (targetDate.getTime() > endDate.getTime()) {
    return formatISODate(endDate)
  }
  return formatISODate(targetDate)
}

function computeProgressForDate(dateISO, startISO, endISO) {
  const startDate = parseISODate(startISO)
  const endDate = parseISODate(endISO)
  const targetDate = parseISODate(dateISO)
  if (!startDate || !endDate || !targetDate) {
    return 0.5
  }
  const totalDuration = endDate.getTime() - startDate.getTime()
  if (totalDuration <= 0) {
    return 0
  }
  const elapsed = targetDate.getTime() - startDate.getTime()
  return clamp(elapsed / totalDuration)
}

function formatDisplayDate(value) {
  const date = parseISODate(value)
  if (!date) {
    return ''
  }
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: '2-digit',
  })
}

function normalizeTimeline(bounds) {
  const startDate = parseISODate(bounds.startDate)
  const endDate = parseISODate(bounds.endDate)
  if (!startDate || !endDate) {
    return bounds
  }
  if (startDate.getTime() <= endDate.getTime()) {
    return bounds
  }
  return {
    startDate: bounds.endDate,
    endDate: bounds.startDate,
  }
}

function bellCurveHeight(progress) {
  const clamped = clamp(progress)
  const center = 0.5
  const sigma = 0.18
  const variance = sigma * sigma
  const gaussian = Math.exp(-((clamped - center) ** 2) / (2 * variance))
  const edgeGaussian = Math.exp(-((0 - center) ** 2) / (2 * variance))
  const normalized = (gaussian - edgeGaussian) / (1 - edgeGaussian)
  return clamp(normalized, 0, 1)
}

function TTVSwimlane({
  touchpoints,
  width,
  paddingX,
  highlightedTouchpointId,
  onProgressChange,
}) {
  if (!touchpoints || touchpoints.length === 0) {
    return null
  }

  const trackRef = useRef(null)
  const [draggingId, setDraggingId] = useState(null)
  const paddingRatio = width > 0 ? paddingX / width : 0
  const usableRatio = Math.max(0, 1 - paddingRatio * 2)

  const getNormalizedFromClientX = (clientX) => {
    if (!trackRef.current) return null
    const bounds = trackRef.current.getBoundingClientRect()
    const trackWidth = bounds.width
    if (trackWidth <= 0) return null
    const paddingPx = paddingRatio * trackWidth
    const usablePx = trackWidth - paddingPx * 2
    if (usablePx <= 0) return null
    const raw = (clientX - bounds.left - paddingPx) / usablePx
    return clamp(raw)
  }

  const commitPosition = (pointId, clientX) => {
    if (!onProgressChange) return
    const normalized = getNormalizedFromClientX(clientX)
    if (normalized === null) return
    onProgressChange(pointId, normalized)
  }

  const handlePointerDown = (event, pointId) => {
    event.preventDefault()
    setDraggingId(pointId)
    commitPosition(pointId, event.clientX)
    if (event.currentTarget?.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId)
    }
  }

  const handlePointerMove = (event) => {
    if (!draggingId) return
    commitPosition(draggingId, event.clientX)
  }

  const handlePointerUp = (event) => {
    if (!draggingId) return
    if (event.currentTarget?.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setDraggingId(null)
  }

  const handlePointerCancel = (event) => {
    if (event.currentTarget?.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setDraggingId(null)
  }

  return (
    <div className="ttv-swimlane" aria-label="Time to value swimlane">
      <div className="ttv-swimlane__axis">
        <span>Figuring it out</span>
        <span>Executing</span>
      </div>
      <div className="ttv-swimlane__track" ref={trackRef}>
        {touchpoints.map((point) => {
          const rawProgress = Number.isFinite(point.progress) ? point.progress : 0
          const clampedProgress = clamp(rawProgress)
          const leftPercent = clamp(paddingRatio + clampedProgress * usableRatio, 0, 1) * 100
          const isHighlighted = point.id === highlightedTouchpointId
          const dateLabel = formatDisplayDate(point.date)
          const percentValue = Number.isFinite(clampedProgress)
            ? Math.round(clampedProgress * 100)
            : 0

          return (
            <div key={point.id} className="ttv-lane">
              <div
                className={[
                  'ttv-marker',
                  isHighlighted && 'ttv-marker--highlighted',
                  draggingId === point.id && 'ttv-marker--dragging',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ left: `${leftPercent}%` }}
                role="slider"
                tabIndex={0}
                aria-label={point.label || 'Touchpoint'}
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuenow={Number.isFinite(clampedProgress) ? clampedProgress : 0}
                aria-valuetext={`${percentValue}% along the hill${
                  dateLabel ? `, ${dateLabel}` : ''
                }`}
                onPointerDown={(event) => handlePointerDown(event, point.id)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                onKeyDown={(event) => {
                  if (!onProgressChange) return
                  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                    event.preventDefault()
                    const delta = event.key === 'ArrowLeft' ? -0.02 : 0.02
                    onProgressChange(point.id, clamp((point.progress ?? 0) + delta))
                  }
                }}
              >
                <span className="ttv-marker__line" aria-hidden="true" />
                <div className="ttv-marker__bubble">
                  <strong>{point.label}</strong>
                  <span>{point.summary}</span>
                  {dateLabel ? (
                    <footer>
                      <span>{dateLabel}</span>
                    </footer>
                  ) : null}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default App
