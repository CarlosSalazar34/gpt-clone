import { useRef } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useColors } from '../constants/colors';
import type { Message } from '../services/chat';
import { AssistantReply } from './AssistantReply';
import { Row } from './Controls';
import { messageIn } from './motion';

interface Props {
  messages: Message[]; partial?: string; loading: boolean; error?: string; retry: () => void;
}

export function ConversationThread({ messages, partial, loading, error, retry }: Props) {
  const c = useColors();
  const list = useRef<FlatList<Message>>(null);
  const following = useRef(true);
  const rows = loading ? [...messages, { role: 'assistant' as const, content: partial ?? '' }] : messages;
  return <FlatList ref={list} data={rows} keyExtractor={(_, index) => String(index)} contentContainerStyle={styles.thread}
    keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" scrollEventThrottle={32}
    onScrollBeginDrag={() => { following.current = false; }}
    onScroll={({ nativeEvent: { contentSize, contentOffset, layoutMeasurement } }) => {
      following.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 75;
    }}
    onContentSizeChange={() => { if (following.current) list.current?.scrollToEnd({ animated: false }); }}
    renderItem={({ item, index }) => item.role === 'user' ?
      <Animated.View entering={messageIn} style={[styles.bubble, { backgroundColor: c.selected }]}>
        <Text selectable style={[styles.body, { color: c.text }]}>{item.content}</Text>
      </Animated.View> : <AssistantReply content={item.content} streaming={loading && index === messages.length} />}
    ListFooterComponent={error ? <View><Text style={{ color: c.error }}>{error}</Text>
      <Row icon="refresh-outline" title="Reintentar" onPress={retry} /></View> : null} />;
}

const styles = StyleSheet.create({
  thread: { width: '100%', maxWidth: 740, alignSelf: 'center', paddingHorizontal: 19, paddingVertical: 14, gap: 19 },
  bubble: { alignSelf: 'flex-end', borderRadius: 21, maxWidth: '85%', paddingVertical: 10, paddingHorizontal: 16 },
  body: { fontSize: 17, lineHeight: 24 },
});
