import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useColors } from '../constants/colors';
import { Icon, type IconName } from './Controls';

export interface Tool { name: string; icon: IconName; color: string; description: string }
export const tools: Tool[] = [
  { name: 'Espacio', icon: 'documents', color: '#F4B700', description: 'Reúne archivos y documentos en un espacio de trabajo de ChatGPT.' },
  { name: 'Proyectos', icon: 'folder', color: '#00ADF5', description: 'Organiza tus conversaciones por proyecto.' },
  { name: 'Imágenes', icon: 'images', color: '#008DFA', description: 'Crea imágenes y consulta tu biblioteca en ChatGPT.' },
  { name: 'Programados', icon: 'time', color: '#8A31F4', description: 'Consulta y administra tus tareas programadas en ChatGPT.' },
  { name: 'Codex', icon: 'terminal', color: '#1763FF', description: 'Trabaja con código y repositorios en Codex.' },
  { name: 'Plugins', icon: 'extension-puzzle', color: '#00B494', description: 'Conecta herramientas con tu cuenta de ChatGPT.' },
  { name: 'Finanzas', icon: 'cash', color: '#80B700', description: 'Accede a las herramientas de finanzas de ChatGPT.' },
  { name: 'Salud', icon: 'heart-circle', color: '#FF2465', description: 'Accede al espacio de salud de tu cuenta de ChatGPT.' },
  { name: 'Sitios', icon: 'globe', color: '#E7722B', description: 'Crea y administra sitios desde ChatGPT.' },
];

export function Explore({ query, open, pin }: { query: string; open: (tool: Tool) => void; pin: (tool: Tool) => void }) {
  const c = useColors();
  const filtered = tools.filter(t => t.name.toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es')));
  return <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.scroll}>
    <Text style={[styles.hint, { color: c.secondary }]}>Mantén pulsada una herramienta para fijarla en la barra.</Text>
    <View style={styles.grid}>{filtered.map(t =>
      <Pressable key={t.name} accessibilityRole="button" accessibilityLabel={t.name} onPress={() => open(t)} onLongPress={() => pin(t)}
        accessibilityActions={[{ name: 'longpress', label: 'Cambiar acceso en la barra' }]}
        onAccessibilityAction={e => { if (e.nativeEvent.actionName === 'longpress') pin(t); }}
        style={({ pressed }) => [styles.card, { borderColor: c.border, backgroundColor: pressed ? c.surface : c.background }]}>
        <Text style={{ color: c.text, fontSize: 16 }}>{t.name}</Text><Icon name={t.icon} color={t.color} size={26} />
      </Pressable>)}</View>
    {!filtered.length && <Text style={[styles.hint, { color: c.secondary }]}>No se encontraron herramientas.</Text>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  scroll: { width: '100%', maxWidth: 740, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24 },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 10, marginBottom: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  card: { width: '48%', minHeight: 113, padding: 17, justifyContent: 'space-between', gap: 12, borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowRadius: 14, shadowOpacity: 0.045, elevation: 2 },
});
