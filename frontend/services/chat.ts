import { fetch } from 'expo/fetch';
import { Platform } from 'react-native';
import { saveImage } from './images';

export const chatModels = {
  'gpt-4o-mini': 'GPT-4o mini',
  'gpt-4.1': 'GPT-4.1',
  'gpt-5.4-mini': 'GPT-5.4 mini',
  'gpt-5.5': 'GPT-5.5',
} as const;
export type ChatModel = keyof typeof chatModels;
export const defaultModel: ChatModel = 'gpt-4o-mini';

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  imageFile?: string;
  createImage?: boolean;
}
export class ChatServiceError extends Error {}
const unavailable = 'No se pudo obtener una respuesta.';
const rateLimit = 'El servicio de chat ha alcanzado su límite de uso.';

function imageReply(prompt: string, base64: string): Message {
  try {
    return { role: 'assistant', content: prompt, imageFile: saveImage(base64) };
  } catch {
    throw new ChatServiceError('No se pudo guardar la imagen. Comprueba el espacio disponible.');
  }
}

export async function requestReply(
  messages: Message[], model: ChatModel, signal: AbortSignal, onText: (text: string) => void, onImageStart: () => void,
): Promise<Message> {
  const api = process.env.EXPO_PUBLIC_API_URL ||
    (__DEV__ ? 'http://' + (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1') + ':5000' : '');
  if (!api) throw new ChatServiceError('Configura la dirección del servicio de chat.');
  const mode = messages.at(-1)?.createImage ? 'image' : 'auto';
  const history = mode === 'image' ? messages.slice(-1) : messages;
  const response = await fetch(api.replace(/\/$/, '') + '/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
    body: JSON.stringify({
      mode, model,
      messages: history.map(({ role, content, imageFile }) => ({
        role, content: imageFile ? 'Imagen generada con esta descripción: ' + content : content,
      })),
    }), signal,
  });
  if (response.status === 429) throw new ChatServiceError(rateLimit);
  if (!response.ok) throw new ChatServiceError(unavailable);
  if (!response.headers.get('content-type')?.includes('application/x-ndjson')) {
    const result = await response.json();
    if (typeof result.response !== 'string' || !result.response.trim()) throw new ChatServiceError(unavailable);
    return result.image ? imageReply(result.response, result.image) : { role: 'assistant', content: result.response };
  }
  const reader = response.body?.getReader();
  if (!reader) throw new ChatServiceError(unavailable);
  const decoder = new TextDecoder();
  let pending = '';
  let text = '';
  let image: { image: string; prompt: string } | undefined;
  let generating = mode === 'image';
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
        if (event.error === 'rate_limit') throw new ChatServiceError(rateLimit);
        if (event.error === 'image_rejected') throw new ChatServiceError('Prueba con otra descripción para la imagen.');
        if (event.error) throw new ChatServiceError(generating ? 'No se pudo crear la imagen.' : unavailable);
        if (event.status === 'generating_image') {
          generating = true;
          onImageStart();
        }
        if (typeof event.image === 'string' && event.image && typeof event.prompt === 'string') image = event;
        if (event.done) {
          if (image) return imageReply(image.prompt, image.image);
          if (generating || !text) throw new ChatServiceError('La respuesta se interrumpió.');
          return { role: 'assistant', content: text };
        }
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
