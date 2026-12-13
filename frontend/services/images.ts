import { Directory, File, Paths } from 'expo-file-system';

const directory = new Directory(Paths.document, 'chat-images');

// iOS can move the app container during an update. Only the filename belongs in the archive.
export function imageUri(filename: string) {
  return new File(directory, filename).uri;
}

export function saveImage(base64: string): string {
  directory.create({ idempotent: true });
  const name = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '.jpg';
  const file = new File(directory, name);
  try {
    file.write(base64, { encoding: 'base64' });
    if (!file.size) throw new Error('Imagen vacía');
    return name;
  } catch (error) {
    if (file.exists) file.delete();
    throw error;
  }
}
