import { useMemo, useState } from 'react'
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from 'react-leaflet'
import { getAllHistory, getMyHistory } from '../../services/api'
import { isAdmin } from '../../services/session'
import { useApi } from '../../hooks/useApi'
import './HistoryPage.css'

const DEFAULT_CENTER = [4.711, -74.0721] // Bogotá

/** Agrupa avistamientos por placa, ordenados del más antiguo al más reciente (= ruta) */
function groupByPlaca(history) {
  const groups = new Map()
  for (const h of history ?? []) {
    const key = h.placa ?? 'SIN PLACA'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(h)
  }
  return [...groups].map(([placa, sightings]) => {
    const route = [...sightings].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    return { placa, route, last: route[route.length - 1] }
  }).sort((a, b) => new Date(b.last.timestamp) - new Date(a.last.timestamp))
}

const formatDate = (iso) => new Date(iso).toLocaleString()

export default function HistoryPage() {
  const admin = isAdmin()
  const { data, error, loading, reload } = useApi(admin ? getAllHistory : getMyHistory)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)

  const vehicles = useMemo(() => groupByPlaca(data), [data])
  const filtered = vehicles.filter((v) => v.placa.includes(search.trim().toUpperCase()))
  const current = vehicles.find((v) => v.placa === selected)
  const path = current?.route.map((h) => [h.latitude, h.longitude]) ?? []

  return (
    <div className="historial-container">
      <div className="historial-header">
        <h2>Historial de Avistamientos</h2>
        <p>
          {admin ? 'Todos los avistamientos del sistema.' : 'Avistamientos registrados por ti o sobre tus placas.'}{' '}
          Haz clic en una fila para ver la ruta en el mapa.
        </p>
      </div>

      <div className="historial-filters">
        <div className="search-container">
          <input type="text" className="search-input" placeholder="Buscar por placa..."
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="search-btn" onClick={reload}>↻ Actualizar</button>
        </div>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="historial-content">
        <div className="historial-table-container">
          <table className="historial-table">
            <thead>
              <tr>
                <th>Placa</th>
                <th>Último avistamiento</th>
                <th>Avistamientos</th>
                <th>Última ubicación</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={4}>Cargando...</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan={4}>No hay avistamientos.</td></tr>}
              {filtered.map((v) => (
                <tr key={v.placa} className={selected === v.placa ? 'selected-row' : ''}
                  onClick={() => setSelected(selected === v.placa ? null : v.placa)}>
                  <td className="placa-cell"><strong>{v.placa}</strong></td>
                  <td>{formatDate(v.last.timestamp)}</td>
                  <td>{v.route.length}</td>
                  <td>{v.last.latitude.toFixed(5)}, {v.last.longitude.toFixed(5)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="historial-map-container">
          <div className="map-header">
            <h3>Ruta del Vehículo</h3>
            {current
              ? <div className="map-info"><span className="map-placa">{current.placa}</span></div>
              : <p className="map-placeholder-text">Selecciona un vehículo de la tabla para ver su ruta</p>}
          </div>

          {current ? (
            // key => re-centra el mapa al cambiar de vehículo
            <MapContainer key={current.placa} bounds={path.length > 1 ? path : undefined}
              center={path.length === 1 ? path[0] : DEFAULT_CENTER} zoom={15} style={{ height: 420 }}>
              <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {path.length > 1 && <Polyline positions={path} pathOptions={{ color: '#ef4444', weight: 4 }} />}
              {current.route.map((h, i) => (
                <CircleMarker key={h.id} center={[h.latitude, h.longitude]} radius={8}
                  pathOptions={{ color: i === current.route.length - 1 ? '#ef4444' : '#3b82f6' }}>
                  <Popup>
                    <strong>#{i + 1} · {current.placa}</strong><br />
                    {formatDate(h.timestamp)}<br />
                    {h.photo && <a href={h.photo} target="_blank" rel="noreferrer">Ver foto</a>}
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          ) : (
            <div className="map-placeholder">
              <div className="placeholder-icon">🗺️</div>
              <p>No hay ruta seleccionada</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
