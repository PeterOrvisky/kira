import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@store/authStore'

export default function Navigation() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path)

  return (
    <nav className="sticky top-0 z-50 border-b border-white/70 bg-white/75 shadow-[0_10px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="kira-shell py-4">
        <div className="flex flex-col gap-4 rounded-[1.5rem] border border-slate-200/70 bg-white/75 px-4 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-700 to-teal-500 text-lg text-white shadow-lg shadow-teal-700/20">
                🎓
              </span>
              <span>
                <span className="block text-lg font-bold text-slate-950">KIRA</span>
                <span className="block text-xs uppercase tracking-[0.2em] text-slate-500">STEM reservations</span>
              </span>
            </Link>

            <Link to="/calendar" className={`kira-nav-link lg:hidden ${isActive('/calendar') ? 'kira-nav-link-active' : ''}`}>
              Calendar
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/calendar" className={`kira-nav-link ${isActive('/calendar') ? 'kira-nav-link-active' : ''}`}>
              Calendar
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/profile" className={`kira-nav-link ${isActive('/profile') ? 'kira-nav-link-active' : ''}`}>
                  Profile
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" className={`kira-nav-link ${isActive('/admin') ? 'kira-nav-link-active' : ''}`}>
                    Admin
                  </Link>
                )}
                <button onClick={handleLogout} className="kira-btn-danger px-4 py-2 text-sm">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="kira-btn-ghost px-4 py-2">
                  Sign In
                </Link>
                <Link to="/register" className="kira-btn-primary px-4 py-2">
                  Register School
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
