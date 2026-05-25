import { create } from 'zustand'

export const useChatStore = create((set, get) => ({
  messages: [],
  isTyping: false,
  loading: false,

  setMessages: (messages) => set({ messages }),
  setLoading: (loading) => set({ loading }),

  addMessage: (message) => set((state) => {
    const exists = state.messages.find(m => m.id === message.id)
    if (exists) return state
    return { messages: [...state.messages, message] }
  }),

  updateMessage: (message) => set((state) => ({
    messages: state.messages.map(m => m.id === message.id ? message : m)
  })),

  deleteMessage: (messageId) => set((state) => ({
    messages: state.messages.map(m =>
      m.id === messageId ? { ...m, is_deleted: true, content: '[Message deleted]' } : m
    )
  })),

  addReaction: (messageId, reaction) => set((state) => ({
    messages: state.messages.map(m => {
      if (m.id !== messageId) return m
      const existing = m.reactions || []
      const hasReaction = existing.find(r => r.user?.username === reaction.user && r.emoji === reaction.emoji)
      if (hasReaction) return m
      return { ...m, reactions: [...existing, { id: reaction.id, user: { username: reaction.user }, emoji: reaction.emoji }] }
    })
  })),

  removeReaction: (messageId, emoji, userId) => set((state) => ({
    messages: state.messages.map(m => {
      if (m.id !== messageId) return m
      return { ...m, reactions: (m.reactions || []).filter(r => !(r.emoji === emoji && r.user?.id === userId)) }
    })
  })),

  markSeen: () => set((state) => ({
    messages: state.messages.map(m => ({ ...m, status: m.status === 'sent' ? 'seen' : m.status }))
  })),

  setTyping: (isTyping) => set({ isTyping }),
}))
