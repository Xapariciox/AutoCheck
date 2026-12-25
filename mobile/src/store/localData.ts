import { useAttachments } from './attachments';
import { useOutbox } from './outbox';
import { privateVehicles } from './privateVehicle';

/** Borra del movil todo lo de un coche: bastidor, propietario, archivos y lo pendiente. */
export async function forgetVehicle(vehicleId: string) {
  await privateVehicles.remove(vehicleId);
  await useAttachments.getState().removeAll(vehicleId);
  const { items, remove } = useOutbox.getState();
  for (const item of items.filter(
    (pending) => pending.vehicleId === vehicleId
  )) {
    await remove(item.key);
  }
}
