import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@store/authStore'
import apiClient from '@services/api'

export default function HomePage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const fallbackTechnologies = ['Robotika', 'VR/AR', 'IoT Sensory', '3D Printing', 'Pneumatika', 'Programovanie']
  const [technologies, setTechnologies] = useState<string[]>(fallbackTechnologies)

  useEffect(() => {
    const fetchTechnologies = async () => {
      try {
        const response = await apiClient.get('/api/calendar/technologies')
        const fetched = Array.isArray(response.data?.data)
          ? response.data.data.filter((item: unknown): item is string => typeof item === 'string')
          : []

        if (fetched.length > 0) {
          setTechnologies(fetched)
        }
      } catch {
        // Keep fallback technologies for demo mode if API is unavailable.
      }
    }

    fetchTechnologies()
  }, [])

  const steps = [
    { step: 1, title: 'Registrácia', desc: 'Vytvorte školský účet a potvrďte GDPR súhlas.' },
    { step: 2, title: 'Výber', desc: 'Skontrolujte dostupné termíny, kapacitu a pravidlá.' },
    { step: 3, title: 'Rezervácia', desc: 'Vyberte termín, doplňte účel návštevy a odošlite.' },
    { step: 4, title: 'Potvrdenie', desc: 'Po schválení dostanete pokyny a upozornenia.' }
  ]

  return (
    <div className="space-y-8 pb-4">
      <section className="kira-hero">
        <div className="kira-hero-content grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.8fr)] lg:items-end">
          <div className="space-y-6">
            <span className="kira-tag border-white/15 bg-white/10 text-white/90">Rezervácie STEM workshopov</span>
            <div className="space-y-4">
              <h1 className="kira-title text-white sm:text-6xl">Rezervujte workshopy s kapacitami, pravidlami a schvaľovaním na jednom mieste.</h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-200">
                KIRA (Krajská Inovačná Rozvojová Agentúra) prináša školám prehľadný proces rezervácie technologických workshopov, plánovanie v kalendári a admin schvaľovanie.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/calendar" className="kira-btn-primary bg-white text-slate-950 hover:bg-slate-100">
                Otvoriť kalendár
              </Link>
              <Link to="/register" className="kira-btn-secondary border-white/20 bg-white/10 text-white hover:border-white/30 hover:bg-white/15">
                Registrovať školu
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-[1.5rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-300">Dostupné technológie</p>
              <p className="mt-2 text-3xl font-bold text-white">{technologies.length}</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">Robotika, VR/AR, IoT senzory a ďalšie.</p>
            </div>
            <div className="rounded-[1.5rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-300">Postup rezervácie</p>
              <p className="mt-2 text-3xl font-bold text-white">4 kroky</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">Od registrácie po schválenie cez prehľadný wizard.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="kira-eyebrow">Vybrané technológie</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">Pozrite si katalóg workshopov</h2>
          </div>
          <p className="hidden max-w-xl text-sm text-slate-600 md:block">
            Pri verejnych podujatiach je interaktivny rezim urceny najma pre VR/AR, ostatne technologie su typicky prezentacne.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {technologies.map((tech) => (
            <article key={tech} className="kira-card group">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="kira-tag mb-3">Technológia</p>
                  <h3 className="text-2xl font-bold text-slate-950">{tech}</h3>
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-xl text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                  ✦
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">Objavte pokročilé STEM aktivity s technológiou {tech.toLowerCase()}.</p>
              <Link
                to={`/calendar?technology=${encodeURIComponent(tech)}`}
                className="mt-5 inline-flex items-center text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                Overiť dostupnosť <span className="ml-1">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="kira-card-soft space-y-8">
        <div className="max-w-2xl">
          <p className="kira-eyebrow">Ako to funguje</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">Vedený proces od požiadavky po potvrdenie</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-4">
          {steps.map((item) => (
            <div key={item.step} className="space-y-4 rounded-[1.5rem] bg-white/80 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-700 text-lg font-bold text-white shadow-lg shadow-blue-700/20">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold text-slate-950">{item.title}</h3>
              </div>
              <p className="text-sm leading-6 text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {!isAuthenticated && (
        <section className="kira-panel px-8 py-10 text-center sm:px-12">
          <p className="kira-eyebrow">Začnite teraz</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-950">Pripravení rezervovať ďalší workshop?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-600">
            Objavte dostupné STEM technológie a rezervujte termín, ktorý vyhovuje vašej škole.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="kira-btn-primary">
              Začať rezervovať
            </Link>
            <Link to="/login" className="kira-btn-secondary">
              Prihlásiť sa
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}
