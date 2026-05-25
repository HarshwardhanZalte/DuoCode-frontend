import { create } from 'zustand'

export const useTaskStore = create((set) => ({
  tasks: [],
  loading: false,

  setTasks: (tasks) => set({ tasks }),
  setLoading: (loading) => set({ loading }),

  addTask: (task) => set((state) => {
    if (state.tasks.find(t => t.id === task.id)) return state
    return { tasks: [...state.tasks, task] }
  }),

  updateTask: (task) => set((state) => ({
    tasks: state.tasks.map(t => t.id === task.id ? task : t)
  })),

  deleteTask: (taskId) => set((state) => ({
    tasks: state.tasks.filter(t => t.id !== taskId)
  })),

  reorderTasks: (items) => set((state) => {
    const map = {}
    items.forEach(item => { map[item.id] = item })
    return {
      tasks: state.tasks.map(t => map[t.id] ? { ...t, order: map[t.id].order, status: map[t.id].status } : t)
    }
  }),

  getByStatus: (status) => {
    // Selector utility
  }
}))
