import Constants from 'expo-constants';

/**
 * URL de la API.
 * Con Expo Go el móvil carga la app desde tu Mac (p. ej. 192.168.1.20:8081),
 * así que usamos esa misma IP con el puerto de la API (3000). Cero configuración.
 * Para forzar otra: EXPO_PUBLIC_API_URL=http://... en apps/mobile/.env
 */
function detectApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost ?? '';
  const host = hostUri.split(':')[0];
  return host ? `http://${host}:3000` : 'http://localhost:3000';
}

export const API_URL = detectApiUrl();
