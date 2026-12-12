import { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomTabs, BottomTabsScreen, ScreenStack, ScreenStackItem } from 'react-native-screens';
import { useColors } from '../constants/colors';
import { TabBar, type Tab } from './TabBar';
import type { Tool } from './Explore';

type TabProps = Parameters<typeof TabBar>[0] & { children: ReactNode; editing: boolean; sheetOpen: boolean };
const symbols = [
  { name: 'Inicio', symbol: 'house', selected: 'house.fill' },
  { name: 'Dot', symbol: 'face.smiling', selected: 'face.smiling.inverse' },
  { name: 'Explorar', symbol: 'circle.grid.2x2', selected: 'circle.grid.2x2.fill' },
] as const;

export function NativeTabs({ children, editing, sheetOpen, ...props }: TabProps) {
  const c = useColors();
  const [showingPinned, setShowingPinned] = useState(false);
  useEffect(() => { if (!sheetOpen) setShowingPinned(false); }, [sheetOpen]);
  if (Platform.OS !== 'ios') return <View style={styles.fill}>{children}{!editing && <TabBar {...props} />}</View>;
  const { tab, setTab, pinned, openTool } = props;
  const items: { name: string; symbol: string; selected: string; tool?: Tool }[] = [...symbols];
  if (pinned) items.splice(2, 0, { name: pinned.name, symbol: 'pin', selected: 'pin.fill', tool: pinned });
  const selected = showingPinned && pinned ? pinned.name : tab;
  return <BottomTabs style={styles.fill} tabBarTintColor={c.text} tabBarMinimizeBehavior="never"
    onNativeFocusChange={({ nativeEvent }) => {
      const item = items.find(i => i.name === nativeEvent.tabKey);
      if (item?.tool) { setShowingPinned(true); openTool(item.tool); }
      else if (item) { setShowingPinned(false); setTab(item.name as Tab); }
    }}>
    {items.map(item => <BottomTabsScreen key={item.name} tabKey={item.name} title={item.name} isFocused={item.name === selected}
      icon={{ sfSymbolName: item.symbol }} selectedIcon={{ sfSymbolName: item.selected }} freezeContents={false}>
      <SafeAreaProvider>{item.name === selected ? children : null}</SafeAreaProvider>
    </BottomTabsScreen>)}
  </BottomTabs>;
}

export function SheetStack({ children, sheet, close, tall }: { children: ReactNode; sheet: ReactNode; close: () => void; tall: boolean }) {
  const c = useColors();
  return <ScreenStack style={styles.fill}>
    <ScreenStackItem screenId="main" activityState={2} stackPresentation="push" headerConfig={{ hidden: true }} style={StyleSheet.absoluteFill}>
      {children}
    </ScreenStackItem>
    {!!sheet && <ScreenStackItem screenId="sheet" activityState={2} stackPresentation="formSheet" headerConfig={{ hidden: true }}
      sheetAllowedDetents={tall ? [0.5, 0.92] : [0.34, 0.60]} sheetGrabberVisible gestureEnabled
      onDismissed={close} onHeaderBackButtonClicked={close} style={StyleSheet.absoluteFill} contentStyle={{ backgroundColor: c.background }}>
      {sheet}
    </ScreenStackItem>}
  </ScreenStack>;
}
const styles = StyleSheet.create({ fill: { flex: 1 } });
