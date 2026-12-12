import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useEffect, useRef, useState, type ReactNode, type SetStateAction } from 'react';
import { useChat } from './DataContext';

interface Drafts { [id: string]: string }
interface InputState { message: string; setMessage: (text: SetStateAction<string>) => void }
const storageKey = 'gpt-clone.drafts.v1';
export const InputContext = createContext<InputState | null>(null);

export function InputProvider({ children }: { children: ReactNode }) {
  const { active, chats } = useChat();
  const [drafts, setDrafts] = useState<Drafts>({});
  const [loaded, setLoaded] = useState(false);
  const writes = useRef(Promise.resolve());
  const key = active === 'dot' || chats.some(chat => chat.id === active) ? active : 'new';

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(storageKey).then(raw => {
      if (mounted) {
        const saved: Drafts = raw ? JSON.parse(raw) : {};
        setDrafts(edited => ({ ...saved, ...edited }));
        setLoaded(true);
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (loaded) writes.current = writes.current.then(() => AsyncStorage.setItem(storageKey, JSON.stringify(drafts))).catch(() => {});
  }, [drafts, loaded]);

  function setMessage(update: SetStateAction<string>) {
    setDrafts(current => {
      const next = { ...current };
      const text = typeof update === 'function' ? update(current[key] ?? '') : update;
      if (text) next[key] = text; else delete next[key];
      return next;
    });
  }
  return <InputContext.Provider value={{ message: drafts[key] ?? '', setMessage }}>{children}</InputContext.Provider>;
}
