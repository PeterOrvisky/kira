import { Link } from 'react-router-dom'

export default function HomePage() {
  const technologies = ['Robotika', 'VR/AR', 'IoT Sensory', '3D Printing', 'Pneumatika', 'Programovanie']

  const steps = [
    { step: 1, title: 'Register', desc: 'Create your school account and confirm GDPR consent.' },
    { step: 2, title: 'Browse', desc: 'Check available dates, workshop capacity, and rules.' },
    { step: 3, title: 'Reserve', desc: 'Pick a slot, describe the visit, and submit.' },
    { step: 4, title: 'Confirmed', desc: 'Receive approval, instructions, and reminders.' }
  ]

  return (
    <div className="space-y-8 pb-4">
      <section className="kira-hero">
        <div className="kira-hero-content grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.8fr)] lg:items-end">
          <div className="space-y-6">
            <span className="kira-tag border-white/15 bg-white/10 text-white/90">STEM workshop scheduling</span>
            <div className="space-y-4">
              <h1 className="kira-title text-white sm:text-6xl">Reserve workshops with capacity, rules, and approvals in one place.</h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-200">
                KIRA gives schools a clear booking flow for technology workshops, calendar planning, and admin approval.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/calendar" className="kira-btn-primary bg-white text-slate-950 hover:bg-slate-100">
                View Calendar
              </Link>
              <Link to="/register" className="kira-btn-secondary border-white/20 bg-white/10 text-white hover:border-white/30 hover:bg-white/15">
                Register School
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-[1.5rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-300">Available technologies</p>
              <p className="mt-2 text-3xl font-bold text-white">6</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">Robotika, VR/AR, IoT sensory lines, and more.</p>
            </div>
            <div className="rounded-[1.5rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-300">Booking flow</p>
              <p className="mt-2 text-3xl font-bold text-white">4 steps</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">From registration to approval, with a structured wizard.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="kira-eyebrow">Featured technologies</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">Browse the workshop catalogue</h2>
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
                  <p className="kira-tag mb-3">Technology</p>
                  <h3 className="text-2xl font-bold text-slate-950">{tech}</h3>
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-xl text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white">
                  ✦
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">Explore advanced STEM concepts with {tech.toLowerCase()}.</p>
              <Link to="/calendar" className="mt-5 inline-flex items-center text-sm font-semibold text-teal-700 hover:text-teal-800">
                Check availability <span className="ml-1">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="kira-card-soft space-y-8">
        <div className="max-w-2xl">
          <p className="kira-eyebrow">How it works</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">A guided flow from request to confirmation</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-4">
          {steps.map((item) => (
            <div key={item.step} className="space-y-4 rounded-[1.5rem] bg-white/80 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-700 text-lg font-bold text-white shadow-lg shadow-teal-700/20">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold text-slate-950">{item.title}</h3>
              </div>
              <p className="text-sm leading-6 text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="kira-panel px-8 py-10 text-center sm:px-12">
        <p className="kira-eyebrow">Start now</p>
        <h2 className="mt-3 text-3xl font-bold text-slate-950">Ready to book your next workshop?</h2>
        <p className="mx-auto mt-4 max-w-2xl text-slate-600">
          Discover available STEM technologies and reserve a slot that fits your school schedule.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/register" className="kira-btn-primary">
            Get Started Now
          </Link>
          <Link to="/login" className="kira-btn-secondary">
            Sign In
          </Link>
        </div>
      </section>
    </div>
  )
}
