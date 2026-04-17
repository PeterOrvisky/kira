import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider } from './services/authContext'
import { useAuthStore } from './store/authStore'
import './styles/globals.css'

// Proper Pages
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VerifyEmailPage from './pages/VerifyEmailPage'
import ProfilePage from './pages/ProfilePage'
import CalendarPage from './pages/CalendarPage'
import ReservationWizardPage from './pages/ReservationWizardPage'
import AdminPage from './pages/AdminPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

// Components
import Navigation from './components/Navigation'
import Footer from './components/Footer'

function App() {
  const loadAuthFromSession = useAuthStore((state) => state.loadAuthFromSession)

  useEffect(() => {
    loadAuthFromSession()
  }, [loadAuthFromSession])

  return (
    <Router>
      <AuthProvider>
        <div className="relative min-h-screen overflow-x-hidden text-slate-900">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-[-6rem] top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="absolute right-[-5rem] top-48 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />
            <div className="absolute bottom-[-6rem] left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-sky-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 flex min-h-screen flex-col">
            <Navigation />

            <main className="flex-1 py-8 sm:py-10">
              <div className="kira-shell">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/calendar" element={<CalendarPage />} />
                  <Route path="/reserve" element={<ReservationWizardPage />} />
                  <Route path="/admin/*" element={<AdminPage />} />
                </Routes>
              </div>
            </main>

            <Footer />
          </div>
        </div>
      </AuthProvider>
    </Router>
  )
}

export default App
