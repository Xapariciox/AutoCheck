import { decisions } from '../../config/assumptions';
import type { NewServiceRecord, ServiceRecord } from '../../api/types';

type Entry = Pick<NewServiceRecord, 'date' | 'km' | 'voidedRecordId'>;

/**
 * Los km solo pueden subir con el tiempo. Devuelve el registro con el que no encajan: uno
 * anterior con mas km o uno posterior con menos. No cuentan los anulados ni el que se esta
 * corrigiendo. Tampoco la Revision de Salida: sus km son estimados. Del mismo dia no se sabe cual fue antes, asi que no se comparan.
 */
export function findKmConflict(
  { date, km, voidedRecordId }: Entry,
  records: ServiceRecord[]
): ServiceRecord | null {
  const valid = records.filter(
    (record) =>
      !record.voidedByRecordId &&
      record.id !== voidedRecordId &&
      (decisions.tripKmCountForOrder || record.kind !== 'TRIP_CERTIFICATE')
  );
  const earlier = valid
    .filter((record) => record.date < date && record.km > km)
    .sort((a, b) => b.km - a.km)[0];
  const later = valid
    .filter((record) => record.date > date && record.km < km)
    .sort((a, b) => a.km - b.km)[0];
  return earlier ?? later ?? null;
}
