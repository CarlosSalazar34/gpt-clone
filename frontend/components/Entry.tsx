import { useState, type RefObject } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useColors } from '../constants/colors';
import { Icon } from './Controls';

import Animated from 'react-native-reanimated';
import { GlassSurface } from './GlassSurface';
import { resize, toolsIn } from './motion';

interface Props {
  input: RefObject<TextInput | null>; value: string; onChange: (value: string) => void;
  expanded: boolean; setExpanded: (expanded: boolean) => void; search: boolean; busy: boolean;
  openMenu: (menu: 'tools' | 'model') => void; disabled: boolean; onSend: () => void; onDictate: () => void; listening: boolean; voiceAvailable: boolean;
}

export function Entry({ input, value, onChange, expanded, setExpanded, search, busy, disabled,
  onSend, onDictate, listening, voiceAvailable, openMenu }: Props) {
  const c = useColors();
  const [inputHeight, setInputHeight] = useState(32);
  const multiline = expanded && !search;

  const mic = voiceAvailable && <Pressable accessibilityRole="button"
    accessibilityLabel={listening ? 'Detener dictado' : 'Dictar'} onPress={onDictate} style={styles.tap}>
    <Icon name={listening ? 'stop-circle' : 'mic-outline'} size={22} />
  </Pressable>;
  const plus = <Pressable accessibilityRole="button" accessibilityLabel="Añadir archivo"
    style={styles.tap} onPress={() => openMenu('tools')}><Icon name="add" size={26} /></Pressable>;

  return <View style={styles.dock}>
    <Animated.View layout={resize}><GlassSurface radius={multiline ? 25 : 26} style={[styles.capsule, multiline && styles.expanded]}>
      {!multiline && (search ? <View style={styles.tap}><Icon name="search-outline" size={21} /></View> : plus)}
      <TextInput ref={input} testID={search ? "tool-search" : "chat-message"} accessibilityLabel={search ? 'Buscar herramientas' : 'Mensaje'} value={value} onChangeText={onChange}
        onFocus={() => setExpanded(true)} onBlur={() => setExpanded(false)}
        multiline={!search} placeholder={listening ? 'Escuchando…' : search ? 'Buscar' : 'Pregunta lo que quieras'}
        placeholderTextColor={c.muted} selectionColor={c.text} keyboardAppearance={c.background === '#FFFFFF' ? 'light' : 'dark'}
        onContentSizeChange={e => setInputHeight(Math.ceil(e.nativeEvent.contentSize.height))}
        style={[styles.input, { color: c.text, textAlign: expanded || value ? 'left' : 'center' },
          multiline && { height: Math.min(132, Math.max(43, inputHeight)), width: '100%', fontSize: 18, paddingHorizontal: 10 }]} />
      {multiline && <Animated.View entering={toolsIn} style={styles.tools}>{plus}
        <Pressable accessibilityRole="button" accessibilityLabel="Modelo GPT-4o mini" onPress={() => openMenu('model')} style={styles.model}>
          <Text style={{ color: c.text, fontSize: 15, fontWeight: '500' }}>GPT-4o <Text style={{ color: c.secondary }}>mini</Text></Text>
        </Pressable>
        <View style={styles.space} />{!value.trim() && mic}
        {(value.trim() || busy) ? <Pressable accessibilityRole="button" accessibilityLabel="Enviar mensaje"
          disabled={disabled || busy || !value.trim()} onPress={onSend} style={[styles.send, { backgroundColor: c.text }]}>
          {busy ? <ActivityIndicator size="small" color={c.inverse} /> : <Icon name="arrow-up" size={23} color={c.inverse} />}
        </Pressable> : null}
      </Animated.View>}
      {!multiline && (search && value ? <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => onChange('')} style={styles.tap}>
        <Icon name="close-circle" size={20} color={c.muted} /></Pressable> :
        !search && value.trim() ? <Pressable accessibilityRole="button" accessibilityLabel="Enviar mensaje" disabled={disabled || busy}
          onPress={onSend} style={styles.tap}><Icon name="arrow-up-circle" size={31} /></Pressable> : mic)}
    </GlassSurface></Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  dock: { width: '100%', maxWidth: 740, paddingHorizontal: 17, alignSelf: 'center', paddingTop: 6, paddingBottom: 6 },
  capsule: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 3 },
  expanded: { alignItems: 'stretch', flexDirection: 'column', paddingHorizontal: 8, paddingVertical: 6 },
  tap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { fontSize: 16, paddingVertical: 8, paddingHorizontal: 7, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  tools: { flexDirection: 'row', alignItems: 'center' }, space: { flex: 1 },
  model: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 5 },
  send: { width: 36, height: 36, borderRadius: 18, marginHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
});
