import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Guarda los tokens en el almacen cifrado del movil. En web no existe ese almacen:
 * se quedan solo en memoria y se pierden al recargar, que es mejor que dejarlos
 * a la vista en localStorage.
 */
const memory = new Map<string, string>();
const isWeb = Platform.OS === 'web';

export const secureStorage = {
  get: async (key: string) =>
    isWeb ? (memory.get(key) ?? null) : SecureStore.getItemAsync(key),
  set: async (key: string, value: string) => {
    if (isWeb) memory.set(key, value);
    else await SecureStore.setItemAsync(key, value);
  },
  remove: async (key: string) => {
    if (isWeb) memory.delete(key);
    else await SecureStore.deleteItemAsync(key);
  },
};
