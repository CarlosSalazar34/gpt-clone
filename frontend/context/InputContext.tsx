import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useEffect, useRef, useState, type ReactNode, type SetStateAction } from 'react';
import { useChat } from './DataContext';

interface Draft { text: string; imageMode: boolean }
interface Drafts { [id: string]: Draft | string }
interface InputState {
  message: string; setMessage: (text: SetStateAction<string>) => void;
  imageMode: boolean; setImageMode: (enabled: boolean) => void; clearDraft: () => void;
}

function readDraft(value?: Draft | string): Draft {
  if (value && typeof value !== 'string') return value;
  return { text: value ?? '', imageMode: false };
}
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

  function updateDraft(update: (draft: Draft) => Draft) {
    setDrafts(current => {
      const next = { ...current };
      const draft = update(readDraft(current[key]));
      if (draft.text || draft.imageMode) next[key] = draft; else delete next[key];
      return next;
    });
  }
  const { text, imageMode } = readDraft(drafts[key]);
  return <InputContext.Provider value={{
    message: text, imageMode,
    setMessage: update => updateDraft(draft => ({
      ...draft, text: typeof update === 'function' ? update(draft.text) : update,
    })),
    setImageMode: enabled => updateDraft(draft => ({ ...draft, imageMode: enabled })),
    clearDraft: () => updateDraft(() => ({ text: '', imageMode: false })),
  }}>{children}</InputContext.Provider>;
}
