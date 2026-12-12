import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../constants/colors';

import { GlassSurface } from './GlassSurface';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const colors = useColors();
  return <Ionicons accessible={false} importantForAccessibility="no" name={name} size={size} color={color ?? colors.text} />;
}

export function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return <GlassSurface radius={22} interactive><Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.round}>
    {children}
  </Pressable></GlassSurface>;
}

export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(12, insets.bottom) }]}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{title}</Text>
      <RoundButton label="Cerrar" onPress={close}><Icon name="close" size={19} /></RoundButton>
    </View>
    {children}
  </View>;
}

export function Row({ icon, title, onPress, selected }: { icon: IconName; title: string; onPress: () => void; selected?: boolean }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) =>
    [styles.row, { backgroundColor: pressed || selected ? c.selected : 'transparent' }]}>
    <Icon name={icon} size={21} />
    <Text numberOfLines={2} style={{ color: c.text, fontSize: 16, flex: 1 }}>{title}</Text>
    {selected && <Icon name="checkmark" size={18} />}
  </Pressable>;
}

const styles = StyleSheet.create({
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sheet: { paddingHorizontal: 22, paddingTop: 13, flex: 1 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, marginBottom: 14 },
  title: { flex: 1, fontSize: 23, fontWeight: '600', letterSpacing: -0.6 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 49, paddingHorizontal: 12, paddingVertical: 8, gap: 14, borderRadius: 14 },
});
