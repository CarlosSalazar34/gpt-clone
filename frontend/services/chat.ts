import { fetch } from 'expo/fetch';
import { Platform } from 'react-native';

export interface Message { role: 'user' | 'assistant' | 'system'; content: string }
export class ChatServiceError extends Error {}
const unavailable = 'No se pudo obtener una respuesta.';
const rateLimit = 'El servicio de chat ha alcanzado su límite de uso.';

export async function requestReply(messages: Message[], signal: AbortSignal, onText: (text: string) => void): Promise<string> {
  const api = process.env.EXPO_PUBLIC_API_URL ||
    (__DEV__ ? 'http://' + (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1') + ':5000' : '');
  if (!api) throw new ChatServiceError('Configura la dirección del servicio de chat.');
  const response = await fetch(api.replace(/\/$/, '') + '/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
    body: JSON.stringify({ messages }), signal,
  });
  if (response.status === 429) throw new ChatServiceError(rateLimit);
  if (!response.ok) throw new ChatServiceError(unavailable);
  if (!response.headers.get('content-type')?.includes('application/x-ndjson')) {
    const result = await response.json();
    if (typeof result.response !== 'string' || !result.response.trim()) throw new ChatServiceError(unavailable);
    return result.response;
  }
  const reader = response.body?.getReader();
  if (!reader) throw new ChatServiceError(unavailable);
  const decoder = new TextDecoder();
  let pending = '';
  let text = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) throw new ChatServiceError('La respuesta se interrumpió.');
      pending += decoder.decode(chunk.value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.error) throw new ChatServiceError(event.error === 'rate_limit' ? rateLimit : unavailable);
        if (event.done && text) return text;
        if (typeof event.delta === 'string') {
          text += event.delta;
          onText(text);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
