import type {
  NewServiceRecord,
  Powertrain,
  ServiceAction,
  ServiceOrigin,
  ServiceRecord,
} from '../../api/types';
import { planCodes } from '../../config/powertrainConfig';
import { es } from '../../i18n/es';
import { inputToIso, isoToInput, todayIso } from '../../utils/date';
import { kmValue, maskKm } from '../vehicle/schemas';

import { findKmConflict } from './kmOrder';

const t = es.records.errors;

export type RecordType = 'OIL' | 'BRAKES' | 'TIRES' | 'ITV' | 'OTHER';

export interface RecordFormValues {
  origin: ServiceOrigin;
  type: RecordType | null;
  /** Pieza suelta: la que se abre desde la inspeccion o el plan, o la elegida en "Otra". */
  part: string | null;
  action: ServiceAction;
  quantity: string;
  km: string;
  date: string;
  nextItv: string;
  cost: string;
  workshop: string;
  notes: string;
  invoiceHash: string | null;
}
export type RecordErrors = Partial<
  Record<'type' | 'part' | 'km' | 'date' | 'nextItv' | 'cost', string>
>;

const TYPE_CODES: Record<Exclude<RecordType, 'ITV' | 'OTHER'>, string[]> = {
  OIL: ['ENGINE_OIL', 'AIR_FILTER'],
  BRAKES: ['BRAKE_PADS'],
  TIRES: ['TIRES'],
};

/** Un electrico no lleva aceite: ese tipo no se le ofrece. */
export const typeOptionsFor = (powertrain: Powertrain) =>
  es.records.typeOptions.filter(
    ({ value }) => value !== 'OIL' || powertrain !== 'ELECTRIC'
  );

export function initialValues(
  km: number,
  part: string | null,
  corrected?: ServiceRecord
): RecordFormValues {
  const base: RecordFormValues = {
    origin: 'WORKSHOP',
    type: part ? 'OTHER' : null,
    part,
    action: 'REPLACE',
    quantity: '',
    km: maskKm(String(km)),
    date: isoToInput(todayIso()),
    nextItv: '',
    cost: '',
    workshop: '',
    notes: '',
    invoiceHash: null,
  };
  if (!corrected) return base;
  const codes = corrected.items.map(({ code }) => code).join();
  const known = Object.entries(TYPE_CODES).find(
    ([, list]) => list.join() === codes
  );
  return {
    ...base,
    origin: corrected.origin,
    type:
      corrected.kind === 'ITV'
        ? 'ITV'
        : ((known?.[0] as RecordType | undefined) ?? 'OTHER'),
    part: known ? null : (corrected.items[0]?.code ?? null),
    action: corrected.items[0]?.action ?? 'REPLACE',
    quantity: corrected.items[0]?.quantity?.toString().replace('.', ',') ?? '',
    km: maskKm(String(corrected.km)),
    date: isoToInput(corrected.date),
    cost:
      corrected.costCents === null
        ? ''
        : es.records.euros(corrected.costCents).replace(' €', ''),
    workshop: corrected.workshop ?? '',
    notes: corrected.notes ?? '',
    invoiceHash: corrected.invoiceHash,
  };
}

/** "145,50" -> 14550 centimos. Nulo si no es un importe. */
export function costToCents(text: string) {
  const match = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  return match
    ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
    : null;
}

/** records: los del coche, para comparar km. correctedId: el que se corrige, que no cuenta. */
export function validateRecord(
  values: RecordFormValues,
  records: ServiceRecord[],
  correctedId: string | null
): RecordErrors {
  const errors: RecordErrors = {};
  const date = inputToIso(values.date);
  const nextItv = inputToIso(values.nextItv);
  if (!values.type) errors.type = t.type;
  if (values.type === 'OTHER' && !values.part) errors.part = t.part;
  if (!values.km) errors.km = es.vehicle.errors.km;
  if (!date) errors.date = t.date;
  else if (date > todayIso()) errors.date = t.dateFuture;
  if (values.km && date && !errors.date) {
    const conflict = findKmConflict(
      { date, km: kmValue(values.km), voidedRecordId: correctedId },
      records
    );
    if (conflict) errors.km = t.kmOrder(conflict);
  }
  if (values.type === 'ITV' && (!nextItv || nextItv <= todayIso()))
    errors.nextItv = t.nextItv;
  if (values.cost && costToCents(values.cost) === null) errors.cost = t.cost;
  return errors;
}

/** Solo con datos ya validados. Ninguna foto ni nombre de archivo entra aqui, solo la huella. */
export function toRecord(
  values: RecordFormValues,
  powertrain: Powertrain,
  voidedRecordId: string | null
): NewServiceRecord {
  const { type, part, action } = values;
  const isSingle = type === 'OTHER';
  const codes = isSingle
    ? [part ?? '']
    : type === 'ITV' || !type
      ? []
      : TYPE_CODES[type];
  const quantity = Number(values.quantity.replace(',', '.')) || null;
  return {
    kind: type === 'ITV' ? 'ITV' : 'MAINTENANCE',
    date: inputToIso(values.date) ?? todayIso(),
    km: kmValue(values.km),
    origin: values.origin,
    workshop: (values.origin === 'WORKSHOP' && values.workshop.trim()) || null,
    notes: values.notes.trim() || null,
    costCents: costToCents(values.cost),
    items: codes
      .filter((code) => isSingle || planCodes(powertrain).includes(code))
      .map((code) => ({
        code,
        action: isSingle ? action : 'REPLACE',
        quantity: isSingle && action === 'REFILL' ? quantity : null,
      })),
    invoiceHash: values.invoiceHash,
    voidedRecordId,
    ...(type === 'ITV' && {
      nextDueDate: inputToIso(values.nextItv) ?? undefined,
    }),
  };
}
