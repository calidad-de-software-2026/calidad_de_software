import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme';

export function Button({ title, onPress, loading, disabled, variant = 'primary', style }) {
  const bg = { primary: colors.primary, danger: colors.danger, light: '#e2e8f0' }[variant];
  const fg = variant === 'light' ? colors.text : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.buttonText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Input({ label, style, ...props }) {
  return (
    <View style={[s.field, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={colors.muted} style={s.input} {...props} />
    </View>
  );
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;

export function Message({ type = 'error', children }) {
  if (!children) return null;
  const bg = { error: colors.dangerBg, success: colors.successBg, info: colors.warningBg }[type];
  const fg = { error: colors.danger, success: colors.success, info: '#92400e' }[type];
  return <Text style={[s.message, { backgroundColor: bg, color: fg }]}>{children}</Text>;
}

const s = StyleSheet.create({
  button: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  field: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: {
    height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 10,
    paddingHorizontal: 14, fontSize: 16, backgroundColor: '#fff', color: colors.text,
  },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  message: { padding: 12, borderRadius: 10, marginBottom: 12, fontSize: 14 },
});
