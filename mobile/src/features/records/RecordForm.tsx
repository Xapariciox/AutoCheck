import React, { useState } from 'react';
import { View } from 'react-native';
import { errorText, fieldText } from '../../api/errorText';
import { usePassport } from '../../api/hooks';
import type { ServiceOrigin, ServiceRecord, Vehicle } from '../../api/types';
import { useSubmitKey } from '../../api/useSubmitKey';
import {
  Button,
  ChipGroup,
  Input,
  Notice,
  SegmentedToggle,
} from '../../components';
import { planCodes, powertrainConfig } from '../../config/powertrainConfig';
import { es } from '../../i18n/es';
import { partName } from '../../i18n/parts';
import type { Attachment } from '../../store/attachments';
import { useSaveOrQueue } from '../../store/useSaveOrQueue';
import { maskDate } from '../../utils/date';
import { maskKm } from '../vehicle/schemas';
import { useReleaseAttachment } from './useReleaseAttachment';
import { AttachmentPicker } from './AttachmentPicker';
import {
  initialValues,
  toRecord,
  typeOptionsFor,
  validateRecord,
  type RecordErrors,
  type RecordFormValues,
} from './formValues';

const t = es.records;

interface RecordFormProps {
  vehicle: Vehicle;
  km: number;
  /** Pieza fija: se abre desde su fila de la inspeccion o desde el Plan de Salud. */
  part?: string;
  /** Registro que se corrige: el formulario sale relleno con sus datos. */
  corrected?: ServiceRecord;
  /** Con el motor caliente, un refrigerante solo puede apuntarse si lo ha hecho el taller. */
  fixedOrigin?: ServiceOrigin;
  onSaved: (result: {
    record: ServiceRecord | null;
    origin: ServiceOrigin;
  }) => void;
}

/** El mismo formulario para el historial, una pieza de la inspeccion y las correcciones. */
export function RecordForm({
  vehicle,
  km,
  part,
  corrected,
  fixedOrigin,
  onSaved,
}: RecordFormProps) {
  const [values, setValues] = useState<RecordFormValues>(() => ({
    ...initialValues(km, part ?? null, corrected),
    ...(fixedOrigin && { origin: fixedOrigin }),
  }));
  const [errors, setErrors] = useState<RecordErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  // Sin conexion salen los ultimos vistos; si no hay, los compara el servidor
  const { data: records = [] } = usePassport(vehicle.id);
  const keyFor = useSubmitKey();
  const release = useReleaseAttachment(vehicle.id);
  const save = useSaveOrQueue<ServiceRecord>(vehicle.id);

  const change = (update: Partial<RecordFormValues>) => {
    setValues((current) => ({ ...current, ...update }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(update).forEach(
        (key) => delete next[key as keyof RecordErrors]
      );
      if ('date' in update) delete next.km; // Los km se comparan segun la fecha
      return next;
    });
  };

  const changeInvoice = (item: Attachment | null) => {
    const removed = values.invoiceHash;
    change({ invoiceHash: item?.hash ?? null });
    if (removed && removed !== item?.hash) void release(removed);
  };

  const submit = async () => {
    setFailure(null);
    const found = validateRecord(values, records, corrected?.id ?? null);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const body = toRecord(values, vehicle.powertrain, corrected?.id ?? null);
    try {
      const record = await save.mutateAsync({
        kind: 'RECORD',
        body,
        key: keyFor(body),
      });
      onSaved({ record, origin: values.origin });
    } catch (error) {
      const fromServer = {
        km: fieldText(error, 'km'),
        date: fieldText(error, 'date'),
      };
      setErrors(fromServer);
      if (!fromServer.km && !fromServer.date) setFailure(errorText(error));
    }
  };

  const refillable = powertrainConfig[vehicle.powertrain].checklist.some(
    (item) => item.code === values.part && item.refillable
  );

  return (
    <>
      {!fixedOrigin && (
        <SegmentedToggle
          label={t.origin}
          options={t.originOptions}
          value={values.origin}
          onChange={(origin) => change({ origin })}
        />
      )}
      {!part && (
        <ChipGroup
          label={t.type}
          options={typeOptionsFor(vehicle.powertrain)}
          value={values.type}
          onChange={(type) => change({ type })}
          error={errors.type}
        />
      )}
      {!part && values.type === 'OTHER' && (
        <ChipGroup
          label={t.part}
          options={planCodes(vehicle.powertrain).map((code) => ({
            value: code,
            label: partName(code, vehicle.powertrain),
          }))}
          value={values.part}
          onChange={(code) => change({ part: code, action: 'REPLACE' })}
          error={errors.part}
        />
      )}
      {values.type === 'OTHER' && refillable && (
        <SegmentedToggle
          label={t.action}
          options={t.actionOptions}
          value={values.action}
          onChange={(action) => change({ action })}
        />
      )}
      <View>
        {values.type === 'OTHER' && values.action === 'REFILL' && (
          <Input
            label={t.quantity}
            value={values.quantity}
            onChangeText={(quantity) => change({ quantity })}
            keyboardType="decimal-pad"
            suffix="L"
          />
        )}
        <Input
          label={t.date}
          value={values.date}
          onChangeText={(text) => change({ date: maskDate(text) })}
          keyboardType="number-pad"
          error={errors.date}
        />
        <Input
          label={t.km}
          value={values.km}
          onChangeText={(text) => change({ km: maskKm(text) })}
          keyboardType="number-pad"
          suffix="km"
          error={errors.km}
        />
        {values.type === 'ITV' && (
          <Input
            label={t.nextItv}
            value={values.nextItv}
            onChangeText={(text) => change({ nextItv: maskDate(text) })}
            keyboardType="number-pad"
            error={errors.nextItv}
          />
        )}
        <Input
          label={t.cost}
          value={values.cost}
          onChangeText={(cost) => change({ cost })}
          keyboardType="decimal-pad"
          suffix="€"
          error={errors.cost}
        />
        {values.origin === 'WORKSHOP' && (
          <Input
            label={t.workshop}
            value={values.workshop}
            onChangeText={(workshop) => change({ workshop })}
            maxLength={80}
          />
        )}
        <Input
          label={t.notes}
          value={values.notes}
          onChangeText={(notes) => change({ notes })}
          maxLength={200}
        />
      </View>
      <AttachmentPicker
        vehicleId={vehicle.id}
        hash={values.invoiceHash}
        onChange={changeInvoice}
      />
      {failure && <Notice tone="danger" text={failure} />}
      {Object.values(errors).some(Boolean) && (
        <Notice tone="danger" text={es.common.checkFields} />
      )}
      <Button
        title={part ? t.submitPart : t.submit}
        isLoading={save.isPending}
        onPress={() => void submit()}
      />
    </>
  );
}
