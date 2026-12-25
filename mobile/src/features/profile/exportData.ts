import * as Sharing from 'expo-sharing';
import { endpoints } from '../../api/endpoints';
import type { Vehicle } from '../../api/types';
import { useAttachments } from '../../store/attachments';
import { exportFile } from '../../store/sharedFiles';
import { privateVehicles } from '../../store/privateVehicle';

/** Junta lo del servidor con lo que solo esta en el movil y lo da en un JSON. */
export async function exportData(vehicles: Vehicle[]) {
  const account = await endpoints.me.exportData();
  const onThisPhone = await Promise.all(
    vehicles.map(async ({ id }) => ({
      vehicleId: id,
      ...(await privateVehicles.read(id)),
    }))
  );
  const files = Object.values(useAttachments.getState().items);
  const file = exportFile();
  file.writeSync(JSON.stringify({ account, onThisPhone, files }, null, 2));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json' });
}
