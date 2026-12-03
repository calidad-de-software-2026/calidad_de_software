import React, { useState, useEffect } from 'react'
import { GoogleMap, Marker, Polyline, InfoWindow, useJsApiLoader } from '@react-google-maps/api'
import './css/Historial.css'
import { GetReportsAdmin, GetHistoryByReport } from '../services/api'

const MAP_CONTAINER_STYLE = { width: '100%', height: '100%', borderRadius: '8px' }
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY

function Historial() {
  const [selectedReportId, setSelectedReportId] = useState(null)
  const [reports, setReports] = useState([])
  const [historyData, setHistoryData] = useState([])
  const [coordenadas, setCoordenadas] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedMarker, setSelectedMarker] = useState(null)
  const [currentPage, setCurrentPage] = useState(0)
  
  useEffect(() => {
     getReportsData()
  }, [])

  useEffect(() => {
   
    if (selectedReportId) {
       
      getHistoryForReport(selectedReportId)
    }
  }, [selectedReportId])

  async function getReportsData() {
    try {
      const response = await GetReportsAdmin()
      setReports(response)
    } catch (error) {
      console.error('Error fetching reports:', error)
    }
  }

  async function getHistoryForReport(reportId) {
    setLoading(true)
    try {
      const history = await GetHistoryByReport(reportId)
      
      // Transformar el historial a coordenadas para el mapa
      const coords = history.map(h => {
        const lat = parseFloat(String(h.latitude).trim())
        const lng = parseFloat(String(h.longitude).trim())
        return [lat, lng]
      })
      
     
      
      setHistoryData(history || [])
      setCoordenadas(coords)
      setCurrentPage(0) // Reiniciar a la primera detección
      setSelectedMarker(0) // Seleccionar automáticamente el primer punto
    } catch (error) {
      console.error('Error fetching history:', error)
      setHistoryData([])
      setCoordenadas([])
      setCurrentPage(0)
    } finally {
      setLoading(false)
    }
  }

  // Transformar los datos de la API al formato esperado
  const registros = reports.map((report) => ({
    id: report.id,
    placa: report.placa,
    fecha: new Date(report.timestamp).toLocaleString('es-MX'),
    estado: report.type || 'Verificado',
    ubicacion: 'Ubicación no disponible',
    accion: report.type?.toLowerCase() === 'robado' ? 'Alerta Enviada' : 'Sin Acción',
    coordenadas: selectedReportId === report.id ? coordenadas : [],
    historyCount: selectedReportId === report.id ? historyData.length : 0
  }))

  // Usar datos de la API
  const datosAMostrar = registros
  const registroSeleccionado = datosAMostrar.find(r => r.id === selectedReportId)

  const handleRowClick = (reportId) => {
    if (selectedReportId === reportId) {
      setSelectedReportId(null)
      setHistoryData([])
      setCoordenadas([])
      setCurrentPage(0)
      setSelectedMarker(null)
    } else {
      setSelectedReportId(reportId)
      // El useEffect se encargará de cargar el historial
    }
  }

  const handleNextPoint = () => {
    if (currentPage < historyData.length - 1) {
      const nextPage = currentPage + 1
      setCurrentPage(nextPage)
      setSelectedMarker(nextPage)
    }
  }

  const handlePrevPoint = () => {
    if (currentPage > 0) {
      const prevPage = currentPage - 1
      setCurrentPage(prevPage)
      setSelectedMarker(prevPage)
    }
  }

  // Google Maps loader
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: API_KEY })

  if (!isLoaded) return <p>Cargando mapa...</p>

  const getMapCenter = () => {
    // Si hay un marcador seleccionado, centrar en ese punto
    if (selectedMarker !== null && registroSeleccionado && registroSeleccionado.coordenadas[selectedMarker]) {
      return {
        lat: registroSeleccionado.coordenadas[selectedMarker][0],
        lng: registroSeleccionado.coordenadas[selectedMarker][1]
      }
    }
    // Si no, centrar en el promedio de todas las coordenadas
    if (registroSeleccionado && registroSeleccionado.coordenadas.length > 0) {
      const coords = registroSeleccionado.coordenadas
      const lat = coords.reduce((sum, c) => sum + c[0], 0) / coords.length
      const lng = coords.reduce((sum, c) => sum + c[1], 0) / coords.length
      return { lat, lng }
    }
    return { lat: 19.4326, lng: -99.1332 }
  }

  return (
    <div className="historial-container">
      <div className="historial-header">
        <h2>Historial de Detecciones</h2>
        <p>Registro completo de todas las placas detectadas - Haz clic en una fila para ver la ruta en el mapa</p>
      </div>

      <div className="historial-filters">
        <div className="search-container">
          <input
            type="text"
            placeholder="Buscar por placa, vehículo o ubicación..."
            className="search-input"
          />
          <button className="search-btn">🔍 Buscar</button>
        </div>
        <select className="filter-select">
          <option value="">Todos los estados</option>
          <option value="robado">Robado</option>
          <option value="verificado">Verificado</option>
        </select>
        <input type="date" className="date-input" />
      </div>

      <div className="historial-content">
        <div className="historial-table-container">
          <table className="historial-table">
            <thead>
              <tr>
                <th>Placa</th>
                <th>Fecha y Hora</th>
                <th>Estado</th>
                <th>Ubicación</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {datosAMostrar.map((registro) => (
                <tr
                  key={registro.id}
                  className={selectedReportId === registro.id ? 'selected-row' : ''}
                  onClick={() => handleRowClick(registro.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <td><strong>{registro.placa}</strong></td>
                  <td>{registro.fecha}</td>
                  <td>
                    <span className={`badge ${registro.estado?.toLowerCase() || 'verificado'}`}>
                      {registro.estado || 'Verificado'}
                    </span>
                  </td>
                  <td>{registro.ubicacion || 'N/A'}</td>
                  <td>
                    {selectedReportId === registro.id ? (
                      loading ? '⏳ Cargando...' : '✅ Seleccionado'
                    ) : (
                      '👆 Seleccionar'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="historial-map-container">
          <div className="map-header">
            <h3>Historial del Reporte</h3>
            {registroSeleccionado ? (
              <div className="map-info">
                <span className="map-placa">{registroSeleccionado.placa}</span>
                {loading && <span style={{ marginLeft: '10px' }}>⏳ Cargando historial...</span>}
                {!loading && historyData.length > 0 && (
                  <span style={{ marginLeft: '10px' }}>📊 {historyData.length} registros en el historial</span>
                )}
              </div>
            ) : (
              <p className="map-placeholder-text">Selecciona un reporte de la tabla para ver su historial</p>
            )}
          </div>

          {registroSeleccionado && registroSeleccionado.coordenadas.length > 0 ? (
            <GoogleMap
              mapContainerStyle={MAP_CONTAINER_STYLE}
              center={getMapCenter()}
              zoom={selectedMarker !== null ? 15 : 13}
              onClick={() => setSelectedMarker(null)}
            >
              {registroSeleccionado.coordenadas.map((coord, idx) => {
                const historyItem = historyData[idx]
                return (
                  <Marker
                    key={idx}
                    position={{ lat: coord[0], lng: coord[1] }}
                    label={{ text: `${idx + 1}`, color: 'white', fontSize: '14px', fontWeight: 'bold' }}
                    onClick={() => setSelectedMarker(idx)}
                  />
                )
              })}

              {selectedMarker !== null && historyData[selectedMarker] && (
                <InfoWindow
                  position={{
                    lat: registroSeleccionado.coordenadas[selectedMarker][0],
                    lng: registroSeleccionado.coordenadas[selectedMarker][1]
                  }}
                  onCloseClick={() => setSelectedMarker(null)}
                >
                  <div style={{ padding: '10px', maxWidth: '250px' }}>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>
                      📍 Detección #{selectedMarker + 1}
                    </h3>
                    <p style={{ margin: '5px 0', fontSize: '12px' }}>
                      <strong>Fecha:</strong> {new Date(historyData[selectedMarker].timestamp).toLocaleString('es-MX')}
                    </p>
                    <p style={{ margin: '5px 0', fontSize: '12px' }}>
                      <strong>Ubicación:</strong><br />
                      Lat: {historyData[selectedMarker].latitude}<br />
                      Lng: {historyData[selectedMarker].longitude}
                    </p>
                    {historyData[selectedMarker].photo && (
                      <div style={{ marginTop: '10px' }}>
                        <img 
                          src={historyData[selectedMarker].photo} 
                          alt="Detección" 
                          style={{ width: '100%', borderRadius: '4px', cursor: 'pointer' }}
                          onClick={() => window.open(historyData[selectedMarker].photo, '_blank')}
                        />
                        <small style={{ display: 'block', marginTop: '5px', textAlign: 'center' }}>
                          Click para ampliar
                        </small>
                      </div>
                    )}
                  </div>
                </InfoWindow>
              )}

              {registroSeleccionado.coordenadas.length > 1 && (
                <Polyline
                  path={registroSeleccionado.coordenadas.map(c => ({ lat: c[0], lng: c[1] }))}
                  options={{
                    strokeColor: registroSeleccionado.estado === 'Robado' ? '#ff0000' : '#00ff00',
                    strokeOpacity: 0.7,
                    strokeWeight: 4
                  }}
                />
              )}
            </GoogleMap>
          ) : (
            <div className="map-placeholder">
              <div className="placeholder-icon">📋</div>
              {registroSeleccionado && !loading && historyData.length > 0 ? (
                <>
                  <p>Historial cargado</p>
                  <p className="placeholder-subtitle">
                    Se encontraron {historyData.length} registros en el historial de este reporte
                  </p>
                  <div style={{ marginTop: '20px', textAlign: 'left', maxWidth: '500px' }}>
                    {historyData.slice(0, 5).map((item, idx) => (
                      <div key={idx} style={{ padding: '8px', borderBottom: '1px solid #eee' }}>
                        <strong>📍 Detección #{idx + 1}</strong> - {new Date(item.timestamp).toLocaleString('es-MX')}
                        <br />
                        <small>Lat: {item.latitude} | Lng: {item.longitude}</small>
                        {item.photo && (
                          <div style={{ marginTop: '5px' }}>
                            <img src={item.photo} alt="Detección" style={{ width: '100%', maxHeight: '150px', objectFit: 'cover', borderRadius: '4px' }} />
                          </div>
                        )}
                      </div>
                    ))}
                    {historyData.length > 5 && (
                      <p style={{ marginTop: '10px', color: '#666' }}>
                        ... y {historyData.length - 5} registros más
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p>No hay historial seleccionado</p>
                  <p className="placeholder-subtitle">Haz clic en una fila de la tabla para cargar su historial</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {historyData.length > 0 && (
        <div className="historial-pagination">
          <button 
            className="pagination-btn" 
            onClick={handlePrevPoint}
            disabled={currentPage === 0}
            style={{ opacity: currentPage === 0 ? 0.5 : 1, cursor: currentPage === 0 ? 'not-allowed' : 'pointer' }}
          >
            ⬅️ Anterior
          </button>
          <span className="pagination-info">
            Punto {currentPage + 1} de {historyData.length}
          </span>
          <button 
            className="pagination-btn" 
            onClick={handleNextPoint}
            disabled={currentPage === historyData.length - 1}
            style={{ opacity: currentPage === historyData.length - 1 ? 0.5 : 1, cursor: currentPage === historyData.length - 1 ? 'not-allowed' : 'pointer' }}
          >
            Siguiente ➡️
          </button>
        </div>
      )}
    </div>
  )
}

export default Historial
