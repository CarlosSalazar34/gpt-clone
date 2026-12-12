import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useColors } from '../constants/colors';
import { Icon, type IconName } from './Controls';
import { GlassSurface } from './GlassSurface';
import type { Tool } from './Explore';

export type Tab = 'Inicio' | 'Dot' | 'Explorar';
interface Props {
  tab: Tab; setTab: (tab: Tab) => void; pinned?: Tool;
  openTool: (tool: Tool) => void; pinMenu: (tool: Tool) => void;
}

const width = 64;
export function TabBar({ tab, setTab, pinned, openTool, pinMenu }: Props) {
  const c = useColors();
  const index = tab === 'Inicio' ? 0 : tab === 'Dot' ? 1 : pinned ? 3 : 2;
  const position = useSharedValue(index * width);
  useEffect(() => {
    position.value = withSpring(index * width, { damping: 24, stiffness: 285, mass: 0.85, reduceMotion: ReduceMotion.System });
  }, [index, position]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: position.value }] }));

  function item(label: Tab, icon: IconName) {
    const selected = label === tab;
    return <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }}
      style={styles.tab} onPress={() => setTab(label)}>
      {label === 'Explorar' ? <View style={styles.grid}>{[0, 1, 2, 3].map(i => <View key={i}
        style={[styles.dot, { borderColor: c.text, backgroundColor: selected ? c.text : 'transparent' }]} />)}</View> :
        <Icon name={icon} size={21} />}
    </Pressable>;
  }

  return <GlassSurface radius={27} style={styles.bar}>
    <Animated.View pointerEvents="none" style={[styles.selection, { backgroundColor: c.selected }, slide]} />
    {item('Inicio', tab === 'Inicio' ? 'home' : 'home-outline')}{item('Dot', 'happy-outline')}
    {pinned && <Pressable accessibilityRole="button" accessibilityLabel={pinned.name + ' fijado'} style={styles.tab}
      onPress={() => openTool(pinned)} onLongPress={() => pinMenu(pinned)}><Icon name={pinned.icon} size={21} /></Pressable>}
    {item('Explorar', 'grid-outline')}
  </GlassSurface>;
}
const styles = StyleSheet.create({
  bar: { alignSelf: 'center', flexDirection: 'row', padding: 3 },
  tab: { width, height: 44, alignItems: 'center', justifyContent: 'center' },
  selection: { position: 'absolute', top: 4, left: 4, width: width - 2, height: 42, borderRadius: 22 },
  grid: { width: 19, height: 19, flexDirection: 'row', gap: 3, flexWrap: 'wrap' },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5 },
});
