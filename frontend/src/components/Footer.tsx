import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-slate-200/70 bg-slate-950 text-slate-100 shadow-[0_-10px_30px_rgba(15,23,42,0.08)]">
      <div className="kira-shell py-10">
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-amber-400 text-lg text-slate-950 shadow-lg shadow-teal-500/20">
                🎓
              </span>
              <div>
                <p className="text-lg font-bold text-white">KIRA</p>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Workshop reservation system</p>
              </div>
            </div>
            <p className="max-w-xs text-sm leading-6 text-slate-300">
              A reservation platform for STEM workshops, approvals, and calendar planning.
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Explore</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><Link to="/" className="transition hover:text-white">Home</Link></li>
              <li><Link to="/calendar" className="transition hover:text-white">Calendar</Link></li>
              <li><Link to="/register" className="transition hover:text-white">Register School</Link></li>
              <li><Link to="/login" className="transition hover:text-white">Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Support</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><span className="text-slate-100">Documentation</span> <span className="text-slate-400">available in the project docs</span></li>
              <li><a href="mailto:support@kira.local" className="transition hover:text-white">support@kira.local</a></li>
              <li><span className="text-slate-100">Response time</span> <span className="text-slate-400">within one business day</span></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Legal</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><span className="text-slate-100">Privacy</span> <span className="text-slate-400">GDPR-aware data handling</span></li>
              <li><span className="text-slate-100">Access</span> <span className="text-slate-400">role-based permissions</span></li>
              <li><span className="text-slate-100">Copyright</span> <span className="text-slate-400">© {new Date().getFullYear()} KIRA</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
          Built for STEM workshop scheduling with a focus on clarity, capacity control, and approvals.
        </div>
      </div>
    </footer>
  )
}
