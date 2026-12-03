import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import * as api from '../api';
import { Button, Card, Message } from '../components/ui';
import { colors } from '../theme';

/** Abre la ubicación en Google Maps / Apple Maps (sin claves ni librerías extra) */
const openMap = (h) =>
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${h.latitude},${h.longitude}`);

export default function HistoryScreen({ isAdmin }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await (isAdmin ? api.allHistory() : api.myHistory()));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 14 }}
      data={items}
      keyExtractor={(h) => h.id}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      ListHeaderComponent={
        <>
          <Text style={s.intro}>
            {isAdmin
              ? 'Todos los avistamientos del sistema.'
              : 'Avistamientos que registraste o que se hicieron de tus placas. Toca uno para verlo en el mapa.'}
          </Text>
          <Message>{error}</Message>
          {error ? <Button title="Reintentar" variant="light" onPress={load} style={{ marginBottom: 12 }} /> : null}
        </>
      }
      ListEmptyComponent={!loading && !error ? <Text style={s.empty}>Todavía no hay avistamientos.</Text> : null}
      renderItem={({ item }) => (
        <Pressable onPress={() => openMap(item)}>
          <Card style={s.item}>
            {item.photo ? <Image source={{ uri: item.photo }} style={s.photo} /> : <View style={[s.photo, s.noPhoto]} />}
            <View style={{ flex: 1 }}>
              <Text style={s.plate}>{item.placa ?? '—'}</Text>
              <Text style={s.meta}>{new Date(item.timestamp).toLocaleString()}</Text>
              <Text style={s.meta}>📍 {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}</Text>
            </View>
          </Card>
        </Pressable>
      )}
    />
  );
}

const s = StyleSheet.create({
  intro: { color: colors.muted, marginBottom: 10 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 20 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 64, height: 64, borderRadius: 10, backgroundColor: '#e2e8f0' },
  noPhoto: { borderWidth: 1, borderColor: colors.border },
  plate: { fontSize: 18, fontWeight: '800', letterSpacing: 1, color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
});
