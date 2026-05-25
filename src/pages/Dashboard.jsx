import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquare, Code2, CheckSquare, FolderOpen, Activity, Clock, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useChatStore } from '../stores/chatStore'
import { useTaskStore } from '../stores/taskStore'
import api from '../services/api'
import { formatDistanceToNow } from 'date-fns'
import { Avatar } from '../components/layout/Sidebar'

export default function Dashboard() {
  const { user, partner } = useAuth()
  const { messages } = useChatStore()
  const { tasks } = useTaskStore()
  const navigate = useNavigate()
  const [files, setFiles] = useState([])
  const [codeSessions, setCodeSessions] = useState([])
  const [loadingFiles, setLoadingFiles] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [filesRes, codeRes] = await Promise.all([
          api.get('/files/'),
          api.get('/code/sessions/'),
        ])
        setFiles(filesRes.data.results || filesRes.data)
        setCodeSessions(codeRes.data.results || codeRes.data)
      } catch {}
      setLoadingFiles(false)
    }
    fetchData()
  }, [])

  const recentMessages = messages.slice(-5).reverse()
  const activeTasks = tasks.filter(t => t.status !== 'complete')
  const completedTasks = tasks.filter(t => t.status === 'complete')

  const now = new Date().getHours()
  const greeting = now < 12 ? 'Good morning' : now < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '28px 32px' }}>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>
              {greeting}, <span style={{ background: 'linear-gradient(135deg, #818cf8, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{user?.display_name || user?.username}</span> 👋
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              Here's what's happening in your workspace
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              padding: '6px 14px',
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
              borderRadius: 8,
              fontSize: 12,
              color: '#34d399',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse-dot 2s infinite' }} />
              System Online
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}
      >
        {[
          { icon: MessageSquare, label: 'Messages', value: messages.length, color: '#6366f1', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.2)', onClick: () => navigate('/chat') },
          { icon: CheckSquare, label: 'Active Tasks', value: activeTasks.length, color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.2)', onClick: () => navigate('/tasks') },
          { icon: FolderOpen, label: 'Shared Files', value: files.length, color: '#06b6d4', bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.2)', onClick: () => navigate('/files') },
          { icon: Code2, label: 'Code Sessions', value: codeSessions.length, color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.2)', onClick: () => navigate('/code') },
        ].map(({ icon: Icon, label, value, color, bg, border, onClick }) => (
          <motion.div
            key={label}
            whileHover={{ scale: 1.02, y: -2 }}
            onClick={onClick}
            style={{
              background: bg,
              border: `1px solid ${border}`,
              borderRadius: 16,
              padding: '20px 22px',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ padding: 8, borderRadius: 10, background: `${bg}`, border: `1px solid ${border}` }}>
                <Icon size={20} color={color} />
              </div>
              <Activity size={14} color={color} style={{ opacity: 0.5 }} />
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: color, lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* Two-column: Recent Chat + Partner Status */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Recent Chat */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 16, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquare size={16} color="var(--accent-blue)" />
              <span style={{ fontWeight: 600, fontSize: 15 }}>Recent Messages</span>
            </div>
            <button onClick={() => navigate('/chat')} className="btn btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}>
              Open Chat →
            </button>
          </div>
          {recentMessages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: '24px 0' }}>
              No messages yet. Start a conversation!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentMessages.map(msg => (
                <div key={msg.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: msg.sender?.avatar_color || '#6366f1',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0,
                  }}>
                    {msg.sender?.username?.slice(0,2)?.toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{msg.sender?.username}</span>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <div style={{
                      fontSize: 13, color: msg.is_deleted ? 'var(--text-disabled)' : 'var(--text-secondary)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      fontStyle: msg.is_deleted ? 'italic' : 'normal',
                    }}>
                      {msg.message_type === 'code' ? '📄 Code snippet' : msg.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Partner Status */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 16, padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Zap size={16} color="var(--accent-purple)" />
            Partner Status
          </div>
          {partner && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, paddingTop: 8 }}>
              <div style={{ position: 'relative' }}>
                <Avatar user={partner} size={64} />
                <span style={{
                  position: 'absolute', bottom: 2, right: 2,
                  width: 14, height: 14, borderRadius: '50%',
                  background: partner.is_online ? '#10b981' : '#334155',
                  border: '2px solid var(--bg-primary)',
                  boxShadow: partner.is_online ? '0 0 10px rgba(16,185,129,0.5)' : 'none',
                }} />
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{partner.display_name || partner.username}</div>
                <div style={{ fontSize: 13, color: partner.is_online ? '#34d399' : 'var(--text-muted)', marginTop: 4 }}>
                  {partner.is_online ? '🟢 Online now' : partner.last_seen
                    ? `Last seen ${formatDistanceToNow(new Date(partner.last_seen), { addSuffix: true })}`
                    : '⚫ Offline'
                  }
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Active Tasks */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 16, padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckSquare size={16} color="var(--accent-orange)" />
            <span style={{ fontWeight: 600, fontSize: 15 }}>Active Tasks</span>
            {activeTasks.length > 0 && <span className="badge badge-yellow">{activeTasks.length}</span>}
          </div>
          <button onClick={() => navigate('/tasks')} className="btn btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}>
            View Board →
          </button>
        </div>
        {activeTasks.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: '16px 0' }}>
            No active tasks. You're all caught up! ✅
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {activeTasks.slice(0, 6).map(task => (
              <div key={task.id} style={{
                padding: '12px 14px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 10,
                borderLeft: `3px solid ${task.status === 'working' ? 'var(--accent-blue)' : 'var(--accent-yellow)'}`,
              }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {task.title}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className={`badge ${task.status === 'working' ? 'badge-blue' : 'badge-yellow'}`}>
                    {task.status}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{task.priority}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}
