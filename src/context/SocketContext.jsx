import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { useChatStore } from '../stores/chatStore'
import { useTaskStore } from '../stores/taskStore'
import { useCallStore } from '../stores/callStore'
import toast from 'react-hot-toast'

const SocketContext = createContext(null)

const WS_BASE = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'

function createWebSocket(path, token) {
  return new WebSocket(`${WS_BASE}${path}?token=${token}`)
}

export function SocketProvider({ children }) {
  const { user, updatePartnerStatus } = useAuth()
  const chatSocket = useRef(null)
  const taskSocket = useRef(null)
  const callSocket = useRef(null)
  const codeSocket = useRef(null)
  const reconnectTimers = useRef({})
  const [connected, setConnected] = useState({ chat: false, tasks: false, calls: false, code: false })

  const { addMessage, updateMessage, deleteMessage, addReaction, removeReaction, markSeen } = useChatStore()
  const { addTask, updateTask, deleteTask, reorderTasks } = useTaskStore()
  const { handleSignal, setIncomingCall } = useCallStore()

  const connect = useCallback(() => {
    const token = localStorage.getItem('access_token')
    if (!token || !user) return

    // ---- CHAT SOCKET ----
    const connectChat = () => {
      const ws = createWebSocket('/ws/chat/', token)
      chatSocket.current = ws

      ws.onopen = () => setConnected(p => ({ ...p, chat: true }))
      ws.onclose = () => {
        setConnected(p => ({ ...p, chat: false }))
        reconnectTimers.current.chat = setTimeout(connectChat, 3000)
      }
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data)
        switch (data.type) {
          case 'chat_message': addMessage(data.message); break
          case 'message_edited': updateMessage(data.message); break
          case 'message_deleted': deleteMessage(data.message_id); break
          case 'reaction_added': addReaction(data.message_id, data.reaction); break
          case 'reaction_removed': removeReaction(data.message_id, data.emoji, data.user_id); break
          case 'messages_seen': markSeen(); break
          case 'user_status':
            updatePartnerStatus(data.is_online, data.last_seen)
            break
          case 'typing':
            useChatStore.getState().setTyping(data.is_typing)
            break
          default: break
        }
      }
    }

    // ---- TASK SOCKET ----
    const connectTasks = () => {
      const ws = createWebSocket('/ws/tasks/', token)
      taskSocket.current = ws

      ws.onopen = () => setConnected(p => ({ ...p, tasks: true }))
      ws.onclose = () => {
        setConnected(p => ({ ...p, tasks: false }))
        reconnectTimers.current.tasks = setTimeout(connectTasks, 3000)
      }
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data)
        if (data.type === 'task_update') {
          if (data.action === 'created') addTask(data.task)
          else if (data.action === 'updated') updateTask(data.task)
          else if (data.action === 'deleted') deleteTask(data.task_id)
          else if (data.action === 'reordered') reorderTasks(data.items)
        }
      }
    }

    // ---- CALL SOCKET ----
    const connectCalls = () => {
      const ws = createWebSocket('/ws/calls/', token)
      callSocket.current = ws

      ws.onopen = () => setConnected(p => ({ ...p, calls: true }))
      ws.onclose = () => {
        setConnected(p => ({ ...p, calls: false }))
        reconnectTimers.current.calls = setTimeout(connectCalls, 3000)
      }
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data)
        handleSignal(data)
        if (data.type === 'call_offer') {
          setIncomingCall({ from: data.from_username, callType: data.data?.callType || 'voice' })
          toast(`📞 ${data.from_username} is calling...`, { duration: 15000, id: 'incoming-call' })
        }
      }
    }

    // ---- CODE SOCKET ----
    const connectCode = () => {
      const ws = createWebSocket('/ws/code/', token)
      codeSocket.current = ws

      ws.onopen = () => setConnected(p => ({ ...p, code: true }))
      ws.onclose = () => {
        setConnected(p => ({ ...p, code: false }))
        reconnectTimers.current.code = setTimeout(connectCode, 3000)
      }
      ws.onmessage = () => {} // Yjs handles its own protocol
    }

    connectChat()
    connectTasks()
    connectCalls()
    connectCode()
  }, [user, addMessage, updateMessage, deleteMessage, addReaction, removeReaction, markSeen, updatePartnerStatus, addTask, updateTask, deleteTask, reorderTasks, handleSignal, setIncomingCall])

  useEffect(() => {
    if (user) connect()
    return () => {
      Object.values(reconnectTimers.current).forEach(clearTimeout)
      ;[chatSocket, taskSocket, callSocket, codeSocket].forEach(ref => {
        if (ref.current) ref.current.close()
      })
    }
  }, [user, connect])

  const sendChatMessage = useCallback((payload) => {
    if (chatSocket.current?.readyState === WebSocket.OPEN) {
      chatSocket.current.send(JSON.stringify(payload))
    }
  }, [])

  const sendTaskMessage = useCallback((payload) => {
    if (taskSocket.current?.readyState === WebSocket.OPEN) {
      taskSocket.current.send(JSON.stringify(payload))
    }
  }, [])

  const sendCallSignal = useCallback((payload) => {
    if (callSocket.current?.readyState === WebSocket.OPEN) {
      callSocket.current.send(JSON.stringify(payload))
    }
  }, [])

  return (
    <SocketContext.Provider value={{
      connected,
      sendChatMessage,
      sendTaskMessage,
      sendCallSignal,
      chatSocket,
      callSocket,
      codeSocket,
    }}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocket = () => {
  const ctx = useContext(SocketContext)
  if (!ctx) throw new Error('useSocket must be used within SocketProvider')
  return ctx
}
