import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, MessageSquare, Code2, CheckSquare,
  FolderOpen, Settings, LogOut, Wifi, WifiOff
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { useCallStore } from '../../stores/callStore'
import CallControls from '../calls/CallControls'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/code', icon: Code2, label: 'Code Editor' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { to: '/files', icon: FolderOpen, label: 'Files' },
]

export default function Sidebar() {
  const { user, partner, logout } = useAuth()
  const { connected } = useSocket()
  const { isInCall } = useCallStore()

  const allConnected = Object.values(connected).every(Boolean)

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div style={{
        padding: '20px 16px 16px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', gap: 12
      }}>
        <div style={{
          width: 36, height: 36,
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          borderRadius: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18,
          boxShadow: '0 0 20px rgba(99,102,241,0.4)',
          flexShrink: 0,
        }}>⚡</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em', background: 'linear-gradient(135deg, #818cf8, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            DuoCode
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            {allConnected
              ? <><Wifi size={10} color="var(--accent-green)" /> <span style={{ color: '#34d399' }}>Live</span></>
              : <><WifiOff size={10} color="var(--accent-red)" /> <span style={{ color: '#f87171' }}>Offline</span></>
            }
          </div>
        </div>
      </div>

      {/* Partner Status */}
      {partner && (
        <div style={{
          margin: '12px 10px',
          padding: '10px 12px',
          background: 'var(--bg-glass)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 10,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <Avatar user={partner} size={32} />
            <span style={{
              position: 'absolute', bottom: -1, right: -1,
              width: 10, height: 10, borderRadius: '50%',
              background: partner.is_online ? 'var(--accent-green)' : 'var(--text-disabled)',
              border: '2px solid var(--bg-primary)',
              boxShadow: partner.is_online ? '0 0 6px rgba(16,185,129,0.6)' : 'none',
            }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', truncate: true }}>{partner.display_name || partner.username}</div>
            <div style={{ fontSize: 11, color: partner.is_online ? '#34d399' : 'var(--text-muted)' }}>
              {partner.is_online ? 'Online' : 'Offline'}
            </div>
          </div>
          {/* Quick call buttons */}
          <CallControls compact />
        </div>
      )}

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '8px 10px', overflowY: 'auto' }}>
        {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 12px',
              borderRadius: 9,
              marginBottom: 2,
              fontSize: 14,
              fontWeight: isActive ? 600 : 400,
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isActive ? 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.1))' : 'transparent',
              border: isActive ? '1px solid rgba(99,102,241,0.2)' : '1px solid transparent',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={18} style={{ color: isActive ? '#818cf8' : 'var(--text-muted)', flexShrink: 0 }} />
                <span>{label}</span>
                {isActive && (
                  <motion.div layoutId="nav-indicator" style={{
                    marginLeft: 'auto',
                    width: 6, height: 6, borderRadius: '50%',
                    background: 'var(--accent-blue)',
                    boxShadow: '0 0 8px rgba(99,102,241,0.8)',
                  }} />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom: User + Settings */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', padding: '12px 10px' }}>
        <NavLink
          to="/settings"
          style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '9px 12px', borderRadius: 9, marginBottom: 6,
            fontSize: 14, fontWeight: 400,
            color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
            background: isActive ? 'rgba(99,102,241,0.1)' : 'transparent',
            textDecoration: 'none', transition: 'all 0.15s',
          })}
        >
          <Settings size={18} style={{ color: 'var(--text-muted)' }} />
          <span>Settings</span>
        </NavLink>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px' }}>
          <Avatar user={user} size={32} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.display_name || user?.username}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>@{user?.username}</div>
          </div>
          <button
            onClick={logout}
            className="btn btn-ghost btn-icon-sm"
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  )
}

function Avatar({ user, size = 36 }) {
  const initials = user?.display_name?.slice(0, 2)?.toUpperCase() || user?.username?.slice(0, 2)?.toUpperCase() || '??'
  return user?.avatar_url
    ? <img src={user.avatar_url} alt={user.username} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
    : (
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: user?.avatar_color || '#6366f1',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.35, fontWeight: 700, color: 'white',
        flexShrink: 0,
      }}>
        {initials}
      </div>
    )
}

export { Avatar }
