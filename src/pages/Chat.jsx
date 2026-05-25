import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Paperclip, Smile, Search, Pin, X, Reply, Edit2,
  Trash2, Copy, Forward, MoreHorizontal, Code, Image, Hash
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { useChatStore } from '../stores/chatStore'
import api from '../services/api'
import { formatDistanceToNow, format } from 'date-fns'
import toast from 'react-hot-toast'

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉', '✅']

export default function Chat() {
  const { user } = useAuth()
  const { sendChatMessage } = useSocket()
  const { messages, setMessages, isTyping, setLoading } = useChatStore()

  const [input, setInput] = useState('')
  const [messageType, setMessageType] = useState('text')
  const [language, setLanguage] = useState('javascript')
  const [replyTo, setReplyTo] = useState(null)
  const [editingMessage, setEditingMessage] = useState(null)
  const [searchMode, setSearchMode] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [pinnedMessages, setPinnedMessages] = useState([])
  const [showPinned, setShowPinned] = useState(false)
  const [contextMenu, setContextMenu] = useState(null) // { x, y, message }
  const [emojiPicker, setEmojiPicker] = useState(null) // messageId
  const [typingTimeout, setTypingTimeout] = useState(null)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const fileInputRef = useRef(null)

  // Load history
  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/chat/messages/')
        setMessages(data.results || data)
        // Mark as seen
        sendChatMessage({ action: 'seen' })
      } catch {}
      setLoading(false)
    }
    const fetchPinned = async () => {
      try {
        const { data } = await api.get('/chat/messages/pinned/')
        setPinnedMessages(data.results || data)
      } catch {}
    }
    fetchMessages()
    fetchPinned()
  }, [])

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Mark seen when focused
  useEffect(() => {
    const handler = () => sendChatMessage({ action: 'seen' })
    window.addEventListener('focus', handler)
    return () => window.removeEventListener('focus', handler)
  }, [sendChatMessage])

  const handleTyping = () => {
    sendChatMessage({ action: 'typing', is_typing: true })
    if (typingTimeout) clearTimeout(typingTimeout)
    const t = setTimeout(() => sendChatMessage({ action: 'typing', is_typing: false }), 1500)
    setTypingTimeout(t)
  }

  const handleSend = () => {
    const text = input.trim()
    if (!text) return

    if (editingMessage) {
      sendChatMessage({ action: 'edit_message', message_id: editingMessage.id, content: text })
      setEditingMessage(null)
      setInput('')
      return
    }

    const payload = {
      action: 'send_message',
      content: text,
      message_type: messageType,
      language: messageType === 'code' ? language : '',
      reply_to: replyTo?.id || null,
    }
    sendChatMessage(payload)
    setInput('')
    setReplyTo(null)
    setMessageType('text')
    sendChatMessage({ action: 'typing', is_typing: false })
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleFileUpload = async (file) => {
    const formData = new FormData()
    formData.append('file', file)
    try {
      const { data } = await api.post('/files/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      const isImage = data.file_type === 'image'
      sendChatMessage({
        action: 'send_message',
        content: file.name,
        message_type: isImage ? 'image' : 'file',
        file_url: data.file_url,
        file_name: data.filename,
        file_size: data.size,
      })
      toast.success(`${isImage ? '🖼️' : '📎'} ${file.name} sent`)
    } catch {
      toast.error('Failed to upload file')
    }
  }

  const handleReact = (messageId, emoji) => {
    sendChatMessage({ action: 'react', message_id: messageId, emoji })
    setEmojiPicker(null)
  }

  const handlePin = (message) => {
    sendChatMessage({ action: 'pin', message_id: message.id })
    setContextMenu(null)
  }

  const handleDelete = (message) => {
    sendChatMessage({ action: 'delete_message', message_id: message.id })
    setContextMenu(null)
  }

  const handleEdit = (message) => {
    setEditingMessage(message)
    setInput(message.content)
    inputRef.current?.focus()
    setContextMenu(null)
  }

  const handleForward = (message) => {
    sendChatMessage({ action: 'forward', message_id: message.id })
    setContextMenu(null)
    toast.success('Message forwarded')
  }

  const handleSearch = async (q) => {
    setSearchQuery(q)
    if (!q) return setSearchResults([])
    try {
      const { data } = await api.get(`/chat/messages/search/?q=${encodeURIComponent(q)}`)
      setSearchResults(data)
    } catch {}
  }

  const onContextMenu = (e, message) => {
    e.preventDefault()
    setContextMenu({ x: Math.min(e.clientX, window.innerWidth - 200), y: Math.min(e.clientY, window.innerHeight - 250), message })
    setEmojiPicker(null)
  }

  // Group messages by date
  const groupedMessages = groupByDate(messages)

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}
      onClick={() => { setContextMenu(null); setEmojiPicker(null) }}
    >
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(8,11,20,0.6)',
        backdropFilter: 'blur(12px)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))',
            border: '1px solid rgba(99,102,241,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Hash size={18} color="var(--accent-blue)" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Private Chat</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{messages.length} messages</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {pinnedMessages.length > 0 && (
            <button className="btn btn-ghost btn-icon" onClick={() => setShowPinned(!showPinned)} title="Pinned messages">
              <Pin size={16} color={showPinned ? 'var(--accent-blue)' : undefined} />
            </button>
          )}
          <button className="btn btn-ghost btn-icon" onClick={() => setSearchMode(!searchMode)} title="Search messages">
            <Search size={16} />
          </button>
        </div>
      </div>

      {/* Search bar */}
      <AnimatePresence>
        {searchMode && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ borderBottom: '1px solid var(--border-subtle)', overflow: 'hidden' }}
          >
            <div style={{ padding: '10px 20px', display: 'flex', gap: 10, alignItems: 'center' }}>
              <Search size={15} color="var(--text-muted)" />
              <input
                className="input"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={e => handleSearch(e.target.value)}
                autoFocus
                style={{ flex: 1 }}
              />
              <button className="btn btn-ghost btn-icon-sm" onClick={() => { setSearchMode(false); setSearchQuery(''); setSearchResults([]) }}>
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pinned messages panel */}
      <AnimatePresence>
        {showPinned && pinnedMessages.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{
              borderBottom: '1px solid var(--border-subtle)',
              background: 'rgba(99,102,241,0.04)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '10px 20px' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-blue)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                📌 Pinned Messages
              </div>
              {pinnedMessages.map(pin => (
                <div key={pin.id} style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '6px 0', borderTop: '1px solid var(--border-subtle)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{pin.message.sender.username}:</strong> {pin.message.content.slice(0, 80)}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
        {searchMode && searchQuery ? (
          <div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{searchQuery}"
            </div>
            {searchResults.map(msg => (
              <MessageBubble key={msg.id} message={msg} user={user} onContextMenu={onContextMenu}
                onReact={handleReact} emojiPicker={emojiPicker} setEmojiPicker={setEmojiPicker}
                setReplyTo={setReplyTo} />
            ))}
          </div>
        ) : (
          <>
            {Object.entries(groupedMessages).map(([date, msgs]) => (
              <div key={date}>
                <DateSeparator date={date} />
                {msgs.map((msg, i) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    user={user}
                    onContextMenu={onContextMenu}
                    onReact={handleReact}
                    emojiPicker={emojiPicker}
                    setEmojiPicker={setEmojiPicker}
                    setReplyTo={setReplyTo}
                    showAvatar={i === 0 || msgs[i-1]?.sender?.id !== msg.sender?.id}
                  />
                ))}
              </div>
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="context-menu"
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={e => e.stopPropagation()}
          >
            <button className="context-menu-item" onClick={() => setReplyTo(contextMenu.message)}>
              <Reply size={14} /> Reply
            </button>
            <button className="context-menu-item" onClick={() => { navigator.clipboard.writeText(contextMenu.message.content); setContextMenu(null); toast.success('Copied!') }}>
              <Copy size={14} /> Copy
            </button>
            {contextMenu.message.sender?.id === user?.id && !contextMenu.message.is_deleted && (
              <button className="context-menu-item" onClick={() => handleEdit(contextMenu.message)}>
                <Edit2 size={14} /> Edit
              </button>
            )}
            <button className="context-menu-item" onClick={() => handleForward(contextMenu.message)}>
              <Forward size={14} /> Forward
            </button>
            <button className="context-menu-item" onClick={() => handlePin(contextMenu.message)}>
              <Pin size={14} /> Pin
            </button>
            {contextMenu.message.sender?.id === user?.id && (
              <button className="context-menu-item danger" onClick={() => handleDelete(contextMenu.message)}>
                <Trash2 size={14} /> Delete
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reply preview */}
      <AnimatePresence>
        {replyTo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ padding: '8px 20px', borderTop: '1px solid var(--border-subtle)', background: 'rgba(99,102,241,0.04)', flexShrink: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Reply size={13} color="var(--accent-blue)" />
                <span style={{ fontSize: 12, color: 'var(--accent-blue)' }}>Replying to</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{replyTo.sender?.username}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 200, whiteSpace: 'nowrap' }}>
                  {replyTo.content.slice(0, 50)}
                </span>
              </div>
              <button className="btn btn-ghost btn-icon-sm" onClick={() => setReplyTo(null)}><X size={12} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit preview */}
      <AnimatePresence>
        {editingMessage && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ padding: '8px 20px', borderTop: '1px solid var(--border-subtle)', background: 'rgba(234,179,8,0.04)', flexShrink: 0 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Edit2 size={13} color="var(--accent-yellow)" />
                <span style={{ fontSize: 12, color: 'var(--accent-yellow)' }}>Editing message</span>
              </div>
              <button className="btn btn-ghost btn-icon-sm" onClick={() => { setEditingMessage(null); setInput('') }}><X size={12} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input area */}
      <div style={{
        padding: '12px 20px 16px',
        borderTop: '1px solid var(--border-subtle)',
        background: 'rgba(8,11,20,0.6)',
        backdropFilter: 'blur(12px)',
        flexShrink: 0,
      }}>
        {/* Message type selector */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          {[
            { type: 'text', icon: '💬', label: 'Text' },
            { type: 'code', icon: '💻', label: 'Code' },
          ].map(({ type, icon, label }) => (
            <button
              key={type}
              onClick={() => setMessageType(type)}
              style={{
                fontSize: 11, padding: '4px 10px', borderRadius: 6, border: 'none', cursor: 'pointer',
                background: messageType === type ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.04)',
                color: messageType === type ? 'var(--accent-blue-light)' : 'var(--text-muted)',
                fontWeight: messageType === type ? 600 : 400,
                transition: 'all 0.15s',
              }}
            >
              {icon} {label}
            </button>
          ))}
          {messageType === 'code' && (
            <select
              value={language}
              onChange={e => setLanguage(e.target.value)}
              style={{
                fontSize: 11, padding: '4px 8px', borderRadius: 6,
                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              {['python', 'javascript', 'typescript', 'cpp', 'html', 'css', 'json'].map(l => (
                <option key={l} value={l} style={{ background: '#0d1117' }}>{l}</option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => fileInputRef.current?.click()} title="Attach file">
            <Paperclip size={18} />
          </button>
          <input type="file" ref={fileInputRef} style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) handleFileUpload(e.target.files[0]) }} />

          <div style={{ flex: 1, position: 'relative' }}>
            <textarea
              ref={inputRef}
              className="input"
              placeholder={messageType === 'code' ? `Write ${language} code...` : 'Type a message... (Enter to send, Shift+Enter for newline)'}
              value={input}
              onChange={e => { setInput(e.target.value); handleTyping() }}
              onKeyDown={handleKeyDown}
              rows={messageType === 'code' ? 4 : 1}
              style={{
                resize: 'none',
                fontFamily: messageType === 'code' ? "'JetBrains Mono', monospace" : 'inherit',
                fontSize: messageType === 'code' ? 13 : 14,
                lineHeight: 1.5,
                padding: '10px 14px',
              }}
            />
          </div>

          <motion.button
            className="btn btn-primary btn-icon"
            onClick={handleSend}
            disabled={!input.trim()}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{ width: 44, height: 44, flexShrink: 0 }}
          >
            <Send size={18} />
          </motion.button>
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ message, user, onContextMenu, onReact, emojiPicker, setEmojiPicker, setReplyTo, showAvatar = true }) {
  const isSent = message.sender?.id === user?.id || message.sender?.username === user?.username

  if (message.is_deleted) {
    return (
      <div style={{ display: 'flex', justifyContent: isSent ? 'flex-end' : 'flex-start', marginBottom: 4, padding: '2px 0' }}>
        <span style={{ fontSize: 12, color: 'var(--text-disabled)', fontStyle: 'italic', padding: '6px 12px' }}>
          🗑️ Message deleted
        </span>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: 'flex',
        flexDirection: isSent ? 'row-reverse' : 'row',
        alignItems: 'flex-end',
        gap: 8,
        marginBottom: 6,
        padding: '2px 0',
      }}
      onContextMenu={e => onContextMenu(e, message)}
    >
      {/* Avatar */}
      {!isSent && showAvatar && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
          background: message.sender?.avatar_color || '#6366f1',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 10, fontWeight: 700, color: 'white',
        }}>
          {message.sender?.username?.slice(0,2)?.toUpperCase()}
        </div>
      )}
      {!isSent && !showAvatar && <div style={{ width: 28, flexShrink: 0 }} />}

      <div style={{ maxWidth: '72%' }}>
        {/* Forwarded */}
        {message.forwarded_from_message && (
          <div style={{ fontSize: 11, color: 'var(--accent-blue)', marginBottom: 4, opacity: 0.7 }}>
            ↗ Forwarded from {message.forwarded_from_message.sender}
          </div>
        )}
        {/* Reply reference */}
        {message.reply_to_message && (
          <div style={{
            fontSize: 12, padding: '5px 10px',
            background: 'rgba(255,255,255,0.04)',
            borderLeft: '2px solid var(--accent-blue)',
            borderRadius: '6px 6px 0 0',
            color: 'var(--text-muted)',
            marginBottom: 2,
          }}>
            <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>{message.reply_to_message.sender} </span>
            {message.reply_to_message.content?.slice(0, 60)}
          </div>
        )}

        {/* Bubble */}
        <div
          className={isSent ? 'bubble-sent' : 'bubble-received'}
          style={{ padding: message.message_type === 'code' ? '10px 14px' : '8px 12px', position: 'relative' }}
        >
          {message.message_type === 'code' ? (
            <CodeBlock content={message.content} language={message.language} />
          ) : message.message_type === 'image' ? (
            <div>
              <img src={message.file_url} alt={message.file_name} style={{ maxWidth: 240, borderRadius: 8, display: 'block' }} />
              {message.file_name && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{message.file_name}</div>}
            </div>
          ) : message.message_type === 'file' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ fontSize: 24 }}>📎</div>
              <div>
                <a href={message.file_url} download target="_blank" rel="noreferrer"
                  style={{ color: 'var(--accent-blue-light)', fontSize: 13, fontWeight: 500, textDecoration: 'none' }}>
                  {message.file_name}
                </a>
                {message.file_size && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatSize(message.file_size)}</div>}
              </div>
            </div>
          ) : (
            <p style={{ fontSize: 14, lineHeight: 1.5, wordBreak: 'break-word', margin: 0 }}>{message.content}</p>
          )}

          {/* Emoji reaction button */}
          <button
            onClick={e => { e.stopPropagation(); setEmojiPicker(emojiPicker === message.id ? null : message.id) }}
            style={{
              position: 'absolute', top: -10, right: isSent ? 'auto' : -10, left: isSent ? -10 : 'auto',
              width: 22, height: 22, borderRadius: '50%', border: '1px solid var(--border-subtle)',
              background: 'var(--bg-secondary)', color: 'var(--text-muted)', cursor: 'pointer',
              fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center',
              opacity: 0, transition: 'opacity 0.15s',
            }}
            className="reaction-btn"
          >
            😊
          </button>
        </div>

        {/* Emoji picker */}
        <AnimatePresence>
          {emojiPicker === message.id && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: -5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={e => e.stopPropagation()}
              style={{
                display: 'flex', gap: 4,
                background: 'rgba(13,17,23,0.97)',
                border: '1px solid var(--border-default)',
                borderRadius: 12, padding: '6px 10px',
                marginTop: 4,
                flexWrap: 'wrap', maxWidth: 180,
              }}
            >
              {EMOJIS.map(emoji => (
                <button key={emoji} onClick={() => onReact(message.id, emoji)}
                  style={{ fontSize: 18, background: 'none', border: 'none', cursor: 'pointer', padding: 2, borderRadius: 6, transition: 'transform 0.1s' }}>
                  {emoji}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
            {groupReactions(message.reactions).map(({ emoji, count }) => (
              <button key={emoji} onClick={() => onReact(message.id, emoji)}
                style={{
                  fontSize: 12, padding: '2px 7px', borderRadius: 10,
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3,
                  color: 'var(--text-secondary)',
                }}>
                {emoji} <span style={{ fontSize: 11 }}>{count}</span>
              </button>
            ))}
          </div>
        )}

        {/* Timestamp + status */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4, marginTop: 3,
          justifyContent: isSent ? 'flex-end' : 'flex-start',
        }}>
          {message.is_edited && <span style={{ fontSize: 10, color: 'var(--text-disabled)' }}>edited</span>}
          <span style={{ fontSize: 10, color: 'var(--text-disabled)' }}>
            {format(new Date(message.created_at), 'HH:mm')}
          </span>
          {isSent && (
            <span style={{ fontSize: 10, color: message.status === 'seen' ? 'var(--accent-blue)' : 'var(--text-disabled)' }}>
              {message.status === 'pending' ? '○' : message.status === 'sent' ? '✓' : '✓✓'}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function CodeBlock({ content, language }) {
  const [collapsed, setCollapsed] = useState(content.split('\n').length > 15)
  const lines = content.split('\n')
  const shown = collapsed ? lines.slice(0, 8).join('\n') + '\n...' : content

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: 'var(--accent-purple-light)', fontWeight: 600, fontFamily: 'monospace' }}>
          {language || 'code'}
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          {lines.length > 15 && (
            <button onClick={() => setCollapsed(!collapsed)} style={{ fontSize: 10, color: 'var(--accent-blue)', background: 'none', border: 'none', cursor: 'pointer' }}>
              {collapsed ? `Show all (${lines.length} lines)` : 'Collapse'}
            </button>
          )}
          <button onClick={() => { navigator.clipboard.writeText(content); toast.success('Copied!') }}
            style={{ fontSize: 10, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
            Copy
          </button>
        </div>
      </div>
      <pre style={{
        margin: 0, fontFamily: "'JetBrains Mono', monospace", fontSize: 12,
        color: '#e2e8f0', lineHeight: 1.6, overflowX: 'auto',
        maxHeight: collapsed ? 160 : 400, overflow: 'auto',
      }}>
        {shown}
      </pre>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, padding: '4px 0 8px' }}>
      <div style={{
        padding: '8px 14px',
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '16px 16px 16px 4px',
        display: 'flex', gap: 4, alignItems: 'center',
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} className="typing-dot" style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--text-muted)',
            animationDelay: `${i * 0.16}s`,
          }} />
        ))}
      </div>
    </div>
  )
}

function DateSeparator({ date }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '12px 0' }}>
      <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>{date}</span>
      <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
    </div>
  )
}

function groupByDate(messages) {
  return messages.reduce((acc, msg) => {
    const date = format(new Date(msg.created_at), 'MMMM d, yyyy')
    if (!acc[date]) acc[date] = []
    acc[date].push(msg)
    return acc
  }, {})
}

function groupReactions(reactions) {
  const map = {}
  reactions.forEach(r => {
    if (!map[r.emoji]) map[r.emoji] = 0
    map[r.emoji]++
  })
  return Object.entries(map).map(([emoji, count]) => ({ emoji, count }))
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
