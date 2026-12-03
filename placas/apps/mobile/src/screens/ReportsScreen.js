import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import * as api from '../api';
import { Button, Card, Input, Message } from '../components/ui';
import { colors } from '../theme';

const EMPTY = { placa: '', type: '', color: '' };

export default function ReportsScreen({ isAdmin }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setReports(await (isAdmin ? api.allReports() : api.myReports()));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    setSaving(true);
    setFormError('');
    try {
      await api.createReport(form);
      setForm(EMPTY);
      load();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = (r) =>
    Alert.alert('Eliminar reporte', `¿Eliminar el reporte de la placa ${r.placa}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          try { await api.deleteReport(r.id); load(); } catch (e) { Alert.alert('Error', e.message); }
        },
      },
    ]);

  const set = (key) => (value) => setForm({ ...form, [key]: value });

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 14 }}
      data={reports}
      keyExtractor={(r) => r.id}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      ListHeaderComponent={
        <>
          <Card>
            <Text style={s.title}>🚨 Reportar vehículo robado</Text>
            <Input label="Placa" value={form.placa} onChangeText={set('placa')} placeholder="ABC123" autoCapitalize="characters" />
            <View style={s.row}>
              <Input label="Tipo" value={form.type} onChangeText={set('type')} placeholder="Sedán, moto…" style={{ flex: 1 }} />
              <Input label="Color" value={form.color} onChangeText={set('color')} placeholder="Rojo" style={{ flex: 1 }} />
            </View>
            <Message>{formError}</Message>
            <Button title="Reportar placa" onPress={submit} loading={saving} disabled={!form.placa || !form.type || !form.color} />
          </Card>
          <Text style={s.section}>{isAdmin ? 'Todos los reportes' : 'Mis reportes'} ({reports.length})</Text>
          <Message>{error}</Message>
          {error ? <Button title="Reintentar" variant="light" onPress={load} style={{ marginBottom: 12 }} /> : null}
        </>
      }
      ListEmptyComponent={!loading && !error ? <Text style={s.empty}>Todavía no hay reportes.</Text> : null}
      renderItem={({ item }) => (
        <Card style={s.item}>
          <View style={{ flex: 1 }}>
            <Text style={s.plate}>{item.placa}</Text>
            <Text style={s.meta}>{item.type} · {item.color}</Text>
            <Text style={s.meta}>{new Date(item.timestamp).toLocaleString()}</Text>
          </View>
          <Pressable onPress={() => remove(item)} hitSlop={10}>
            <Text style={s.delete}>🗑️</Text>
          </Pressable>
        </Card>
      )}
    />
  );
}

const s = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 12 },
  row: { flexDirection: 'row', gap: 10 },
  section: { fontSize: 16, fontWeight: '700', color: colors.text, marginVertical: 8 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 20 },
  item: { flexDirection: 'row', alignItems: 'center' },
  plate: { fontSize: 20, fontWeight: '800', letterSpacing: 1, color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  delete: { fontSize: 22 },
});
