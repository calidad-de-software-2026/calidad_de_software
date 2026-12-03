import { getMe } from '../../services/api'
import { useApi } from '../../hooks/useApi'
import './ProfilePage.css'

const ROLE_LABELS = { admin: 'Administrador', user: 'Usuario' }

export default function ProfilePage() {
  const { data: user, error, loading } = useApi(getMe)

  return (
    <div className="perfil-container">
      <div className="perfil-header">
        <h2>Perfil de Usuario</h2>
        <p>Datos de tu cuenta</p>
      </div>

      <div className="perfil-content">
        <div className="perfil-card">
          <div className="avatar-section">
            <div className="avatar">👤</div>
          </div>

          {loading && <p>Cargando...</p>}
          {error && <p className="error-message">{error}</p>}

          {user && (
            <div className="info-section">
              <Field label="ID de Usuario" value={user.id} />
              <Field label="Correo Electrónico" value={user.email} />
              <Field label="Rol" value={ROLE_LABELS[user.role] ?? user.role} />
              <Field label="Miembro desde" value={new Date(user.createdAt).toLocaleDateString()} />
              <div className="info-group">
                <label>Estado</label>
                <div className="status-badge">
                  <span className={`status-dot ${user.isActive ? 'active' : ''}`}></span>
                  {user.isActive ? 'Activo' : 'Inactivo'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Field({ label, value }) {
  return (
    <div className="info-group">
      <label>{label}</label>
      <input type="text" value={value ?? ''} className="info-input" readOnly />
    </div>
  )
}
