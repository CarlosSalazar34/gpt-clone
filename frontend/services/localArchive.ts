import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Message } from './chat';

export interface Conversation { id: string; messages: Message[]; project?: string }
export interface Archive { chats: Conversation[]; projects: string[] }
export const emptyArchive: Archive = { chats: [], projects: [] };
const archiveKey = 'gpt-clone.conversations.v1';

export async function readArchive(): Promise<Archive> {
  const value = await AsyncStorage.getItem(archiveKey);
  if (value === null) return emptyArchive;
  const archive = JSON.parse(value) as Archive;
  if (!Array.isArray(archive?.chats) || !Array.isArray(archive.projects)) throw new Error('Historial ilegible');
  return archive;
}

export function writeArchive(archive: Archive) {
  return AsyncStorage.setItem(archiveKey, JSON.stringify(archive));
}
