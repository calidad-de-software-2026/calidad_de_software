import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Switch, Text, TextInput, Vibration, View } from 'react-native';
import * as api from '../api';
import { Button, Message } from '../components/ui';
import { colors } from '../theme';

const AUTO_INTERVAL_MS = 4000;

/** Elige un tamaño de foto de ~1.200–2.000 px: suficiente para leer la placa y rápido de enviar */
function pickPictureSize(sizes) {
  const parsed = sizes
    .map((s) => ({ s, dims: s.split('x').map(Number) }))
    .filter(({ dims }) => dims.length === 2 && dims.every((n) => n > 0))
    .map(({ s, dims }) => ({ s, max: Math.max(...dims) }))
    .sort((a, b) => a.max - b.max);
  return (parsed.find((p) => p.max >= 1200) ?? parsed[parsed.length - 1])?.s;
}

/** Ubicación rápida: la última conocida si es reciente; si no, una nueva (máx. 5 s) */
async function getLocation() {
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
    if (last) return last.coords;
    const fresh = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise((resolve) => setTimeout(() => resolve(null), 5000)),
    ]);
    return fresh?.coords ?? null;
  } catch {
    return null;
  }
}

export default function ScannerScreen() {
  const camera = useRef(null);
  const busy = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [locationOk, setLocationOk] = useState(false);
  const [pictureSize, setPictureSize] = useState(undefined);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [manualPlate, setManualPlate] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Location.requestForegroundPermissionsAsync().then(({ status }) => setLocationOk(status === 'granted'));
  }, []);

  const onCameraReady = async () => {
    try {
      const sizes = await camera.current?.getAvailablePictureSizesAsync?.();
      if (sizes?.length) setPictureSize(pickPictureSize(sizes));
    } catch {
      // si el móvil no informa tamaños, se usa el de por defecto
    }
    setReady(true);
  };

  const scan = useCallback(async (placa) => {
    if (busy.current || !camera.current) return;
    busy.current = true;
    setScanning(true);
    setError('');
    try {
      const [photo, coords] = await Promise.all([
        camera.current.takePictureAsync({ quality: 0.7, exif: false }),
        locationOk ? getLocation() : Promise.resolve(null),
      ]);
      const res = await api.scan({
        photoUri: photo.uri,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        placa: placa || undefined,
      });
      setResult({ ...res, at: new Date() });
      if (res.reported) Vibration.vibrate([0, 400, 200, 400, 200, 400]);
    } catch (e) {
      setError(e.message);
    } finally {
      busy.current = false;
      setScanning(false);
    }
  }, [locationOk]);

  // Modo automático: una foto cada pocos segundos mientras la pantalla esté abierta
  useEffect(() => {
    if (!auto || !ready) return undefined;
    const id = setInterval(() => scan(), AUTO_INTERVAL_MS);
    return () => clearInterval(id);
  }, [auto, ready, scan]);

  if (!permission) return <View style={s.center}><ActivityIndicator /></View>;
  if (!permission.granted) {
    return (
      <View style={s.center}>
        <Text style={s.permTitle}>📷 Necesitamos la cámara</Text>
        <Text style={s.permText}>GodEye la usa para leer las placas de los vehículos.</Text>
        <Button title="Permitir cámara" onPress={requestPermission} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.cameraBox}>
        <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" pictureSize={pictureSize} onCameraReady={onCameraReady} />
        {/* Recuadro guía: la API lee primero esta franja central */}
        <View pointerEvents="none" style={s.frame}>
          <Text style={s.frameText}>Encuadra la placa aquí</Text>
        </View>
        {scanning && (
          <View style={s.scanning}>
            <ActivityIndicator color="#fff" />
            <Text style={s.scanningText}>Leyendo placa…</Text>
          </View>
        )}
      </View>

      <View style={s.panel}>
        <ResultCard result={result} />
        <Message>{error}</Message>
        {!locationOk && <Message type="info">Sin permiso de ubicación: se avisará si la placa está reportada, pero no se registrará el avistamiento.</Message>}

        <View style={s.row}>
          <Button title={scanning ? 'Leyendo…' : '📸 Escanear'} onPress={() => scan()} disabled={!ready || scanning} style={{ flex: 1 }} />
          <View style={s.autoBox}>
            <Text style={s.autoText}>Auto</Text>
            <Switch value={auto} onValueChange={setAuto} disabled={!ready} />
          </View>
        </View>

        <View style={[s.row, { marginTop: 10 }]}>
          <TextInput
            style={s.manual} value={manualPlate} onChangeText={setManualPlate}
            placeholder="¿No la lee? Escribe la placa" placeholderTextColor={colors.muted}
            autoCapitalize="characters" autoCorrect={false}
          />
          <Button title="Consultar" variant="light" disabled={!manualPlate.trim() || scanning || !ready}
            onPress={() => scan(manualPlate.trim())} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function ResultCard({ result }) {
  if (!result) {
    return <Text style={s.hint}>Apunta a una placa y pulsa Escanear, o activa el modo automático.</Text>;
  }
  const style = !result.found ? s.resultNeutral : result.reported ? s.resultDanger : s.resultOk;
  const fg = { color: result.reported ? '#fff' : colors.text }; // texto blanco sobre rojo
  return (
    <View style={[s.result, style]}>
      {result.placa ? <Text style={[s.resultPlate, fg]}>{result.placa}</Text> : null}
      <Text style={[s.resultMsg, fg]}>{result.message}</Text>
      {result.reported && result.report ? (
        <Text style={[s.resultDetail, fg]}>Vehículo: {result.report.type} · {result.report.color}</Text>
      ) : null}
      {result.ocr?.provider && result.ocr.provider !== 'manual' ? (
        <Text style={[s.resultOcr, result.reported && { color: '#fecaca' }]} numberOfLines={2}>
          OCR leyó: "{result.ocr.text || '(nada)'}"
          {result.ocr.confidence != null ? ` · ${Math.round(result.ocr.confidence)}% confianza` : ''}
        </Text>
      ) : null}
      <Text style={[s.resultTime, result.reported && { color: '#fecaca' }]}>{result.at.toLocaleTimeString()}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  permTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8, color: colors.text },
  permText: { color: colors.muted, textAlign: 'center', marginBottom: 20 },
  cameraBox: { flex: 1, backgroundColor: '#000' },
  frame: {
    position: 'absolute', left: '5%', width: '90%', top: '30%', height: '40%',
    borderWidth: 3, borderColor: '#facc15', borderRadius: 12, alignItems: 'center', justifyContent: 'flex-end',
  },
  frameText: { color: '#facc15', fontWeight: '700', marginBottom: 6, textShadowColor: '#000', textShadowRadius: 4 },
  scanning: {
    position: 'absolute', top: 16, alignSelf: 'center', flexDirection: 'row', gap: 8, alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
  },
  scanningText: { color: '#fff', fontWeight: '600' },
  panel: { padding: 14, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  autoBox: { alignItems: 'center' },
  autoText: { fontSize: 12, color: colors.muted },
  manual: {
    flex: 1, height: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 12,
    paddingHorizontal: 14, backgroundColor: '#fff', fontSize: 16, color: colors.text,
  },
  hint: { color: colors.muted, textAlign: 'center', marginBottom: 12 },
  result: { borderRadius: 14, padding: 14, marginBottom: 12 },
  resultOk: { backgroundColor: colors.successBg },
  resultDanger: { backgroundColor: colors.danger },
  resultNeutral: { backgroundColor: '#e2e8f0' },
  resultPlate: { fontSize: 28, fontWeight: '800', letterSpacing: 2, color: colors.text },
  resultMsg: { fontSize: 15, fontWeight: '600', color: colors.text, marginTop: 2 },
  resultDetail: { fontSize: 13, color: colors.text, marginTop: 4 },
  resultTime: { fontSize: 11, color: colors.muted, marginTop: 6 },
  resultOcr: { fontSize: 11, color: colors.muted, marginTop: 6, fontStyle: 'italic' },
});
