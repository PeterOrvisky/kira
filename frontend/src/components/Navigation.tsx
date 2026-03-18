import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@store/authStore'

export default function Navigation() {
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold">
          🎓 KIRA
        </Link>

        <div className="flex gap-6 items-center">
          <Link to="/calendar" className="hover:text-blue-100">
            Calendar
          </Link>

          {isAuthenticated ? (
            <>
              <Link to="/profile" className="hover:text-blue-100">
                Profile
              </Link>
              {user?.role === 'admin' && (
                <Link to="/admin" className="hover:text-blue-100 font-bold">
                  Admin
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-blue-100">
                Sign In
              </Link>
              <Link to="/register" className="bg-white text-blue-600 px-4 py-2 rounded font-bold hover:bg-gray-100">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
