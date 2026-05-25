import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [partner, setPartner] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me/')
      setUser(data)
      return data
    } catch {
      return null
    }
  }, [])

  const fetchPartner = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/partner/')
      setPartner(data)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (token) {
      fetchMe().then((u) => {
        if (u) fetchPartner()
        setLoading(false)
      })
    } else {
      setLoading(false)
    }
  }, [fetchMe, fetchPartner])

  const login = async (username, password) => {
    const { data } = await api.post('/auth/login/', { username, password })
    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    setUser(data.user)
    await fetchPartner()
    return data.user
  }

  const logout = async () => {
    try {
      const refresh = localStorage.getItem('refresh_token')
      await api.post('/auth/logout/', { refresh })
    } catch {}
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    setUser(null)
    setPartner(null)
    window.location.href = '/login'
  }

  const updateUser = (updatedUser) => {
    setUser((prev) => ({ ...prev, ...updatedUser }))
  }

  const updatePartnerStatus = (isOnline, lastSeen) => {
    setPartner((prev) => prev ? { ...prev, is_online: isOnline, last_seen: lastSeen } : prev)
  }

  return (
    <AuthContext.Provider value={{
      user,
      partner,
      loading,
      login,
      logout,
      updateUser,
      updatePartnerStatus,
      fetchPartner,
      isAuthenticated: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
