import { useMemo, useRef, useState } from 'react'
import './App.css'

const INITIAL_TASKS = [
  { id: 1, name: 'Notification: Delivery', progress: 0.82 },
  { id: 2, name: 'Notification: Front-end UX', progress: 0.42 },
  { id: 3, name: 'Calendar Sync', progress: 0.64 },
  { id: 4, name: 'Audit Logs', progress: 0.18 },
]

function App() {
  const [tasks, setTasks] = useState(INITIAL_TASKS)
  const [selectedTaskId, setSelectedTaskId] = useState(INITIAL_TASKS[0]?.id ?? null)
  const [newTaskName, setNewTaskName] = useState('')

  const totals = useMemo(() => {
    const uphill = tasks.filter((task) => task.progress < 0.5).length
    const downhill = tasks.length - uphill
    return { uphill, downhill }
  }, [tasks])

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
      const nextTasks = [...prev, { id: nextId, name, progress: 0.12 }]
      setSelectedTaskId(nextId)
      return nextTasks
    })
    setNewTaskName('')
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
            <dd>{totals.uphill}</dd>
          </div>
          <div>
            <dt>Executing</dt>
            <dd>{totals.downhill}</dd>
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
        </aside>
      </main>
    </div>
  )
}

function HillChart({ tasks, onProgressChange, onSelect, selectedTaskId }) {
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

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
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

export default App
