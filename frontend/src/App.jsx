import { MotionConfig } from 'motion/react'
import Header from './components/Header'
import Footer from './components/Footer'
import Scanner from './pages/Scanner'
import SafetyTips from './pages/SafetyTips'
import { usePage } from './lib/router'

export default function App() {
  const page = usePage()
  // Respect the "reduce motion" setting of the phone or computer.
  return (
    <MotionConfig reducedMotion="user">
    <div className="grid-bg flex min-h-screen flex-col">
      <Header page={page} />
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-16 sm:px-6">
        {page === 'tips' ? <SafetyTips /> : <Scanner />}
      </main>
      <Footer />
    </div>
    </MotionConfig>
  )
}
