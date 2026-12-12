import { Alert } from 'react-native';
import { emptyArchive, readArchive, writeArchive } from '../services/localArchive';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChatServiceError, requestReply, type Message } from '../services/chat';
export type { Message } from '../services/chat';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

function useChatState() {
  const [archive, setArchive] = useState(emptyArchive);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(newId);
  const [project, setProject] = useState<string>();
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [partials, setPartials] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const requests = useRef(new Map<string, AbortController>()).current;
  const saves = useRef(Promise.resolve());
  const chat = archive.chats.find(c => c.id === active);
  const messages = chat?.messages ?? [];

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

  async function send(content?: string): Promise<string | undefined> {
    if (!ready || requests.has(active)) return;
    const text = content?.trim();
    if (!text && messages.at(-1)?.role !== 'user') return;
    const history: Message[] = text ? [...messages, { role: 'user', content: text }] : messages;
    const controller = new AbortController();
    requests.set(active, controller);
    setPending(prev => ({ ...prev, [active]: true }));
    setErrors(prev => ({ ...prev, [active]: '' }));
    if (text) {
      setArchive(prev => ({
        ...prev, chats: [{ id: active, project, messages: history }, ...prev.chats.filter(c => c.id !== active)],
      }));
    }

    let timeout = setTimeout(() => controller.abort(), 60000);
    try {
      const reply: Message = { role: 'assistant', content: await requestReply(history, controller.signal, text => {
        clearTimeout(timeout);
        timeout = setTimeout(() => controller.abort(), 60000);
        setPartials(prev => ({ ...prev, [active]: text }));
      }) };
      setArchive(prev => ({ ...prev, chats: prev.chats.map(c =>
        c.id === active ? { ...c, messages: [...c.messages, reply] } : c) }));
      return reply.content;
    } catch (error) {
      const description = error instanceof ChatServiceError ? error.message : 'No se pudo obtener una respuesta.';
      setErrors(prev => ({ ...prev, [active]: description }));
    } finally {
      clearTimeout(timeout);
      controller.abort();
      requests.delete(active);
      setPartials(prev => ({ ...prev, [active]: '' }));
      setPending(prev => ({ ...prev, [active]: false }));
    }
  }

  return { ...archive, ready, active, project, messages, partial: partials[active], isLoading: !!pending[active],
    error: errors[active] || (!pending[active] && messages.at(-1)?.role === 'user' ? 'La respuesta se interrumpió.' : ''),
    send, startChat, openChat, createProject };
}

const DataContext = createContext<ReturnType<typeof useChatState> | null>(null);
export const useChat = () => useContext(DataContext)!;
export const DataProvider = ({ children }: { children: ReactNode }) =>
  <DataContext.Provider value={useChatState()}>{children}</DataContext.Provider>;
