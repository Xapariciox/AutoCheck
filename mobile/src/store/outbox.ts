import { create } from 'zustand';
import { endpoints } from '../api/endpoints';
import { toApiError } from '../api/errors';
import type { NewServiceRecord, OdometerReading } from '../api/types';
import { deviceFiles } from './deviceFiles';
import { useSession } from './session';

/**
 * PENDIENTE DE ENVIAR. Lo que se guarda sin conexion se queda aqui y se manda al volver.
 * Cada cosa lleva su clave: aunque se reenvie, el servidor la guarda una sola vez.
 */
export type OutboxContent =
  | { kind: 'ODOMETER'; body: OdometerReading }
  | { kind: 'RECORD'; body: NewServiceRecord };

export type OutboxItem = OutboxContent & {
  key: string;
  userId: string;
  vehicleId: string;
  createdAt: string;
  /** El servidor lo ha rechazado: hay que corregirlo. No se borra solo. */
  errorCode: string | null;
};

const FILE = 'pendiente';

interface OutboxState {
  items: OutboxItem[];
  isSending: boolean;
  load: () => Promise<void>;
  add: (item: OutboxItem) => Promise<void>;
  remove: (key: string) => Promise<void>;
  /** Envia lo del usuario actual, en orden. Devuelve los coches que han cambiado. */
  flush: () => Promise<string[]>;
}

export const sendItem = (
  item: Pick<OutboxItem, 'vehicleId' | 'key'> & OutboxContent
) =>
  item.kind === 'ODOMETER'
    ? endpoints.vehicles.addReading(item.vehicleId, item.body, item.key)
    : endpoints.passport.add(item.vehicleId, item.body, item.key);

export const useOutbox = create<OutboxState>((set, get) => {
  const store = async (items: OutboxItem[]) => {
    set({ items });
    await deviceFiles.write(FILE, items);
  };
  return {
    items: [],
    isSending: false,
    load: async () =>
      set({ items: await deviceFiles.read<OutboxItem[]>(FILE, []) }),
    add: (item) =>
      store([...get().items.filter(({ key }) => key !== item.key), item]),
    remove: (key) => store(get().items.filter((item) => item.key !== key)),

    flush: async () => {
      const userId = useSession.getState().user?.id;
      if (get().isSending || !userId) return [];
      set({ isSending: true });
      const changed = new Set<string>();
      try {
        const waiting = get().items.filter(
          (item) => item.userId === userId && !item.errorCode
        );
        for (const item of waiting) {
          try {
            await sendItem(item);
            await get().remove(item.key);
            changed.add(item.vehicleId);
          } catch (error) {
            const { status, code } = toApiError(error);
            const isRejected = [400, 404, 409, 422].includes(status);
            if (!isRejected) break; // Sin red o el servidor caido: se prueba mas tarde
            await store(
              get().items.map((other) =>
                other.key === item.key ? { ...other, errorCode: code } : other
              )
            );
          }
        }
      } finally {
        set({ isSending: false });
      }
      return [...changed];
    },
  };
});

export function useMyOutbox() {
  const userId = useSession((state) => state.user?.id);
  const items = useOutbox((state) => state.items);
  return items.filter((item) => item.userId === userId);
}
