import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../constants/colors';
import { useChat } from '../context/DataContext';
import { Icon, RoundButton, Row } from './Controls';

import Animated from 'react-native-reanimated';
import { drawerIn } from './motion';

export function History({ close, select, newChat }: { close: () => void; select: (id: string) => void; newChat: () => void }) {
  const { chats, active } = useChat();
  const [query, setQuery] = useState('');
  const c = useColors();
  const insets = useSafeAreaInsets();
  const filtered = chats.filter(chat => chat.messages.some(m => m.content.toLowerCase().includes(query.toLowerCase())));
  return <Modal transparent animationType="none" onRequestClose={close}>
    <View style={styles.backdrop}>
      <Pressable accessibilityRole="button" accessibilityLabel="Cerrar historial" style={StyleSheet.absoluteFill} onPress={close} />
      <Animated.View entering={drawerIn} accessibilityViewIsModal style={[styles.panel, { backgroundColor: c.background, paddingTop: insets.top + 10, paddingBottom: insets.bottom }]}>
        <View style={styles.header}><Text style={[styles.title, { color: c.text }]}>ChatGPT</Text>
          <RoundButton label="Cerrar" onPress={close}><Icon name="close" size={18} /></RoundButton></View>
        <View style={[styles.search, { backgroundColor: c.surface }]}>
          <Icon name="search-outline" size={18} color={c.secondary} />
          <TextInput value={query} onChangeText={setQuery} accessibilityLabel="Buscar chats" placeholder="Buscar chats"
            placeholderTextColor={c.muted} style={{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 10 }} />
        </View>
        <Row icon="create-outline" title="Nuevo chat" onPress={newChat} />
        <Text style={[styles.caption, { color: c.secondary }]}>Chats recientes</Text>
        <ScrollView keyboardShouldPersistTaps="handled">
          {filtered.map(chat => <Row key={chat.id} icon="chatbubble-outline" title={chat.messages[0].content}
            selected={active === chat.id} onPress={() => select(chat.id)} />)}
          {!filtered.length && <Text style={[styles.empty, { color: c.secondary }]}>{query ? 'No se encontraron chats.' : 'Aquí aparecerán tus conversaciones.'}</Text>}
        </ScrollView>
      </Animated.View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  panel: { width: '85%', maxWidth: 390, height: '100%', paddingHorizontal: 15 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 3, marginBottom: 18 },
  title: { flex: 1, fontSize: 24, fontWeight: '600', letterSpacing: -1 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 43, paddingHorizontal: 13, borderRadius: 20, marginBottom: 12 },
  caption: { fontSize: 13, fontWeight: '600', marginHorizontal: 12, marginTop: 24, marginBottom: 9 },
  empty: { fontSize: 15, margin: 12 },
});
