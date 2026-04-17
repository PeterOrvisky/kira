import create from 'zustand'
import { User } from '../types'
import { authService } from '@services/authService'

const loadStoredUser = (): User | null => {
  const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')

  if (!userStr) {
    return null
  }

  try {
    return JSON.parse(userStr) as User
  } catch {
    return null
  }
}

const initialUser = loadStoredUser()
const initialToken = localStorage.getItem('token')

interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  login: (email: string, password: string) => Promise<void>
  logout: () => void
  updateUser: (user: User) => void
  setError: (error: string | null) => void
  setAuth: (user: User, token: string) => void
  loadAuthFromSession: () => void
  clear: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: initialUser,
  token: initialToken,
  isAuthenticated: !!initialToken,
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      const response = await authService.login(email, password)
      set({
        user: response.user,
        token: response.token,
        isAuthenticated: true,
        isLoading: false
      })
    } catch (error: any) {
      const message = error.response?.data?.error || 'Login failed'
      set({ error: message, isLoading: false })
      throw error
    }
  },

  logout: () => {
    authService.logout()
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    sessionStorage.removeItem('user')
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null
    })
  },

  updateUser: (user: User) => {
    set({ user })
    localStorage.setItem('user', JSON.stringify(user))
  },

  setError: (error: string | null) => {
    set({ error })
  },

  setAuth: (user: User, token: string) => {
    set({ user, token, isAuthenticated: true })
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    sessionStorage.removeItem('user')
  },

  loadAuthFromSession: () => {
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User
        localStorage.setItem('user', JSON.stringify(user))
        sessionStorage.removeItem('user')
        set({ token, user, isAuthenticated: true })
      } catch {
        console.error('Failed to load auth from session')
      }
      return
    }

    set({ token: null, user: null, isAuthenticated: false })
  },

  clear: () => {
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null,
      isLoading: false
    })
  }
}))
