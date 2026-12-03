import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as api from '../api';
import { API_URL } from '../config';
import { Button, Card, Input, Message } from '../components/ui';
import { colors } from '../theme';

export default function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (mode === 'register' && password !== confirm) return setError('Las contraseñas no coinciden');
    setLoading(true);
    try {
      const session = mode === 'login' ? await api.login(email.trim(), password) : await api.register(email.trim(), password);
      await onLogin(session);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <Text style={s.logo}>👁️</Text>
        <Text style={s.title}>GodeyeScan</Text>
        <Text style={s.subtitle}>Detección de placas robadas</Text>

        <Card>
          <Text style={s.heading}>{mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</Text>
          <Input label="Correo electrónico" value={email} onChangeText={setEmail}
            autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="usuario@ejemplo.com" />
          <Input label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry placeholder="Mínimo 6 caracteres" />
          {mode === 'register' && (
            <Input label="Confirmar contraseña" value={confirm} onChangeText={setConfirm} secureTextEntry />
          )}
          <Message>{error}</Message>
          <Button title={mode === 'login' ? 'Entrar' : 'Crear cuenta'} onPress={submit} loading={loading}
            disabled={!email || !password} />
          <Pressable onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} style={s.switch}>
            <Text style={s.switchText}>
              {mode === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
            </Text>
          </Pressable>
        </Card>

        <View style={s.footer}>
          <Text style={s.footerText}>API: {API_URL}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.bg },
  logo: { fontSize: 48, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  subtitle: { fontSize: 14, color: colors.muted, textAlign: 'center', marginBottom: 24 },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 16 },
  switch: { marginTop: 16, alignItems: 'center' },
  switchText: { color: colors.accent, fontWeight: '600' },
  footer: { marginTop: 8, alignItems: 'center' },
  footerText: { fontSize: 11, color: colors.muted },
});
