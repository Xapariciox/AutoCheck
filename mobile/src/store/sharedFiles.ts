import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * COPIAS PARA COMPARTIR. El PDF y la exportacion llevan el bastidor. No se pueden borrar
 * justo al compartir, porque la otra app aun puede estar leyendolos: se borran al volver a abrir.
 */
export const exportFile = () =>
  new File(Paths.cache, 'autocheck-mis-datos.json');

export async function cleanSharedFiles() {
  if (Platform.OS === 'web') return;
  const printed = new Directory(Paths.cache, 'Print'); // Donde expo-print deja los PDF
  for (const item of [exportFile(), printed]) if (item.exists) item.delete();
}
