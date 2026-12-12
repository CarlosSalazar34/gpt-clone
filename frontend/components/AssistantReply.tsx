import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Markdown from 'react-native-markdown-display';
import { useColors } from '../constants/colors';

function nextBoundary(text: string, start: number) {
  const remaining = text.length - start;
  const count = Math.min(remaining, Math.max(16, Math.ceil(remaining / 5)));
  if (count === remaining) return text.length;
  const end = start + count;
  const space = text.indexOf(' ', end);
  if (space !== -1 && space - end < 12) return space + 1;
  // Keep a surrogate pair together when a long word has no nearby space.
  return /[\uD800-\uDBFF]/.test(text.charAt(end - 1)) ? end + 1 : end;
}

export const AssistantReply = memo(function AssistantReply({ content, streaming }: { content: string; streaming: boolean }) {
  const c = useColors();
  const reducedMotion = useReducedMotion();
  const wasLive = useRef(streaming).current;
  const [range, setRange] = useState({ start: 0, end: 0 });
  const opacity = useSharedValue(0);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const commit = useCallback((end: number) => setRange(current =>
    current.end === end ? { start: end, end } : current), []);

  // New network chunks extend the queue without restarting the current fade.
  useEffect(() => {
    if (!wasLive || reducedMotion || range.start !== range.end || range.end >= content.length) return;
    setRange({ start: range.end, end: nextBoundary(content, range.end) });
  }, [content, range, reducedMotion, wasLive]);

  useLayoutEffect(() => {
    if (range.start === range.end || reducedMotion) return;
    opacity.value = 0;
    opacity.value = withTiming(1, {
      duration: 150, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System,
    }, finished => { if (finished) runOnJS(commit)(range.end); });
    return () => cancelAnimation(opacity);
  }, [commit, opacity, range, reducedMotion]);

  const complete = !streaming && (!wasLive || reducedMotion || range.start >= content.length);
  if (complete) return <View testID="assistant-reply"><Markdown style={{
    body: { color: c.text, fontSize: 17, lineHeight: 25 },
    code_inline: { backgroundColor: c.surface, color: c.text }, code_block: { backgroundColor: c.surface, color: c.text },
    fence: { backgroundColor: c.surface, borderColor: c.border, color: c.text },
  }}>{content}</Markdown></View>;

  if (!content) return <Text style={[styles.body, { color: c.secondary }]}>Escribiendo…</Text>;
  if (reducedMotion) return <Text testID="assistant-stream" style={[styles.body, { color: c.text }]}>{content}</Text>;
  const prefix = content.slice(0, range.start);
  const incoming = content.slice(range.start, range.end);
  const body = [styles.body, { color: c.text }];
  return <View testID="assistant-stream" accessible accessibilityLabel={content.slice(0, range.end)}>
    <Text style={body}>{prefix}<Text style={styles.clear}>{incoming}</Text></Text>
    {!!incoming && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, fade]}>
      <Text style={body}><Text style={styles.clear}>{prefix}</Text>{incoming}</Text>
    </Animated.View>}
  </View>;
});

const styles = StyleSheet.create({
  body: { fontSize: 17, lineHeight: 25, padding: 0 },
  clear: { color: 'transparent' },
});
