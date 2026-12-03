import { useState } from 'react'
import DashboardSidebar from './DashboardSidebar'
import ProfilePage from '../profile/ProfilePage'
import HistoryPage from '../history/HistoryPage'
import ReportsPage from '../reports/ReportsPage'
import './DashboardPage.css'

const VIEWS = {
  perfil: ProfilePage,
  historial: HistoryPage,
  reportes: ReportsPage,
}

export default function DashboardPage() {
  const [activeView, setActiveView] = useState('reportes')
  const View = VIEWS[activeView] ?? ReportsPage

  return (
    <div className="dashboard">
      <DashboardSidebar activeView={activeView} setActiveView={setActiveView} />
      <main className="dashboard-content">
        <View />
      </main>
    </div>
  )
}
