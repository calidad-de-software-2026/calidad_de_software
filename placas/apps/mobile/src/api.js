import { API_URL } from './config';

let token = null;
let onUnauthorized = () => {};

export const setToken = (t) => { token = t; };
/** La app registra aquí qué hacer si el token caduca (volver al login) */
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

/** Un intento de fetch con tiempo máximo */
async function attempt(url, init, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** fetch con token, tiempo máximo, 1 reintento en lecturas y mensajes de error en español */
async function request(path, { method = 'GET', body, timeout = 20000 } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const url = `${API_URL}${path}`;
  const init = { method, headers, body: body ? JSON.stringify(body) : undefined };

  let res;
  for (let intento = 1; ; intento++) {
    try {
      res = await attempt(url, init, timeout);
      break;
    } catch (e) {
      // Se ve en la terminal de "npm run mobile": ayuda a diagnosticar
      console.warn(`[api] ${method} ${url} falló (intento ${intento}): ${e?.name} ${e?.message}`);
      // Un fallo de red puntual (API reiniciándose, Wi-Fi) se reintenta una vez en lecturas
      if (method === 'GET' && intento < 2 && e?.name !== 'AbortError') {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      throw new Error(
        e?.name === 'AbortError'
          ? 'La API tardó demasiado en responder.'
          : `No hay conexión con la API (${API_URL}). ¿Está corriendo "npm run dev" en el Mac y estáis en la misma Wi-Fi?\n\nDetalle: ${e?.message ?? e}`,
      );
    }
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith('/auth/')) onUnauthorized();
    const msg = Array.isArray(data?.message) ? data.message.join('. ') : data?.message;
    throw new Error(msg || `Error ${res.status}`);
  }
  return data;
}

// ---------- Auth ----------
export const login = (email, password) => request('/auth/login', { method: 'POST', body: { email, password } });
export const register = (email, password) => request('/auth/register', { method: 'POST', body: { email, password } });
export const health = () => request('/health', { timeout: 5000 });

// ---------- Escaneo ----------
/**
 * Sube un formulario con archivos usando XMLHttpRequest.
 * El fetch de Expo (SDK recientes) no acepta archivos como { uri, name, type } en FormData
 * ("Unsupported FormDataPart implementation"); XMLHttpRequest usa la red nativa de
 * React Native, que sí los acepta en cualquier versión.
 */
function upload(path, form, timeout = 60000) {
  const url = `${API_URL}${path}`;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.timeout = timeout;
    xhr.setRequestHeader('Accept', 'application/json');
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.onload = () => {
      let data = null;
      try { data = JSON.parse(xhr.responseText); } catch { /* respuesta sin JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(data);
      if (xhr.status === 401 && token) onUnauthorized();
      const msg = Array.isArray(data?.message) ? data.message.join('. ') : data?.message;
      reject(new Error(msg || `Error ${xhr.status}`));
    };
    xhr.onerror = () => {
      console.warn(`[api] POST ${url} falló (subida): error de red`);
      reject(new Error(`No hay conexión con la API (${API_URL}). ¿Está corriendo "npm run dev" en el Mac?`));
    };
    xhr.ontimeout = () => reject(new Error('La API tardó demasiado en leer la foto. Inténtalo de nuevo.'));
    xhr.send(form);
  });
}

/** Envía la foto; la API lee la placa, comprueba si está reportada y registra el avistamiento */
export function scan({ photoUri, latitude, longitude, placa }) {
  const form = new FormData();
  form.append('file', { uri: photoUri, name: 'scan.jpg', type: 'image/jpeg' });
  if (latitude != null) form.append('latitude', String(latitude));
  if (longitude != null) form.append('longitude', String(longitude));
  if (placa) form.append('placa', placa);
  form.append('timestamp', new Date().toISOString());
  return upload('/scan', form); // el OCR puede tardar unos segundos
}

// ---------- Reportes ----------
export const myReports = () => request('/reports');
export const allReports = () => request('/admin/reports');
export const createReport = (report) => request('/reports', { method: 'POST', body: report });
export const deleteReport = (id) => request(`/reports/${id}`, { method: 'DELETE' });

// ---------- Historial ----------
export const myHistory = () => request('/history');
export const allHistory = () => request('/admin/history');
