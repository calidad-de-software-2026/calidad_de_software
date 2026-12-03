import * as SecureStore from 'expo-secure-store';

// La sesión (token + usuario) se guarda cifrada: no hay que volver a entrar al abrir la app
const KEY = 'godeye.session';

export async function loadSession() {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const saveSession = (session) => SecureStore.setItemAsync(KEY, JSON.stringify(session));
export const clearSession = () => SecureStore.deleteItemAsync(KEY);
