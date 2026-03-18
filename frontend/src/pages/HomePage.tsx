import { Link } from 'react-router-dom'

export default function HomePage() {
  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg p-12">
        <h1 className="text-5xl font-bold mb-4">KIRA Workshop Reservation System</h1>
        <p className="text-xl mb-8">Reserve your STEM workshop experience with ease</p>
        <div className="flex gap-4">
          <Link to="/calendar" className="bg-white text-blue-600 px-6 py-3 rounded font-bold hover:bg-gray-100">
            View Calendar
          </Link>
          <Link to="/register" className="bg-blue-700 text-white px-6 py-3 rounded font-bold hover:bg-blue-800">
            Register School
          </Link>
        </div>
      </section>

      {/* Featured Technologies */}
      <section>
        <h2 className="text-3xl font-bold mb-8">Available Technologies</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {['Robotika', 'VR/AR', 'IoT Sensory', '3D Printing', 'Pneumatika', 'Programovanie'].map((tech) => (
            <div key={tech} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
              <h3 className="text-xl font-bold mb-2">{tech}</h3>
              <p className="text-gray-600 mb-4">Explore advanced STEM concepts with {tech.toLowerCase()}</p>
              <Link to="/calendar" className="text-blue-600 hover:underline">
                Check Availability →
              </Link>
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-600 mt-4">
          Pri verejnych podujatiach je interaktivny rezim urceny najma pre VR/AR, ostatne technologie su typicky prezentacne.
        </p>
      </section>

      {/* How It Works */}
      <section className="bg-gray-100 p-12 rounded-lg">
        <h2 className="text-3xl font-bold mb-8 text-center">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { step: 1, title: 'Register', desc: 'Create your school account' },
            { step: 2, title: 'Browse', desc: 'Check available time slots' },
            { step: 3, title: 'Reserve', desc: 'Pick days (1+), event type and submit' },
            { step: 4, title: 'Confirmed', desc: 'Get approval & instructions' }
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="bg-blue-600 text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                {item.step}
              </div>
              <h3 className="font-bold mb-2">{item.title}</h3>
              <p className="text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to Action */}
      <section className="bg-blue-50 p-12 rounded-lg text-center">
        <h2 className="text-2xl font-bold mb-4">Ready to Book Your Workshop?</h2>
        <p className="text-gray-600 mb-6">
          Discover our STEM technologies and reserve your preferred time slot
        </p>
        <Link to="/register" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 inline-block">
          Get Started Now
        </Link>
      </section>
    </div>
  )
}
