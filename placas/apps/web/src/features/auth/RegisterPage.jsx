import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../../services/api'
import logo from '../../assets/logo.png'
import './RegisterPage.css'

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden')
      return
    }
    setLoading(true)
    try {
      await register(form.email, form.password) // crea la cuenta y deja la sesión iniciada
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="registro-container">
      <div className="registro-card">
        <div className="registro-header">
          <img src={logo} alt="GodeyeScan" className="logo" />
          <h1>GodeyeScan</h1>
          <p>Únete al sistema de detección de placas</p>
          <h2>Crear Cuenta</h2>
        </div>

        <form onSubmit={handleSubmit} className="registro-form">
          <div className="form-group">
            <label htmlFor="email">Correo Electrónico</label>
            <input type="email" id="email" name="email" value={form.email} onChange={handleChange}
              placeholder="usuario@ejemplo.com" autoComplete="email" required />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input type="password" id="password" name="password" value={form.password} onChange={handleChange}
              placeholder="Mínimo 6 caracteres" autoComplete="new-password" minLength={6} required />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirmar Contraseña</label>
            <input type="password" id="confirmPassword" name="confirmPassword" value={form.confirmPassword}
              onChange={handleChange} placeholder="••••••••" autoComplete="new-password" minLength={6} required />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="registro-btn" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
          </button>
        </form>

        <div className="registro-footer">
          <p>
            ¿Ya tienes una cuenta? <Link to="/login" className="login-link">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
