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

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/'
    }

    return location.pathname === path || location.pathname.startsWith(`${path}/`)
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-white/70 bg-white/75 shadow-[0_10px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="kira-shell py-4">
        <div className="flex flex-col gap-4 rounded-[1.5rem] border border-slate-200/70 bg-white/75 px-4 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center">
              <img src="/images/kira-logo.png" alt="KIRA logo" className="h-10 w-auto object-contain" />
            </Link>

            <Link to="/calendar" className={`kira-nav-link lg:hidden ${isActive('/calendar') ? 'kira-nav-link-active' : ''}`}>
              Kalendár
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/calendar" className={`kira-nav-link ${isActive('/calendar') ? 'kira-nav-link-active' : ''}`}>
              Kalendár
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/profile" className={`kira-nav-link ${isActive('/profile') ? 'kira-nav-link-active' : ''}`}>
                  Profil
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" className={`kira-nav-link ${isActive('/admin') ? 'kira-nav-link-active' : ''}`}>
                    Administrácia
                  </Link>
                )}
                <button onClick={handleLogout} className="kira-btn-danger px-4 py-2 text-sm">
                  Odhlásiť sa
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={`kira-nav-link ${isActive('/login') ? 'kira-nav-link-active' : ''}`}>
                  Prihlásiť sa
                </Link>
                <Link to="/register" className={`kira-nav-link ${isActive('/register') ? 'kira-nav-link-active' : ''}`}>
                  Registrovať školu
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
