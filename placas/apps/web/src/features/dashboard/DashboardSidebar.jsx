import { useNavigate } from 'react-router-dom'
import { logout } from '../../services/api'
import './DashboardSidebar.css'

const MENU = [
  { id: 'reportes', label: 'Reportes', icon: '📊' },
  { id: 'historial', label: 'Historial', icon: '📋' },
  { id: 'perfil', label: 'Perfil', icon: '👤' },
]

export default function DashboardSidebar({ activeView, setActiveView }) {
  const navigate = useNavigate()

  const handleLogout = () => {
    if (window.confirm('¿Cerrar sesión?')) {
      logout()
      navigate('/login', { replace: true })
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1 className="sidebar-title">GodeyeScan</h1>
      </div>

      <nav className="sidebar-nav">
        {MENU.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => setActiveView(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>
          <span className="nav-icon">🚪</span>
          <span className="nav-label">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  )
}
