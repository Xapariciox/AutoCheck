import { fileOf, useAttachments } from '../../store/attachments';
import { usePrivateVehicle } from '../../store/privateVehicle';

/** La foto del motor de este coche, si la tiene y el archivo sigue en el movil. */
export function useEnginePhoto(vehicleId: string) {
  const { engineFile, enginePoints } = usePrivateVehicle(vehicleId);
  const item = useAttachments((state) =>
    engineFile ? state.items[engineFile] : undefined
  );
  if (!item) return null;
  const file = fileOf(item);
  return file.exists
    ? { uri: file.uri, ratio: item.ratio ?? 4 / 3, points: enginePoints }
    : null;
}
