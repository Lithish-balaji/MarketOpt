import { useState } from 'react'
import { flushSync } from 'react-dom'
import Landing from './Landing.jsx'
import Dashboard from './Dashboard.jsx'
import { swap, enter } from './transitions.js'

export default function App() {
  const [view, setView] = useState('land')

  const launch = () =>
    swap(() => {
      flushSync(() => setView('app'))
      scrollTo(0, 0)
      enter()
    })
  const home = () =>
    swap(() => {
      flushSync(() => setView('land'))
      scrollTo(0, 0)
    })

  return view === 'land' ? <Landing onLaunch={launch} /> : <Dashboard onHome={home} />
}
