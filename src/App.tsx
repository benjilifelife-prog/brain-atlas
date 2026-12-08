import { BrainCanvas } from './scene/BrainCanvas'
import { Credits } from './ui/Credits'
import { InfoCard } from './ui/InfoCard'
import { Sidebar } from './ui/Sidebar'
import { Toolbar } from './ui/Toolbar'

export function App() {
  return (
    <div className="app">
      <BrainCanvas />
      <Sidebar />
      <Toolbar />
      <InfoCard />
      <Credits />
    </div>
  )
}
