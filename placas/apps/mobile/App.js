import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as api from './src/api';
import { clearSession, loadSession, saveSession } from './src/session';
import AuthScreen from './src/screens/AuthScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import { colors } from './src/theme';

const TABS = [
  { id: 'scan', label: 'Escáner', icon: '📷', Screen: ScannerScreen },
  { id: 'reports', label: 'Reportes', icon: '🚨', Screen: ReportsScreen },
  { id: 'history', label: 'Historial', icon: '📍', Screen: HistoryScreen },
];

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = cargando
  const [tab, setTab] = useState('scan');

  const logout = useCallback(async () => {
    await clearSession();
    api.setToken(null);
    setSession(null);
  }, []);

  // Recuperar la sesión guardada al abrir la app
  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      logout();
      Alert.alert('Sesión caducada', 'Vuelve a iniciar sesión.');
    });
    loadSession().then((saved) => {
      api.setToken(saved?.token ?? null);
      setSession(saved);
    });
  }, [logout]);

  const login = async (newSession) => {
    await saveSession(newSession);
    api.setToken(newSession.token);
    setTab('scan');
    setSession(newSession);
  };

  const isAdmin = session?.user?.role === 'admin';
  const Current = TABS.find((t) => t.id === tab)?.Screen ?? ScannerScreen;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={s.root} edges={['top', 'bottom']}>
        {session === undefined ? (
          <View style={s.center}><ActivityIndicator size="large" /></View>
        ) : !session ? (
          <AuthScreen onLogin={login} />
        ) : (
          <>
            <View style={s.header}>
              <View>
                <Text style={s.brand}>GodeyeScan</Text>
                <Text style={s.user}>{session.user.email}{isAdmin ? ' · admin' : ''}</Text>
              </View>
              <Pressable onPress={() => Alert.alert('Cerrar sesión', '¿Seguro?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Salir', style: 'destructive', onPress: logout },
              ])}>
                <Text style={s.logout}>Salir</Text>
              </Pressable>
            </View>

            <View style={{ flex: 1 }}>
              <Current isAdmin={isAdmin} />
            </View>

            <View style={s.tabs}>
              {TABS.map((t) => (
                <Pressable key={t.id} style={s.tab} onPress={() => setTab(t.id)}>
                  <Text style={s.tabIcon}>{t.icon}</Text>
                  <Text style={[s.tabLabel, tab === t.id && s.tabActive]}>{t.label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.primary,
  },
  brand: { color: '#fff', fontSize: 18, fontWeight: '800' },
  user: { color: '#bfdbfe', fontSize: 12 },
  logout: { color: '#fff', fontWeight: '600' },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: '#fff' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  tabActive: { color: colors.primary, fontWeight: '700' },
});
