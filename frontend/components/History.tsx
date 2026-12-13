import { useRef, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../constants/colors';
import { useChat } from '../context/DataContext';
import { Icon, RoundButton, Row } from './Controls';

import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { drawerClose, drawerOpen } from './motion';

export function History({ close, select, newChat }: { close: () => void; select: (id: string) => void; newChat: () => void }) {
  const { chats, active } = useChat();
  const [query, setQuery] = useState('');
  const c = useColors();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width * 0.85, 390);
  const progress = useSharedValue(0);
  const closing = useRef(false);
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.value - 1) * width }] }));
  const filtered = query ? chats.filter(chat => chat.messages.some(m => m.content.toLowerCase().includes(query.toLowerCase()))) : chats;

  function dismiss(action?: () => void) {
    if (closing.current) return;
    closing.current = true;
    Keyboard.dismiss();
    progress.value = withTiming(0, drawerClose, finished => {
      if (finished) runOnJS(close)();
    });
    action?.();
  }

  return <Modal transparent animationType="none" onRequestClose={() => dismiss()}
    onShow={() => { if (!closing.current) progress.value = withTiming(1, drawerOpen); }}>
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar historial" style={StyleSheet.absoluteFill} onPress={() => dismiss()} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal onAccessibilityEscape={() => dismiss()} style={[styles.panel, slide, { width, backgroundColor: c.background, paddingTop: insets.top + 10, paddingBottom: insets.bottom }]}>
        <View style={styles.header}><Text style={[styles.title, { color: c.text }]}>ChatGPT</Text>
          <RoundButton label="Cerrar" onPress={() => dismiss()}><Icon name="close" size={18} /></RoundButton></View>
        <View style={[styles.search, { backgroundColor: c.surface }]}>
          <Icon name="search-outline" size={18} color={c.secondary} />
          <TextInput value={query} onChangeText={setQuery} accessibilityLabel="Buscar chats" placeholder="Buscar chats"
            placeholderTextColor={c.muted} style={{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 10 }} />
        </View>
        <Row icon="create-outline" title="Nuevo chat" onPress={() => dismiss(newChat)} />
        <Text style={[styles.caption, { color: c.secondary }]}>Chats recientes</Text>
        <ScrollView keyboardShouldPersistTaps="handled">
          {filtered.map(chat => <Row key={chat.id} icon="chatbubble-outline" title={chat.messages[0].content}
            selected={active === chat.id} onPress={() => dismiss(() => select(chat.id))} />)}
          {!filtered.length && <Text style={[styles.empty, { color: c.secondary }]}>{query ? 'No se encontraron chats.' : 'Aquí aparecerán tus conversaciones.'}</Text>}
        </ScrollView>
      </Animated.View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.3)' },
  panel: { height: '100%', paddingHorizontal: 15 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 3, marginBottom: 18 },
  title: { flex: 1, fontSize: 24, fontWeight: '600', letterSpacing: -1 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 43, paddingHorizontal: 13, borderRadius: 20, marginBottom: 12 },
  caption: { fontSize: 13, fontWeight: '600', marginHorizontal: 12, marginTop: 24, marginBottom: 9 },
  empty: { fontSize: 15, margin: 12 },
});
