import React, { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { usePassport } from '../../api/hooks';
import { newIdempotencyKey } from '../../api/idempotency';
import { Button, ConfirmAction, Input } from '../../components';
import { es } from '../../i18n/es';
import { useOutbox, type OutboxItem } from '../../store/outbox';
import { inputToIso, isoToInput, maskDate, todayIso } from '../../utils/date';
import { findKmConflict } from '../records/kmOrder';
import { kmValue, maskKm } from '../vehicle/schemas';
import { sendPending } from './useSync';

const t = es.outbox;

/** Corrige los km y la fecha de algo rechazado y lo reenvia. Descartar pide confirmacion. */
export function PendingFix({ item }: { item: OutboxItem }) {
  const { add, remove } = useOutbox();
  const client = useQueryClient();
  const [km, setKm] = useState(maskKm(String(item.body.km)));
  const [date, setDate] = useState(
    item.kind === 'RECORD' ? isoToInput(item.body.date) : ''
  );
  const [errors, setErrors] = useState<{ km?: string; date?: string }>({});
  const { data: records = [] } = usePassport(item.vehicleId);

  const resend = async () => {
    const iso = inputToIso(date);
    if (item.kind === 'RECORD') {
      const { errors: texts } = es.records;
      if (!iso) return setErrors({ date: texts.date });
      if (iso > todayIso()) return setErrors({ date: texts.dateFuture });
      const { voidedRecordId } = item.body;
      const conflict = findKmConflict(
        { date: iso, km: kmValue(km), voidedRecordId },
        records
      );
      if (conflict) return setErrors({ km: texts.kmOrder(conflict) });
    }
    // Clave nueva: el contenido ha cambiado y el servidor no acepta la de antes
    const base = { ...item, key: newIdempotencyKey(), errorCode: null };
    await add(
      base.kind === 'RECORD'
        ? {
            ...base,
            body: {
              ...base.body,
              km: kmValue(km),
              date: iso ?? base.body.date,
            },
          }
        : { ...base, body: { ...base.body, km: kmValue(km) } }
    );
    await remove(item.key);
    await sendPending(client);
  };

  return (
    <>
      <View>
        <Input
          label={es.records.km}
          value={km}
          onChangeText={(text) => {
            setKm(maskKm(text));
            setErrors({});
          }}
          keyboardType="number-pad"
          suffix="km"
          error={errors.km}
        />
        {item.kind === 'RECORD' && (
          <Input
            label={es.records.date}
            value={date}
            onChangeText={(text) => {
              setDate(maskDate(text));
              setErrors({});
            }}
            keyboardType="number-pad"
            error={errors.date}
          />
        )}
      </View>
      <Button title={t.resend} disabled={!km} onPress={() => void resend()} />
      <ConfirmAction
        title={t.discard}
        text={t.discardText}
        confirmTitle={t.discardConfirm}
        onConfirm={() => void remove(item.key)}
      />
    </>
  );
}
