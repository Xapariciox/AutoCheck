import { usePassport } from '../../api/hooks';
import { useAttachments } from '../../store/attachments';
import { useOutbox } from '../../store/outbox';
import { usePrivateVehicle } from '../../store/privateVehicle';

/**
 * Borra del movil un archivo que se ha quitado, salvo que lo use otra cosa: un registro, algo
 * pendiente de enviar o la ficha del coche. Sin saber que registros hay, no se borra nada.
 */
export function useReleaseAttachment(vehicleId: string) {
  const records = usePassport(vehicleId).data;
  const { itvFile, insuranceFile, engineFile } = usePrivateVehicle(vehicleId);
  const remove = useAttachments((state) => state.remove);

  /** field: el hueco de la ficha del que se acaba de quitar, si es de la ficha. */
  return async (
    hash: string,
    field?: 'itvFile' | 'insuranceFile' | 'engineFile'
  ) => {
    if (!records) return;
    const inUse = [
      ...records.map(({ invoiceHash }) => invoiceHash),
      ...useOutbox
        .getState()
        .items.map((item) =>
          item.kind === 'RECORD' ? item.body.invoiceHash : null
        ),
      field === 'itvFile' ? null : itvFile,
      field === 'insuranceFile' ? null : insuranceFile,
      field === 'engineFile' ? null : engineFile,
    ];
    if (!inUse.includes(hash)) await remove(hash);
  };
}
