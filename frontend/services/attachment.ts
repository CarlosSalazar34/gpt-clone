import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

export async function pickTextAttachment(): Promise<string | undefined> {
  try {
    const result = await DocumentPicker.getDocumentAsync({ type: 'text/plain', copyToCacheDirectory: true });
    if (result.canceled) return;
    const asset = result.assets[0];
    const file = new File(asset.uri);
    if ((asset.size ?? file.size) > 100000) {
      Alert.alert('Archivo demasiado grande', 'Elige un archivo de texto de menos de 100 KB.');
      return;
    }
    const contents = await file.text();
    return asset.name + '\n' + contents;
  } catch { Alert.alert('No se pudo abrir el archivo', 'Prueba con otro archivo .txt.'); }
}
