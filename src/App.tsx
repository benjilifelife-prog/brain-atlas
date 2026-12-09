import { BrainCanvas } from './scene/BrainCanvas'
import { ArteryCard } from './ui/ArteryCard'
import { InfoCard } from './ui/InfoCard'
import { StrokeCard } from './ui/StrokeCard'
import { TractCard } from './ui/TractCard'
import { QuizController, QuizPanel } from './quiz/QuizPanel'
import { StrokeFollower } from './stroke/StrokeFollower'
import { Sidebar } from './ui/Sidebar'
import { StatusBar } from './ui/StatusBar'
import { Toolbar } from './ui/Toolbar'

export function App() {
  return (
    <div className="app">
      <BrainCanvas />
      <Sidebar />
      <Toolbar />
      <InfoCard />
      <ArteryCard />
      <StrokeCard />
      <TractCard />
      <QuizPanel />
      <QuizController />
      <StrokeFollower />
      <StatusBar />
    </div>
  )
}
