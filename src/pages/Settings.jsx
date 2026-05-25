import { useState } from 'react'
import { motion } from 'framer-motion'
import { Settings as SettingsIcon, User, Palette, Bell, Shield, Save } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import toast from 'react-hot-toast'

const ACCENT_COLORS = [
  '#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f97316', '#ef4444', '#ec4899', '#eab308'
]

export default function Settings() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    bio: user?.bio || '',
    avatar_color: user?.avatar_color || '#6366f1',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const { data } = await api.patch('/auth/me/', form)
      updateUser(data)
      toast.success('Settings saved!')
    } catch {
      toast.error('Failed to save settings')
    }
    setSaving(false)
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '28px 32px' }}>
      <div style={{ maxWidth: 600 }}>
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <SettingsIcon size={22} color="var(--accent-blue)" />
            <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Settings</h1>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Customize your DuoCode experience</p>
        </motion.div>

        {/* Profile Section */}
        <Section icon={User} title="Profile" color="var(--accent-blue)">
          {/* Avatar preview */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: form.avatar_color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, fontWeight: 700, color: 'white',
              boxShadow: `0 0 20px ${form.avatar_color}60`,
            }}>
              {user?.username?.slice(0,2)?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>@{user?.username}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.email}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>First Name</label>
              <input className="input" value={form.first_name} onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} placeholder="First name" />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Last Name</label>
              <input className="input" value={form.last_name} onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} placeholder="Last name" />
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Bio</label>
            <textarea className="input" value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
              placeholder="Tell your partner a little about yourself..." rows={3} style={{ resize: 'none' }} />
          </div>
        </Section>

        {/* Appearance Section */}
        <Section icon={Palette} title="Appearance" color="var(--accent-purple)">
          <div>
            <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 12 }}>Avatar Color</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {ACCENT_COLORS.map(color => (
                <button key={color} onClick={() => setForm(p => ({ ...p, avatar_color: color }))}
                  style={{
                    width: 36, height: 36, borderRadius: '50%', background: color, border: 'none', cursor: 'pointer',
                    outline: form.avatar_color === color ? `3px solid white` : 'none',
                    outlineOffset: 2,
                    boxShadow: form.avatar_color === color ? `0 0 12px ${color}80` : 'none',
                    transition: 'all 0.15s',
                    transform: form.avatar_color === color ? 'scale(1.15)' : 'scale(1)',
                  }}
                />
              ))}
            </div>
          </div>
        </Section>

        {/* Info Section */}
        <Section icon={Shield} title="Account Info" color="var(--accent-green)">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'Username', value: user?.username },
              { label: 'Email', value: user?.email },
              { label: 'Account Type', value: 'Private Workspace Member' },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: 10 }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{value}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Save button */}
        <motion.button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          style={{ width: '100%', height: 46, fontSize: 15, marginTop: 4 }}
        >
          {saving ? '⏳ Saving...' : <><Save size={16} /> Save Settings</>}
        </motion.button>
      </div>
    </div>
  )
}

function Section({ icon: Icon, title, color, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 16,
        padding: '20px 22px',
        marginBottom: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={15} color={color} />
        </div>
        <span style={{ fontWeight: 700, fontSize: 15 }}>{title}</span>
      </div>
      {children}
    </motion.div>
  )
}
