import { toApiError } from '../api/errors';
import { useVehicleMutation } from '../api/hooks';
import { sendItem, useOutbox, type OutboxContent } from './outbox';
import { useSession } from './session';

type Sent = Awaited<ReturnType<typeof sendItem>>;

/**
 * Guarda en el servidor y, si no hay conexion, lo deja pendiente. Devuelve null cuando se
 * ha quedado pendiente. Los demas errores (un dato mal, por ejemplo) salen como siempre.
 */
export function useSaveOrQueue<Result extends Sent>(vehicleId: string) {
  const add = useOutbox((state) => state.add);
  const userId = useSession((state) => state.user?.id);
  return useVehicleMutation<OutboxContent & { key: string }, Result | null>(
    vehicleId,
    async (input) => {
      try {
        return (await sendItem({ ...input, vehicleId })) as Result;
      } catch (error) {
        if (toApiError(error).code !== 'NETWORK' || !userId) throw error;
        const createdAt = new Date().toISOString();
        await add({ ...input, vehicleId, userId, createdAt, errorCode: null });
        return null;
      }
    }
  );
}
