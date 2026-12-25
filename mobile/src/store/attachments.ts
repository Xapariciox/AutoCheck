import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { deviceFiles } from './deviceFiles';

/**
 * FACTURAS Y DOCUMENTOS. Se copian a la carpeta privada de la app y nunca se suben. Al
 * servidor solo va la huella (SHA-256), que ademas sirve para encontrar aqui el archivo.
 */
export interface Attachment {
  hash: string;
  fileName: string;
  name: string;
  mimeType: string;
  size: number;
  vehicleId: string;
  /** Ancho entre alto, solo en fotos. */
  ratio?: number;
}
export type AttachmentSource = 'CAMERA' | 'GALLERY' | 'PDF';

const INDEX = 'adjuntos';
const EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};
const folder = () => new Directory(Paths.document, 'adjuntos');
const toHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

export class CameraDeniedError extends Error {}

async function pick(source: AttachmentSource) {
  if (source === 'PDF') {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
    });
    const asset = result.assets?.[0];
    return (
      asset && {
        uri: asset.uri,
        name: asset.name,
        mimeType: 'application/pdf',
        ratio: undefined,
      }
    );
  }
  if (
    source === 'CAMERA' &&
    !(await ImagePicker.requestCameraPermissionsAsync()).granted
  ) {
    throw new CameraDeniedError();
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.7,
  };
  const result =
    source === 'CAMERA'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.assets?.[0];
  return (
    asset && {
      uri: asset.uri,
      name: asset.fileName ?? 'foto.jpg',
      mimeType: asset.mimeType ?? 'image/jpeg',
      ratio:
        asset.width && asset.height ? asset.width / asset.height : undefined,
    }
  );
}

interface AttachmentsState {
  items: Record<string, Attachment>;
  load: () => Promise<void>;
  /** Nulo si el usuario cancela. */
  attach: (
    vehicleId: string,
    source: AttachmentSource
  ) => Promise<Attachment | null>;
  remove: (hash: string) => Promise<void>;
  removeAll: (vehicleId?: string) => Promise<void>;
}

export const useAttachments = create<AttachmentsState>((set, get) => {
  const store = async (items: Record<string, Attachment>) => {
    set({ items });
    await deviceFiles.write(INDEX, items);
  };
  const deleteFile = (item: Attachment) => {
    const file = fileOf(item);
    if (file.exists) file.delete();
  };
  return {
    items: {},
    load: async () => set({ items: await deviceFiles.read(INDEX, {}) }),

    attach: async (vehicleId, source) => {
      const picked = await pick(source);
      if (!picked) return null;
      const original = new File(picked.uri);
      const hash = toHex(
        await Crypto.digest(
          Crypto.CryptoDigestAlgorithm.SHA256,
          await original.bytes()
        )
      );
      const known = get().items[hash];
      if (known) return known;
      const directory = folder();
      if (!directory.exists) directory.create({ intermediates: true });
      const fileName = `${hash}.${EXTENSIONS[picked.mimeType] ?? 'jpg'}`;
      await original.copy(new File(directory, fileName));
      const item = {
        hash,
        fileName,
        name: picked.name,
        mimeType: picked.mimeType,
        size: original.size,
        vehicleId,
        ratio: picked.ratio,
      };
      await store({ ...get().items, [hash]: item });
      return item;
    },

    remove: async (hash) => {
      const { [hash]: item, ...rest } = get().items;
      if (item) deleteFile(item);
      await store(rest);
    },

    removeAll: async (vehicleId) => {
      const all = Object.values(get().items);
      const gone = all.filter(
        (item) => !vehicleId || item.vehicleId === vehicleId
      );
      gone.forEach(deleteFile);
      const kept = all.filter((item) => !gone.includes(item));
      await store(Object.fromEntries(kept.map((item) => [item.hash, item])));
    },
  };
});

/** La carpeta de la app cambia de sitio al actualizarla: se guarda el nombre, no la ruta. */
export const fileOf = (item: Attachment) => new File(folder(), item.fileName);

/** Abre el archivo con el visor del movil. */
export async function openAttachment(item: Attachment) {
  if (Platform.OS === 'web') return;
  await Sharing.shareAsync(fileOf(item).uri, { mimeType: item.mimeType });
}
