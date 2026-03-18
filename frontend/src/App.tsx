import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@services/authContext'
import '@styles/globals.css'

// Proper Pages
import HomePage from '@pages/HomePage'
import LoginPage from '@pages/LoginPage'
import RegisterPage from '@pages/RegisterPage'
import VerifyEmailPage from '@pages/VerifyEmailPage'
import ProfilePage from '@pages/ProfilePage'
import CalendarPage from '@pages/CalendarPage'
import ReservationWizardPage from '@pages/ReservationWizardPage'
import AdminPage from '@pages/AdminPage'
import ForgotPasswordPage from '@pages/ForgotPasswordPage'
import ResetPasswordPage from '@pages/ResetPasswordPage'

// Components
import Navigation from '@components/Navigation'
import Footer from '@components/Footer'

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen flex flex-col bg-gray-50">
          <Navigation />
          
          <main className="flex-1 container mx-auto px-4 py-8">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              
              {/* Protected Routes */}
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/reserve" element={<ReservationWizardPage />} />
              
              {/* Admin Routes */}
              <Route path="/admin/*" element={<AdminPage />} />
            </Routes>
          </main>
          
          <Footer />
        </div>
      </AuthProvider>
    </Router>
  )
}

export default App
