import { requireOptionalNativeModule } from 'expo';
import type { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

const recognition = requireOptionalNativeModule<typeof ExpoSpeechRecognitionModule>('ExpoSpeechRecognition');

export function useDictation() {
  const [listening, setListening] = useState(false);
  const listener = useRef<((text: string) => void) | null>(null);
  const session = useRef(0);
  useEffect(() => {
    if (!recognition) return;
    const result = recognition.addListener('result', e => {
      if (e.results[0]) listener.current?.(e.results[0].transcript);
    });
    const end = recognition.addListener('end', () => { listener.current = null; setListening(false); });
    const error = recognition.addListener('error', e => {
      if (listener.current && e.error !== 'aborted') Alert.alert('Dictado', 'No se pudo reconocer la voz. Inténtalo de nuevo.');
    });
    return () => { session.current++; listener.current = null; result.remove(); end.remove(); error.remove(); recognition.abort(); };
  }, []);

  function cancel() {
    session.current++;
    if (listener.current) {
      listener.current = null;
      recognition?.abort();
      setListening(false);
    }
  }

  async function start(onResult: (text: string) => void) {
    if (listener.current) { recognition?.stop(); return; }
    if (!recognition?.isRecognitionAvailable()) {
      Alert.alert('Dictado no disponible', 'También puedes escribir con el teclado.');
      return;
    }
    const token = ++session.current;
    try {
      const permission = await recognition.requestPermissionsAsync();
      if (token !== session.current) return;
      if (!permission.granted) {
        Alert.alert('Activa el dictado', 'Permite el acceso al micrófono y al reconocimiento de voz en Ajustes.');
        return;
      }
      listener.current = onResult;
      setListening(true);
      recognition.start({ lang: 'es', interimResults: true, continuous: false });
    } catch {
      cancel();
      Alert.alert('Dictado no disponible', 'Vuelve a intentarlo desde el teclado.');
    }
  }

  return { start, cancel, listening, available: !!recognition };
}
