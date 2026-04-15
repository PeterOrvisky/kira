import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-slate-200/70 bg-slate-950 text-slate-100 shadow-[0_-10px_30px_rgba(15,23,42,0.08)]">
      <div className="kira-shell py-10">
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img src="/images/logo-white.png" alt="KIRA logo" className="h-11 w-auto object-contain" />
              <div>
                <p className="text-lg font-bold text-white">KIRA</p>
                <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Krajská Inovačná Rozvojová Agentúra</p>
              </div>
            </div>
            <p className="max-w-xs text-sm leading-6 text-slate-300">
              Rezervačná platforma pre STEM workshopy, schvaľovanie a plánovanie v kalendári.
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Prehľad</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><Link to="/" className="transition hover:text-white">Domov</Link></li>
              <li><Link to="/calendar" className="transition hover:text-white">Kalendár</Link></li>
              <li><Link to="/register" className="transition hover:text-white">Registrácia školy</Link></li>
              <li><Link to="/login" className="transition hover:text-white">Prihlásenie</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Podpora</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><span className="text-slate-100">Dokumentácia</span> <span className="text-slate-400">je dostupná v projektových docs</span></li>
              <li><a href="mailto:support@kira.local" className="transition hover:text-white">support@kira.local</a></li>
              <li><span className="text-slate-100">Odozva</span> <span className="text-slate-400">do jedného pracovného dňa</span></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Právne</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><span className="text-slate-100">Súkromie</span> <span className="text-slate-400">spracovanie dát v súlade s GDPR</span></li>
              <li><span className="text-slate-100">Prístup</span> <span className="text-slate-400">oprávnenia podľa rolí</span></li>
              <li><span className="text-slate-100">Autorské práva</span> <span className="text-slate-400">© {new Date().getFullYear()} KIRA</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
          Vytvorené pre plánovanie STEM workshopov s dôrazom na prehľadnosť, kapacity a schvaľovanie.
        </div>
      </div>
    </footer>
  )
}
