import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { useColors } from '../constants/colors';
import { imageUri } from '../services/images';
import { Icon, RoundButton } from './Controls';
import { messageIn } from './motion';

export function CreatingImage() {
  const c = useColors();
  return <Animated.View entering={messageIn} style={[styles.pending, { backgroundColor: c.surface }]}>
    <ActivityIndicator color={c.secondary} />
    <Text accessibilityLiveRegion="polite" style={[styles.status, { color: c.secondary }]}>Creando imagen…</Text>
  </Animated.View>;
}

export function ChatImage({ filename, prompt, thumbnail = false }: {
  filename: string; prompt: string; thumbnail?: boolean;
}) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(false);
  const uri = imageUri(filename);
  const close = () => setOpen(false);
  async function share() {
    try {
      await Share.share({ url: uri });
    } catch {
      Alert.alert('No se pudo compartir la imagen.');
    }
  }

  return <Animated.View entering={messageIn} style={thumbnail ? styles.thumbnail : styles.result}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Ver imagen, ' + prompt}
      testID="generated-image" onPress={() => setOpen(true)} disabled={missing}
      style={[styles.frame, { backgroundColor: c.surface, borderRadius: thumbnail ? 14 : 22 }]}>
      {missing ? <Text style={[styles.status, { color: c.secondary }]}>Imagen no disponible</Text> :
        <Image source={{ uri }} style={StyleSheet.absoluteFill} onError={() => setMissing(true)} />}
    </Pressable>
    {open && <Modal visible animationType="fade" onRequestClose={close} presentationStyle="fullScreen">
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <SafeAreaView style={[styles.viewer, { backgroundColor: c.background }]}>
          <View style={styles.toolbar}>
            <RoundButton label="Cerrar imagen" onPress={close}><Icon name="close" /></RoundButton>
            {Platform.OS === 'ios' && <RoundButton label="Compartir imagen" onPress={share}>
              <Icon name="share-outline" />
            </RoundButton>}
          </View>
          <ScrollView maximumZoomScale={4} minimumZoomScale={1} centerContent contentContainerStyle={styles.zoom}>
            <Image accessibilityLabel={prompt} source={{ uri }} style={styles.large} resizeMode="contain" />
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>}
  </Animated.View>;
}

const styles = StyleSheet.create({
  result: { width: '100%', maxWidth: 520, alignSelf: 'flex-start' },
  thumbnail: { width: '48%' },
  frame: { aspectRatio: 1, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  pending: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', padding: 16, gap: 10, borderRadius: 18 },
  status: { fontSize: 16, textAlign: 'center' },
  viewer: { flex: 1 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 6 },
  zoom: { flexGrow: 1, justifyContent: 'center' },
  large: { width: '100%', aspectRatio: 1 },
});
