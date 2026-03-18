import create from 'zustand'
import { User, UserRole } from '@types'
import { authService } from '@services/authService'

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
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),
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
    sessionStorage.setItem('user', JSON.stringify(user))
  },

  setError: (error: string | null) => {
    set({ error })
  },

  setAuth: (user: User, token: string) => {
    set({ user, token, isAuthenticated: true })
    localStorage.setItem('token', token)
    sessionStorage.setItem('user', JSON.stringify(user))
  },

  loadAuthFromSession: () => {
    const token = localStorage.getItem('token')
    const userStr = sessionStorage.getItem('user')
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr)
        set({ token, user, isAuthenticated: true })
      } catch (e) {
        console.error('Failed to load auth from session')
      }
    }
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
