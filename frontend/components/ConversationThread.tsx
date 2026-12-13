import { useLayoutEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useColors } from '../constants/colors';
import type { Message } from '../services/chat';
import { AssistantReply } from './AssistantReply';
import { ChatImage, CreatingImage } from './ChatImage';
import { Icon, RoundButton, Row } from './Controls';
import { messageIn, screenOut } from './motion';

interface Props {
  messages: Message[]; partial?: string; loading: boolean; generatingImage: boolean; error?: string; retry: () => void;
}

export function ConversationThread({ messages, partial, loading, generatingImage, error, retry }: Props) {
  const c = useColors();
  const list = useRef<FlatList<Message>>(null);
  const following = useRef(true);
  const size = useRef({ content: 0, viewport: 0 });
  const [showJump, setShowJump] = useState(false);
  const reducedMotion = useReducedMotion();
  const rows = loading ? [...messages, { role: 'assistant' as const, content: partial ?? '' }] : messages;

  function scrollToBottom(animated: boolean) {
    const { content, viewport } = size.current;
    if (following.current && viewport && content) {
      list.current?.scrollToOffset({ offset: Math.max(0, content - viewport), animated: animated && !reducedMotion });
    }
  }
  function resume() {
    following.current = true;
    setShowJump(false);
    scrollToBottom(true);
  }
  function finishScroll({ nativeEvent: { contentSize, contentOffset, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) {
    following.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 75;
    setShowJump(!following.current);
  }
  useLayoutEffect(() => {
    if (loading) resume();
  }, [loading]);

  return <View style={styles.container}>
    <FlatList ref={list} data={rows} keyExtractor={(_, index) => String(index)} contentContainerStyle={styles.thread}
    keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
    onScrollBeginDrag={() => { following.current = false; }}
    onScrollEndDrag={finishScroll} onMomentumScrollEnd={finishScroll}
    onLayout={event => {
      size.current.viewport = event.nativeEvent.layout.height;
      scrollToBottom(false);
    }}
    onContentSizeChange={(_, height) => {
      const grew = size.current.content > 0 && height > size.current.content;
      size.current.content = height;
      scrollToBottom(grew && (generatingImage || !!rows.at(-1)?.imageFile));
    }}
    renderItem={({ item, index }) => {
      if (item.role === 'user') return (
        <Animated.View entering={messageIn} style={[styles.bubble, { backgroundColor: c.selected }]}>
          <Text selectable style={[styles.body, { color: c.text }]}>{item.content}</Text>
        </Animated.View>
      );
      if (item.imageFile) return <ChatImage filename={item.imageFile} prompt={item.content} />;
      const streaming = loading && index === messages.length;
      if (streaming && generatingImage) return <CreatingImage />;
      return <AssistantReply content={item.content} streaming={streaming} />;
    }}
    ListFooterComponent={error ? <View><Text style={{ color: c.error }}>{error}</Text>
      <Row icon="refresh-outline" title="Reintentar" onPress={retry} /></View> : null} />
    {showJump && <Animated.View entering={messageIn} exiting={screenOut} style={styles.jump}>
      <RoundButton label="Ir al último mensaje" onPress={resume}><Icon name="arrow-down" /></RoundButton>
    </Animated.View>}
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  jump: { position: 'absolute', alignSelf: 'center', bottom: 8 },
  thread: { width: '100%', maxWidth: 740, alignSelf: 'center', paddingHorizontal: 19, paddingVertical: 14, gap: 19 },
  bubble: { alignSelf: 'flex-end', borderRadius: 21, maxWidth: '85%', paddingVertical: 10, paddingHorizontal: 16 },
  body: { fontSize: 17, lineHeight: 24 },
});
