import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <div className="kira-panel p-10 sm:p-12">
        <p className="kira-eyebrow">Chyba 404</p>
        <h1 className="mt-3 text-7xl font-bold text-slate-950">404</h1>
        <p className="mt-4 text-xl text-slate-600">Stránka nebola nájdená</p>
        <Link to="/" className="kira-btn-primary mt-8 inline-flex">
          Späť domov
        </Link>
      </div>
    </div>
  )
}
