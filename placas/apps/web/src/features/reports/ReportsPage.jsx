import { useState } from 'react'
import { createReport, deleteReport, getAllReports, getMyReports, getReportsStats } from '../../services/api'
import { isAdmin } from '../../services/session'
import { useApi } from '../../hooks/useApi'
import './ReportsPage.css'

const EMPTY_FORM = { placa: '', type: '', color: '' }

export default function ReportsPage() {
  const admin = isAdmin()
  const reports = useApi(admin ? getAllReports : getMyReports)
  const stats = useApi(admin ? getReportsStats : async () => null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const refresh = () => {
    reports.reload()
    if (admin) stats.reload()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await createReport(form)
      setForm(EMPTY_FORM)
      refresh()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (report) => {
    if (!window.confirm(`¿Eliminar el reporte de la placa ${report.placa}?`)) return
    try {
      await deleteReport(report.id)
      refresh()
    } catch (err) {
      window.alert(err.message)
    }
  }

  const cards = admin && stats.data
    ? [
        { label: 'Placas reportadas', value: stats.data.totalReports, icon: '🚨', color: '#ef4444' },
        { label: 'Avistamientos', value: stats.data.totalHistory, icon: '📍', color: '#3b82f6' },
        { label: 'Usuarios que reportan', value: stats.data.reportsByUser.length, icon: '👥', color: '#f59e0b' },
      ]
    : [{ label: 'Mis placas reportadas', value: reports.data?.length ?? '–', icon: '🚨', color: '#ef4444' }]

  return (
    <div className="reportes-container">
      <div className="reportes-header">
        <h2>Reportes de Placas</h2>
        <p>{admin ? 'Todos los reportes del sistema' : 'Reporta vehículos robados y consulta tus reportes'}</p>
      </div>

      <div className="estadisticas-grid">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: `${c.color}20`, color: c.color }}>{c.icon}</div>
            <div className="stat-content">
              <h3 className="stat-value">{c.value}</h3>
              <p className="stat-label">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="reportes-section">
        <div className="section-header"><h3>Reportar una placa</h3></div>
        <form className="reporte-form-card" onSubmit={handleSubmit}>
          <div className="form-row">
            <Input label="Placa" name="placa" placeholder="ABC-123" form={form} setForm={setForm} />
            <Input label="Tipo de vehículo" name="type" placeholder="Sedán, moto..." form={form} setForm={setForm} />
            <Input label="Color" name="color" placeholder="Rojo" form={form} setForm={setForm} />
          </div>
          {formError && <p className="error-message">{formError}</p>}
          <button className="btn-generate" disabled={saving}>{saving ? 'Guardando...' : 'Reportar placa'}</button>
        </form>
      </div>

      <div className="reportes-section">
        <div className="section-header"><h3>{admin ? 'Todos los reportes' : 'Mis reportes'}</h3></div>
        {reports.error && <p className="error-message">{reports.error}</p>}
        {reports.loading && <p>Cargando...</p>}
        {reports.data?.length === 0 && <p>Todavía no hay reportes.</p>}
        <div className="reportes-list">
          {reports.data?.map((r) => (
            <div key={r.id} className="reporte-item">
              <div className="reporte-info">
                <h4>{r.placa}</h4>
                <div className="reporte-meta">
                  <span className="reporte-tipo">{r.type}</span>
                  <span>{r.color}</span>
                  <span className="reporte-fecha">{new Date(r.timestamp).toLocaleString()}</span>
                </div>
              </div>
              <div className="reporte-actions">
                <button className="btn-view" onClick={() => handleDelete(r)}>🗑️ Eliminar</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Input({ label, name, placeholder, form, setForm }) {
  return (
    <div className="form-group">
      <label htmlFor={name}>{label}</label>
      <input id={name} className="form-input" placeholder={placeholder} required value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
    </div>
  )
}
