import { Alert } from 'react-native';
import { emptyArchive, readArchive, writeArchive } from '../services/localArchive';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { chatModels, ChatServiceError, defaultModel, requestReply, type ChatModel, type Message } from '../services/chat';
export type { Message } from '../services/chat';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

function useChatState() {
  const [archive, setArchive] = useState(emptyArchive);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(newId);
  const [project, setProject] = useState<string>();
  const [pending, setPending] = useState<Record<string, 'text' | 'image' | undefined>>({});
  const [partials, setPartials] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const requests = useRef(new Map<string, AbortController>()).current;
  const saves = useRef(Promise.resolve());
  const chat = archive.chats.find(c => c.id === active);
  const messages = chat?.messages ?? [];
  const selected = chat ? chat.model : archive.preferredModel;
  const model = selected && Object.hasOwn(chatModels, selected) ? selected : defaultModel;

  useEffect(() => {
    let mounted = true;
    readArchive().then(value => {
      if (mounted) { setArchive(value); setReady(true); }
    }).catch(() => {
      if (mounted) Alert.alert('No se pudo abrir el historial', 'Vuelve a abrir la app para intentarlo de nuevo.');
    });
    return () => { mounted = false; requests.forEach(controller => controller.abort()); };
  }, [requests]);

  useEffect(() => {
    if (ready) saves.current = saves.current.then(() => writeArchive(archive)).catch(() => {
      Alert.alert('No se pudo guardar el historial', 'Comprueba el espacio disponible en el dispositivo.');
    });
  }, [archive, ready]);

  function startChat(folder?: string) {
    setProject(folder);
    setActive(newId());
  }

  function openChat(id: string) {
    setProject(archive.chats.find(c => c.id === id)?.project);
    setActive(id);
  }

  function createProject(name: string) {
    setArchive(prev => prev.projects.includes(name) ? prev : { ...prev, projects: [...prev.projects, name] });
  }

  function selectModel(next: ChatModel) {
    setArchive(prev => ({
      ...prev, preferredModel: next,
      chats: prev.chats.map(item => item.id === active ? { ...item, model: next } : item),
    }));
  }

  async function send(content?: string, createImage = false): Promise<string | undefined> {
    if (!ready || requests.has(active)) return;
    const text = content?.trim();
    if (!text && messages.at(-1)?.role !== 'user') return;
    const history: Message[] = text ? [...messages, { role: 'user', content: text, createImage }] : messages;
    let generating = !!history.at(-1)?.createImage;
    const controller = new AbortController();
    requests.set(active, controller);
    setPending(prev => ({ ...prev, [active]: generating ? 'image' : 'text' }));
    setErrors(prev => ({ ...prev, [active]: '' }));
    if (text) {
      setArchive(prev => ({
        ...prev, chats: [{ id: active, project, model, messages: history }, ...prev.chats.filter(c => c.id !== active)],
      }));
    }

    let timeout = setTimeout(() => controller.abort(), generating ? 200000 : 60000);
    try {
      const reply = await requestReply(history, model, controller.signal, text => {
        clearTimeout(timeout);
        timeout = setTimeout(() => controller.abort(), 60000);
        setPartials(prev => ({ ...prev, [active]: text }));
      }, () => {
        generating = true;
        clearTimeout(timeout);
        timeout = setTimeout(() => controller.abort(), 200000);
        setPending(prev => ({ ...prev, [active]: 'image' }));
      });
      setArchive(prev => ({ ...prev, chats: prev.chats.map(c =>
        c.id === active ? { ...c, messages: [...c.messages, reply] } : c) }));
      return reply.imageFile ? 'Imagen creada.' : reply.content;
    } catch (error) {
      const fallback = generating ? 'No se pudo crear la imagen.' : 'No se pudo obtener una respuesta.';
      const description = error instanceof ChatServiceError ? error.message : fallback;
      setErrors(prev => ({ ...prev, [active]: description }));
    } finally {
      clearTimeout(timeout);
      controller.abort();
      requests.delete(active);
      setPartials(prev => ({ ...prev, [active]: '' }));
      setPending(prev => ({ ...prev, [active]: undefined }));
    }
  }

  return { ...archive, ready, active, project, model, selectModel, messages, partial: partials[active], isLoading: !!pending[active],
    generatingImage: pending[active] === 'image',
    error: errors[active] || (!pending[active] && messages.at(-1)?.role === 'user' ? 'La respuesta se interrumpió.' : ''),
    send, startChat, openChat, createProject };
}

const DataContext = createContext<ReturnType<typeof useChatState> | null>(null);
export const useChat = () => useContext(DataContext)!;
export const DataProvider = ({ children }: { children: ReactNode }) =>
  <DataContext.Provider value={useChatState()}>{children}</DataContext.Provider>;
