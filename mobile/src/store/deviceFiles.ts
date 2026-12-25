import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Guarda datos en la carpeta privada de la app. En web (solo para desarrollo) se quedan
 * en memoria. Lo delicado, como el bastidor, no va aqui sino en secureStorage.
 */
const memory = new Map<string, string>();
const isWeb = Platform.OS === 'web';
const fileFor = (name: string) => new File(Paths.document, `${name}.json`);

export const deviceFiles = {
  read: async <T>(name: string, fallback: T): Promise<T> => {
    try {
      if (isWeb) return JSON.parse(memory.get(name) ?? '') as T;
      const file = fileFor(name);
      return file.exists ? (JSON.parse(await file.text()) as T) : fallback;
    } catch {
      return fallback; // Archivo a medias o ilegible: mejor empezar de cero que no abrir
    }
  },
  write: async (name: string, value: unknown) => {
    const text = JSON.stringify(value);
    if (isWeb) memory.set(name, text);
    else fileFor(name).writeSync(text); // De una vez: dos escrituras seguidas no se pisan
  },
  remove: async (name: string) => {
    memory.delete(name);
    if (!isWeb && fileFor(name).exists) fileFor(name).delete();
  },
};
