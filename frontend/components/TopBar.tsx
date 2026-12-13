import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '../constants/colors';
import { Icon, RoundButton } from './Controls';

export function TopBar({ model, openModel, openMenu, explore, voiceAvailable, action }: {
  model: string; openModel: () => void; openMenu: () => void; explore: boolean; voiceAvailable: boolean; action: () => void;
}) {
  const c = useColors();
  return <View style={styles.bar}>
    <RoundButton label="Abrir historial" onPress={openMenu}>
      <View style={styles.menu}><View style={[styles.line, { backgroundColor: c.text }]} />
        <View style={[styles.line, { width: 11, backgroundColor: c.text }]} /></View>
    </RoundButton>
    {!explore && <Pressable accessibilityRole="button" accessibilityLabel={'Cambiar modelo, ' + model}
      onPress={openModel} style={({ pressed }) => [styles.identity, { opacity: pressed ? 0.6 : 1 }]}>
      <Image source={require('../assets/images/openai.png')} resizeMode="contain" style={{ width: 23, height: 23, tintColor: c.text }} />
      <Text numberOfLines={1} style={[styles.title, { color: c.text }]}>{model}</Text>
      <Icon name="chevron-down" size={14} color={c.secondary} />
    </Pressable>}
    {(explore || voiceAvailable) && <RoundButton label={explore ? 'Ajustes' : 'Modo de voz'} onPress={action}>
      {explore ? <Icon name="settings-outline" size={21} /> :
      <View style={styles.wave}>{[9, 16, 22, 13, 7].map((height, i) =>
        <View key={i} style={{ height, width: 2, borderRadius: 1, backgroundColor: c.text }} />)}</View>}
    </RoundButton>}
  </View>;
}

const styles = StyleSheet.create({
  bar: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, gap: 12 },
  identity: { position: 'absolute', left: 72, right: 72, minHeight: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
  title: { textAlign: 'center', fontSize: 16, fontWeight: '600', flexShrink: 1 },
  menu: { width: 18, gap: 5 }, line: { width: 18, height: 1.8, borderRadius: 2 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 3 },
});
