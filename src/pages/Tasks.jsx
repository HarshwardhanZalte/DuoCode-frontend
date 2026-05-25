import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus, Edit2, Trash2, X, Calendar, Flag, GripVertical, CheckSquare } from 'lucide-react'
import { useTaskStore } from '../stores/taskStore'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const COLUMNS = [
  { id: 'pending', label: 'To Do', color: '#eab308', badge: 'badge-yellow', border: 'kanban-col-pending' },
  { id: 'working', label: 'In Progress', color: '#6366f1', badge: 'badge-blue', border: 'kanban-col-working' },
  { id: 'complete', label: 'Done', color: '#10b981', badge: 'badge-green', border: 'kanban-col-complete' },
]

const PRIORITIES = [
  { value: 'low', label: 'Low', color: '#64748b' },
  { value: 'medium', label: 'Medium', color: '#f97316' },
  { value: 'high', label: 'High', color: '#ef4444' },
]

export default function Tasks() {
  const { tasks, setTasks, addTask, updateTask, deleteTask } = useTaskStore()
  const { sendTaskMessage } = useSocket()
  const { user } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [editTask, setEditTask] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', status: 'pending', priority: 'medium', due_date: '' })
  const [activeId, setActiveId] = useState(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/tasks/')
        setTasks(data.results || data)
      } catch {}
    }
    load()
  }, [])

  const openNew = (status = 'pending') => {
    setEditTask(null)
    setForm({ title: '', description: '', status, priority: 'medium', due_date: '' })
    setShowModal(true)
  }

  const openEdit = (task) => {
    setEditTask(task)
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      due_date: task.due_date ? task.due_date.slice(0, 10) : '',
    })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return toast.error('Title is required')
    try {
      if (editTask) {
        const { data } = await api.patch(`/tasks/${editTask.id}/`, form)
        updateTask(data)
        sendTaskMessage({ action: 'task_updated', task_id: editTask.id })
        toast.success('Task updated')
      } else {
        const { data } = await api.post('/tasks/', form)
        addTask(data)
        sendTaskMessage({ action: 'task_created', task_id: data.id })
        toast.success('Task created')
      }
      setShowModal(false)
    } catch { toast.error('Failed to save task') }
  }

  const handleDelete = async (task) => {
    try {
      await api.delete(`/tasks/${task.id}/`)
      deleteTask(task.id)
      sendTaskMessage({ action: 'task_deleted', task_id: task.id })
      toast.success('Task deleted')
    } catch { toast.error('Failed to delete task') }
  }

  const handleDragEnd = async ({ active, over }) => {
    setActiveId(null)
    if (!over || active.id === over.id) return

    // Determine if dropped on a column or a task
    const overIsColumn = COLUMNS.find(c => c.id === over.id)
    const targetStatus = overIsColumn ? over.id : tasks.find(t => t.id === over.id)?.status

    if (!targetStatus) return

    const task = tasks.find(t => t.id === active.id)
    if (!task || task.status === targetStatus) return

    const updated = { ...task, status: targetStatus }
    updateTask(updated)

    try {
      await api.patch(`/api/tasks/${task.id}/`, { status: targetStatus })
      sendTaskMessage({ action: 'task_updated', task_id: task.id })
    } catch { updateTask(task) }
  }

  const getByStatus = (status) =>
    tasks.filter(t => t.status === status).sort((a, b) => a.order - b.order)

  const activeTask = tasks.find(t => t.id === activeId)

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(8,11,20,0.6)', backdropFilter: 'blur(12px)', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CheckSquare size={20} color="var(--accent-blue)" />
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Task Board</h1>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>{tasks.length} total tasks</p>
          </div>
        </div>
        <motion.button
          className="btn btn-primary"
          onClick={() => openNew()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          style={{ gap: 6 }}
        >
          <Plus size={16} /> New Task
        </motion.button>
      </div>

      {/* Kanban Board */}
      <div style={{ flex: 1, overflowX: 'auto', overflowY: 'hidden', padding: '20px 24px' }}>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={({ active }) => setActiveId(active.id)} onDragEnd={handleDragEnd}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, height: '100%', minWidth: 700 }}>
            {COLUMNS.map(col => {
              const colTasks = getByStatus(col.id)
              return (
                <KanbanColumn
                  key={col.id}
                  column={col}
                  tasks={colTasks}
                  onAdd={() => openNew(col.id)}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                />
              )
            })}
          </div>

          <DragOverlay>
            {activeTask && <TaskCardDragging task={activeTask} />}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Task Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)}>
            <motion.div className="modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <h2 style={{ fontWeight: 700, fontSize: 18, margin: 0 }}>{editTask ? 'Edit Task' : 'New Task'}</h2>
                <button className="btn btn-ghost btn-icon-sm" onClick={() => setShowModal(false)}><X size={16} /></button>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Title *</label>
                  <input className="input" placeholder="Task title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} autoFocus />
                </div>

                <div>
                  <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Description</label>
                  <textarea className="input" placeholder="Optional description" value={form.description}
                    onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                    rows={3} style={{ resize: 'none' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Status</label>
                    <select className="input" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
                      {COLUMNS.map(c => <option key={c.id} value={c.id} style={{ background: '#0d1117' }}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Priority</label>
                    <select className="input" value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}>
                      {PRIORITIES.map(p => <option key={p.value} value={p.value} style={{ background: '#0d1117' }}>{p.label}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Due Date</label>
                  <input className="input" type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))}
                    style={{ colorScheme: 'dark' }} />
                </div>

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editTask ? 'Save Changes' : 'Create Task'}</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function KanbanColumn({ column, tasks, onAdd, onEdit, onDelete }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.02)',
      border: '1px solid var(--border-subtle)',
      borderTop: `3px solid ${column.color}`,
      borderRadius: 14,
      display: 'flex', flexDirection: 'column',
      maxHeight: '100%',
    }}>
      {/* Column header */}
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>{column.label}</span>
            <span className={`badge ${column.badge}`}>{tasks.length}</span>
          </div>
          <button className="btn btn-ghost btn-icon-sm" onClick={onAdd} title="Add task">
            <Plus size={15} />
          </button>
        </div>
      </div>

      {/* Tasks */}
      <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 10px' }}>
          {tasks.map(task => (
            <SortableTaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} />
          ))}
          {tasks.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--text-disabled)', fontSize: 13, padding: '20px 0' }}>
              No tasks here
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  )
}

function SortableTaskCard({ task, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })

  return (
    <motion.div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
        marginBottom: 8,
      }}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <TaskCard task={task} onEdit={onEdit} onDelete={onDelete} dragHandleProps={{ ...attributes, ...listeners }} />
    </motion.div>
  )
}

function TaskCard({ task, onEdit, onDelete, dragHandleProps }) {
  const priority = PRIORITIES.find(p => p.value === task.priority)

  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 10,
      padding: '12px 14px',
      cursor: 'grab',
      transition: 'border-color 0.15s, background 0.15s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-default)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
        <div {...dragHandleProps} style={{ color: 'var(--text-disabled)', marginTop: 2, cursor: 'grab', flexShrink: 0 }}>
          <GripVertical size={14} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: 4, wordBreak: 'break-word' }}>
            {task.title}
          </div>
          {task.description && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
              {task.description}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button className="btn btn-ghost btn-icon-sm" onClick={() => onEdit(task)}><Edit2 size={12} /></button>
          <button className="btn btn-ghost btn-icon-sm" style={{ color: 'var(--accent-red)' }} onClick={() => onDelete(task)}><Trash2 size={12} /></button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {priority && (
          <span style={{ fontSize: 10, fontWeight: 600, color: priority.color, display: 'flex', alignItems: 'center', gap: 3 }}>
            <Flag size={10} /> {priority.label}
          </span>
        )}
        {task.due_date && (
          <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
            <Calendar size={10} /> {format(new Date(task.due_date), 'MMM d')}
          </span>
        )}
      </div>
    </div>
  )
}

function TaskCardDragging({ task }) {
  return (
    <div style={{
      background: 'rgba(99,102,241,0.1)',
      border: '1px solid rgba(99,102,241,0.4)',
      borderRadius: 10, padding: '12px 14px',
      boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
    }}>
      <div style={{ fontSize: 13, fontWeight: 600 }}>{task.title}</div>
    </div>
  )
}
