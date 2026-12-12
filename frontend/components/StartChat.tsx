import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useColors } from '../constants/colors';
import { Icon, type IconName } from './Controls';

const prompts: { icon: IconName; color: string; title: string; draft: string }[] = [
  { icon: 'mail', color: '#A0A4AA', title: 'Redactar un correo de seguimiento', draft: 'Ayúdame a redactar un correo de seguimiento.' },
  { icon: 'easel', color: '#E88E3A', title: 'Preparar una presentación', draft: 'Ayúdame a preparar una presentación.' },
  { icon: 'calendar', color: '#279CE5', title: 'Organizar mi semana', draft: 'Ayúdame a organizar mi semana.' },
];

export function StartChat({ onPick, project }: { onPick: (draft: string) => void; project?: string }) {
  const c = useColors();
  const hour = new Date().getHours();
  const greeting = hour < 6 || hour >= 19 ? 'Buenas noches' : hour < 12 ? 'Buenos días' : 'Buenas tardes';
  return <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.container}>
    <View style={styles.content}>
      <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{project ?? greeting + ' 👋'}</Text>
      <Text style={[styles.subtitle, { color: c.secondary }]}>¿En qué trabajamos hoy?</Text>
      <View style={[styles.divider, { backgroundColor: c.border }]} />
      {prompts.map(p => <Pressable key={p.title} accessibilityRole="button" accessibilityLabel={p.title} onPress={() => onPick(p.draft)}
        style={({ pressed }) => [styles.prompt, { backgroundColor: pressed ? c.surface : 'transparent' }]}>
        <Icon name={p.icon} size={19} color={p.color} /><Text style={[styles.promptText, { color: c.text }]}>{p.title}</Text>
      </Pressable>)}
    </View>
  </ScrollView>;
}
const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', paddingVertical: 16, paddingHorizontal: 30 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  title: { textAlign: 'center', fontWeight: '500', fontSize: 18, letterSpacing: -0.35 },
  subtitle: { marginTop: 4, textAlign: 'center', fontSize: 17, letterSpacing: -0.3 },
  divider: { height: StyleSheet.hairlineWidth, marginTop: 29, marginBottom: 18 },
  prompt: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 10, paddingHorizontal: 3 },
  promptText: { flexShrink: 1, fontSize: 17, letterSpacing: -0.4 },
});
