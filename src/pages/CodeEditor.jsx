import { useEffect, useRef, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import Editor from '@monaco-editor/react'
import { Play, Plus, Save, Terminal, X, ChevronDown, ChevronRight, Code2, Loader2 } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const LANG_ICONS = { python: '🐍', javascript: '🟨', typescript: '🔷', cpp: '⚙️', html: '🌐', css: '🎨', json: '📋', markdown: '📝' }
const LANG_OPTIONS = ['python', 'javascript', 'typescript', 'cpp', 'html', 'css', 'json', 'markdown']

const STARTER_CODE = {
  python: '# Python\nprint("Hello from DuoCode! 🚀")\n',
  javascript: '// JavaScript\nconsole.log("Hello from DuoCode! 🚀");\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from DuoCode! 🚀" << endl;\n    return 0;\n}\n',
  typescript: '// TypeScript\nconst message: string = "Hello from DuoCode! 🚀";\nconsole.log(message);\n',
  html: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>Hello from DuoCode! 🚀</h1>\n</body>\n</html>\n',
}

export default function CodeEditor() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState([])
  const [activeSession, setActiveSession] = useState(null)
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('python')
  const [output, setOutput] = useState(null) // { stdout, stderr, exit_code, execution_time_ms }
  const [running, setRunning] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showConsole, setShowConsole] = useState(false)
  const [newSessionName, setNewSessionName] = useState('')
  const [showNewSession, setShowNewSession] = useState(false)
  const editorRef = useRef(null)

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      const { data } = await api.get('/code/sessions/')
      const list = data.results || data
      setSessions(list)
      if (list.length > 0 && !activeSession) {
        openSession(list[0])
      }
    } catch {}
  }

  const openSession = (session) => {
    setActiveSession(session)
    setCode(session.content_snapshot || STARTER_CODE[session.language] || '')
    setLanguage(session.language)
    setOutput(null)
  }

  const createSession = async () => {
    const name = newSessionName.trim() || 'Untitled Session'
    try {
      const { data } = await api.post('/code/sessions/', { title: name, language, content_snapshot: STARTER_CODE[language] || '' })
      setSessions(p => [data, ...p])
      openSession(data)
      setShowNewSession(false)
      setNewSessionName('')
      toast.success('New session created')
    } catch { toast.error('Failed to create session') }
  }

  const saveSession = async () => {
    if (!activeSession) return
    setSaving(true)
    try {
      await api.patch(`/code/sessions/${activeSession.id}/`, { content_snapshot: code })
      setSessions(p => p.map(s => s.id === activeSession.id ? { ...s, content_snapshot: code } : s))
      toast.success('Saved!')
    } catch { toast.error('Save failed') }
    setSaving(false)
  }

  const runCode = async () => {
    if (!code.trim()) return
    const canRun = ['python', 'javascript', 'cpp'].includes(language)
    if (!canRun) return toast.error(`${language} execution not supported`)
    setRunning(true)
    setShowConsole(true)
    setOutput(null)
    try {
      const { data } = await api.post('/code/execute/', {
        code,
        language,
        session_id: activeSession?.id,
      })
      setOutput(data)
    } catch { toast.error('Execution failed') }
    setRunning(false)
  }

  const handleEditorMount = (editor) => {
    editorRef.current = editor
    // Ctrl+S to save
    editor.addCommand(2097 /* Ctrl+S */, saveSession)
    // Ctrl+Enter to run
    editor.addCommand(2051 /* Ctrl+Enter */, runCode)
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Top bar */}
      <div style={{
        padding: '0 16px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', gap: 0,
        background: 'rgba(8,11,20,0.8)',
        flexShrink: 0, height: 44,
        overflowX: 'auto',
      }}>
        {/* Session tabs */}
        <div style={{ display: 'flex', flex: 1, height: '100%', overflowX: 'auto' }}>
          {sessions.map(session => (
            <button
              key={session.id}
              onClick={() => openSession(session)}
              style={{
                padding: '0 16px', height: '100%', border: 'none', cursor: 'pointer',
                background: activeSession?.id === session.id ? 'rgba(99,102,241,0.1)' : 'transparent',
                borderBottom: activeSession?.id === session.id ? '2px solid var(--accent-blue)' : '2px solid transparent',
                color: activeSession?.id === session.id ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: 13, fontWeight: activeSession?.id === session.id ? 600 : 400,
                display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap',
                transition: 'all 0.15s', fontFamily: 'inherit',
              }}
            >
              <span>{LANG_ICONS[session.language] || '📄'}</span>
              <span>{session.title}</span>
            </button>
          ))}
          <button
            onClick={() => setShowNewSession(true)}
            style={{
              padding: '0 12px', height: '100%', border: 'none', cursor: 'pointer',
              background: 'transparent', color: 'var(--text-muted)', fontSize: 18,
              display: 'flex', alignItems: 'center', transition: 'color 0.15s',
            }}
            title="New session"
          >
            +
          </button>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, paddingLeft: 12, borderLeft: '1px solid var(--border-subtle)' }}>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            style={{
              background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: 6,
              fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            {LANG_OPTIONS.map(l => <option key={l} value={l} style={{ background: '#0d1117' }}>{LANG_ICONS[l]} {l}</option>)}
          </select>

          <motion.button
            className="btn btn-ghost"
            onClick={saveSession}
            disabled={saving || !activeSession}
            style={{ fontSize: 12, padding: '5px 12px', height: 32 }}
            whileHover={{ scale: 1.02 }}
          >
            {saving ? <Loader2 size={14} style={{ animation: 'spin 0.7s linear infinite' }} /> : <Save size={14} />}
            Save
          </motion.button>

          <motion.button
            className="btn btn-primary"
            onClick={runCode}
            disabled={running || !['python', 'javascript', 'cpp'].includes(language)}
            style={{ fontSize: 12, padding: '5px 12px', height: 32 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            {running ? <Loader2 size={14} style={{ animation: 'spin 0.7s linear infinite' }} /> : <Play size={14} />}
            Run
          </motion.button>
        </div>
      </div>

      {/* New session modal */}
      {showNewSession && (
        <div className="modal-overlay" onClick={() => setShowNewSession(false)}>
          <motion.div className="modal" onClick={e => e.stopPropagation()} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <h3 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>New Code Session</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Session Name</label>
              <input className="input" placeholder="e.g. Algorithm Challenge" value={newSessionName}
                onChange={e => setNewSessionName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && createSession()}
                autoFocus />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Language</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {LANG_OPTIONS.map(l => (
                  <button key={l} onClick={() => setLanguage(l)}
                    style={{
                      padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13,
                      background: language === l ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.04)',
                      color: language === l ? 'var(--accent-blue-light)' : 'var(--text-secondary)',
                      border: language === l ? '1px solid rgba(99,102,241,0.3)' : '1px solid var(--border-subtle)',
                      fontFamily: 'inherit',
                    }}>
                    {LANG_ICONS[l]} {l}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowNewSession(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={createSession}>Create Session</button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Main editor area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {activeSession ? (
          <>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <Editor
                height="100%"
                language={language === 'cpp' ? 'cpp' : language}
                value={code}
                onChange={(val) => setCode(val || '')}
                onMount={handleEditorMount}
                theme="vs-dark"
                options={{
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  fontLigatures: true,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  renderLineHighlight: 'all',
                  lineNumbers: 'on',
                  glyphMargin: false,
                  folding: true,
                  lineDecorationsWidth: 8,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: 'on',
                  cursorBlinking: 'smooth',
                  cursorSmoothCaretAnimation: 'on',
                  smoothScrolling: true,
                }}
              />
            </div>

            {/* Console */}
            <div style={{ flexShrink: 0 }}>
              <button
                onClick={() => setShowConsole(!showConsole)}
                style={{
                  width: '100%', padding: '7px 16px', background: 'rgba(8,11,20,0.9)',
                  border: 'none', borderTop: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex',
                  alignItems: 'center', gap: 8, fontSize: 12, fontFamily: 'inherit',
                }}
              >
                <Terminal size={13} color={output?.exit_code === 0 ? 'var(--accent-green)' : output?.exit_code ? 'var(--accent-red)' : 'var(--text-muted)'} />
                <span>Console</span>
                {output && (
                  <span className={`badge ${output.exit_code === 0 ? 'badge-green' : 'badge-red'}`}>
                    {output.exit_code === 0 ? 'Success' : 'Error'} · {output.execution_time_ms}ms
                  </span>
                )}
                {running && <span style={{ color: 'var(--accent-blue)', animation: 'pulse-dot 1s infinite' }}>Running...</span>}
                <span style={{ marginLeft: 'auto' }}>{showConsole ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span>
              </button>

              {showConsole && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: 200 }}
                  style={{ overflow: 'hidden', background: '#0a0e1a', borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div style={{ height: 200, overflowY: 'auto', padding: '12px 16px', fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
                    {running && (
                      <div style={{ color: 'var(--accent-blue)' }}>⏳ Running {language} code...</div>
                    )}
                    {output && !running && (
                      <>
                        {output.stdout && (
                          <div>
                            <div style={{ color: '#475569', fontSize: 10, marginBottom: 4, textTransform: 'uppercase' }}>stdout</div>
                            <pre style={{ color: '#e2e8f0', margin: 0, whiteSpace: 'pre-wrap' }}>{output.stdout}</pre>
                          </div>
                        )}
                        {output.stderr && (
                          <div style={{ marginTop: output.stdout ? 12 : 0 }}>
                            <div style={{ color: '#475569', fontSize: 10, marginBottom: 4, textTransform: 'uppercase' }}>stderr</div>
                            <pre style={{ color: '#f87171', margin: 0, whiteSpace: 'pre-wrap' }}>{output.stderr}</pre>
                          </div>
                        )}
                        {!output.stdout && !output.stderr && (
                          <div style={{ color: 'var(--text-muted)' }}>No output.</div>
                        )}
                      </>
                    )}
                    {!output && !running && (
                      <div style={{ color: 'var(--text-muted)' }}>
                        Press <kbd style={{ background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 4 }}>Ctrl+Enter</kbd> or click <strong>Run</strong> to execute code.
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
            <Code2 size={56} color="var(--text-disabled)" strokeWidth={1} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>No code sessions yet</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>Create a session to start coding together</div>
              <button className="btn btn-primary" onClick={() => setShowNewSession(true)}>
                <Plus size={16} /> New Session
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
