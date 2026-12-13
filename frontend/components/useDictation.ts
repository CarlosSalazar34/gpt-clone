import { requireOptionalNativeModule } from 'expo';
import * as Speech from 'expo-speech';
import type { ExpoSpeechRecognitionErrorCode, ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';

const recognition = requireOptionalNativeModule<typeof ExpoSpeechRecognitionModule>('ExpoSpeechRecognition');

async function spanishLocale() {
  // The iOS recognizer matches a complete identifier from SFSpeechRecognizer.supportedLocales.
  if (!recognition || Platform.OS !== 'ios') return 'es-MX';
  const { locales } = await recognition.getSupportedLocales({});
  const spanish = locales.filter(id => /^es([-_]|$)/i.test(id));
  const preferred = [Intl.DateTimeFormat().resolvedOptions().locale, 'es-VE', 'es-MX', 'es-US', 'es-ES'];
  for (const id of preferred) {
    const match = spanish.find(locale => locale.replace('_', '-').toLowerCase() === id.toLowerCase());
    if (match) return match;
  }
  return spanish[0];
}

function explainError(code: ExpoSpeechRecognitionErrorCode) {
  if (code === 'aborted') return;
  if (code === 'not-allowed') {
    Alert.alert('Activa el dictado', 'Permite el acceso al micrófono y al reconocimiento de voz en Ajustes.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Abrir Ajustes', onPress: () => { void Linking.openSettings(); } },
    ]);
    return;
  }
  const hints: Partial<Record<ExpoSpeechRecognitionErrorCode, string>> = {
    'language-not-supported': 'El reconocimiento de voz en español no está disponible en este dispositivo.',
    'service-not-allowed': 'El reconocimiento de voz no está disponible ahora. Revisa los ajustes de dictado.',
    'audio-capture': 'No se pudo iniciar el micrófono. Comprueba si otra app está usándolo.',
    'no-speech': 'No se detectó voz. Toca el micrófono e inténtalo de nuevo.',
    'network': 'Revisa tu conexión a internet y vuelve a intentarlo.',
    'interrupted': 'Se interrumpió el dictado. Toca el micrófono para continuar.',
  };
  Alert.alert('Dictado', hints[code] ?? 'No se pudo reconocer la voz. Inténtalo de nuevo.');
}

type Session = { onResult: (text: string) => void; started: boolean; confirmed: string };

export function useDictation() {
  const [listening, setListening] = useState(false);
  const session = useRef<Session | null>(null);
  function finish() {
    session.current = null;
    setListening(false);
  }
  function cancel() {
    if (!session.current) return;
    const { started } = session.current;
    finish();
    if (started) recognition?.abort();
  }

  useEffect(() => {
    if (!recognition) return;
    const result = recognition.addListener('result', e => {
      const current = session.current;
      const text = e.results[0]?.transcript.trim();
      if (!current?.started || !text) return;
      const draft = [current.confirmed, text].filter(Boolean).join(' ');
      if (e.isFinal) current.confirmed = draft;
      current.onResult(draft);
    });
    const end = recognition.addListener('end', () => { if (session.current?.started) finish(); });
    const error = recognition.addListener('error', e => {
      if (!session.current?.started || e.error === 'aborted') return;
      finish();
      explainError(e.error);
    });
    return () => {
      result.remove(); end.remove(); error.remove();
      if (session.current?.started) recognition.abort();
      session.current = null;
    };
  }, []);

  async function start(onResult: (text: string) => void) {
    if (!recognition) return;
    if (session.current) {
      if (session.current.started) recognition.stop();
      else cancel();
      return;
    }
    const current: Session = { onResult, started: false, confirmed: '' };
    session.current = current;
    setListening(true);
    try {
      await Speech.stop();
      if (current !== session.current) return;
      const permission = await recognition.requestPermissionsAsync();
      if (current !== session.current) return;
      if (!permission.granted) {
        finish();
        explainError('not-allowed');
        return;
      }
      const lang = await spanishLocale();
      if (current !== session.current) return;
      if (!lang) {
        finish();
        explainError('language-not-supported');
        return;
      }
      current.started = true;
      recognition.start({ lang, iosTaskHint: 'dictation', interimResults: true, continuous: false });
    } catch {
      if (current !== session.current) return;
      cancel();
      explainError('service-not-allowed');
    }
  }

  return { start, cancel, listening, available: !!recognition };
}
