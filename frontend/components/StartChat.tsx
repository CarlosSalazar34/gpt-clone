import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useColors } from '../constants/colors';
import { Icon, type IconName } from './Controls';
import Animated from 'react-native-reanimated';
import { welcomeIn } from './motion';

const prompts: { icon: IconName; color: string; title: string; draft: string }[] = [
  { icon: 'mail', color: '#A0A4AA', title: 'Redactar un correo de seguimiento', draft: 'Ayúdame a redactar un correo de seguimiento.' },
  { icon: 'easel', color: '#E88E3A', title: 'Preparar una presentación', draft: 'Ayúdame a preparar una presentación.' },
  { icon: 'calendar', color: '#279CE5', title: 'Organizar mi semana', draft: 'Ayúdame a organizar mi semana.' },
];

const imagePrompts: typeof prompts = [
  { icon: 'color-palette', color: '#9871D9', title: 'Caracas en acuarela', draft: 'Caracas al amanecer con el Ávila entre nubes, en acuarela sobre papel de algodón.' },
  { icon: 'camera', color: '#279CE5', title: 'Una foto en Los Roques', draft: 'Fotografía aérea de un velero blanco en el agua turquesa de Los Roques, luz de mediodía.' },
  { icon: 'sunny', color: '#E88E3A', title: 'Un afiche de viaje retro', draft: 'Un afiche de viaje de los años sesenta del Salto Ángel, con formas geométricas y colores cálidos.' },
];

export function StartChat({ onPick, project, imageMode }: { onPick: (draft: string) => void; project?: string; imageMode: boolean }) {
  const c = useColors();
  const hour = new Date().getHours();
  const greeting = hour < 6 || hour >= 19 ? 'Buenas noches' : hour < 12 ? 'Buenos días' : 'Buenas tardes';
  return <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.container}>
    <Animated.View key={imageMode ? 'image' : 'chat'} entering={welcomeIn} style={styles.content}>
      <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{imageMode ? 'Crear imagen' : project ?? greeting + ' 👋'}</Text>
      <Text style={[styles.subtitle, { color: c.secondary }]}>{imageMode ? '¿Qué te gustaría ver?' : '¿En qué trabajamos hoy?'}</Text>
      <View style={[styles.divider, { backgroundColor: c.border }]} />
      {(imageMode ? imagePrompts : prompts).map(p => <Pressable key={p.title} accessibilityRole="button" accessibilityLabel={p.title} onPress={() => onPick(p.draft)}
        style={({ pressed }) => [styles.prompt, { backgroundColor: pressed ? c.surface : 'transparent' }]}>
        <Icon name={p.icon} size={19} color={p.color} /><Text style={[styles.promptText, { color: c.text }]}>{p.title}</Text>
      </Pressable>)}
    </Animated.View>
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
