import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { endpoints } from '../api/endpoints';
import { errorText } from '../api/errorText';
import { queryKeys, useVehicleMutation } from '../api/hooks';
import type { LegalDeadline, Vehicle, VehicleStatus } from '../api/types';
import {
  Button,
  ConfirmAction,
  Fact,
  Input,
  Notice,
  Screen,
  ScreenHeader,
  Section,
  StatusPill,
} from '../components';
import { AttachmentPicker } from '../features/records/AttachmentPicker';
import { useReleaseAttachment } from '../features/records/useReleaseAttachment';
import { goBack, goHome } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { es } from '../i18n/es';
import { deadlineText } from '../i18n/health';
import { openAttachment, useAttachments } from '../store/attachments';
import { forgetVehicle } from '../store/localData';
import {
  privateVehicleKey,
  privateVehicles,
  usePrivateVehicle,
} from '../store/privateVehicle';
import { formatDate, inputToIso, isoToInput, maskDate } from '../utils/date';
import { formatKm } from '../utils/format';

const t = es.docs;
const TONE = {
  PENDING: 'neutral',
  OK: 'success',
  WARNING: 'warning',
  CRITICAL: 'danger',
} as const;
type DeadlineType = LegalDeadline['type'];
const TYPES: DeadlineType[] = ['ITV', 'INSURANCE'];

function DocumentFile({
  vehicleId,
  type,
}: {
  vehicleId: string;
  type: DeadlineType;
}) {
  const client = useQueryClient();
  const data = usePrivateVehicle(vehicleId);
  const field = type === 'ITV' ? 'itvFile' : 'insuranceFile';
  const hash = data[field];
  const file = useAttachments((state) =>
    hash ? state.items[hash] : undefined
  );
  const release = useReleaseAttachment(vehicleId);

  const change = async (next: string | null) => {
    await privateVehicles.write(vehicleId, { ...data, [field]: next });
    if (hash && hash !== next) await release(hash, field);
    await client.invalidateQueries({ queryKey: privateVehicleKey(vehicleId) });
  };
  return (
    <>
      <AttachmentPicker
        vehicleId={vehicleId}
        hash={hash}
        title={t.file[type]}
        tip={null}
        onChange={(item) => void change(item?.hash ?? null)}
      />
      {file && (
        <Button
          title={`${t.open}: ${t.file[type]}`}
          variant="outline"
          onPress={() => void openAttachment(file)}
        />
      )}
    </>
  );
}

function VehicleDocs({
  vehicle,
  status,
}: {
  vehicle: Vehicle;
  status: VehicleStatus;
}) {
  const client = useQueryClient();
  const { vin, ownerName } = usePrivateVehicle(vehicle.id);
  const [dates, setDates] = useState<Record<DeadlineType, string>>(() => {
    const dateOf = (type: DeadlineType) => {
      const found = status.deadlines.find((deadline) => deadline.type === type);
      return found ? isoToInput(found.dueDate) : '';
    };
    return { ITV: dateOf('ITV'), INSURANCE: dateOf('INSURANCE') };
  });
  const [errors, setErrors] = useState<Partial<Record<DeadlineType, string>>>(
    {}
  );
  const [message, setMessage] = useState<{
    tone: 'success' | 'danger';
    text: string;
  } | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const save = useVehicleMutation(
    vehicle.id,
    (body: Pick<LegalDeadline, 'type' | 'dueDate'>[]) =>
      endpoints.vehicles.setDeadlines(vehicle.id, body)
  );

  const submit = async () => {
    const wrong = TYPES.filter(
      (type) => dates[type] && !inputToIso(dates[type])
    );
    setErrors(Object.fromEntries(wrong.map((type) => [type, t.date])));
    setMessage(null);
    if (wrong.length > 0) return;
    try {
      await save.mutateAsync(
        TYPES.flatMap((type) => {
          const dueDate = inputToIso(dates[type]);
          return dueDate ? [{ type, dueDate }] : [];
        })
      );
      setMessage({ tone: 'success', text: t.saved });
    } catch (error) {
      setMessage({ tone: 'danger', text: errorText(error) });
    }
  };

  const remove = async () => {
    setIsRemoving(true);
    try {
      await endpoints.vehicles.remove(vehicle.id);
      await forgetVehicle(vehicle.id); // Primero el servidor: si falla, no se pierde nada
      goHome();
      client.removeQueries({ queryKey: privateVehicleKey(vehicle.id) });
      await client.invalidateQueries({ queryKey: queryKeys.vehicles });
      client.removeQueries({ queryKey: queryKeys.vehicle(vehicle.id) });
    } catch (error) {
      setMessage({ tone: 'danger', text: errorText(error) });
      setIsRemoving(false);
    }
  };

  return (
    <>
      <Section title={t.technical}>
        <Fact
          label={es.vehicle.model}
          value={`${vehicle.brand} ${vehicle.model} (${vehicle.year})`}
        />
        <Fact label={es.plate.label} value={vehicle.plate} />
        <Fact label={t.vin} value={vin ?? t.vinMissing} />
        <Fact
          label={t.engine}
          value={es.vehicle.powertrainName[vehicle.powertrain]}
        />
        {status.odometer && (
          <Fact label={es.records.km} value={formatKm(status.odometer.km)} />
        )}
        <Fact
          label={es.vehicle.ownership}
          value={vehicle.ownership === 'OWN' ? es.home.own : es.home.thirdParty}
        />
        {ownerName && <Fact label={t.owner} value={ownerName} />}
      </Section>
      {TYPES.map((type) => {
        const deadline = status.deadlines.find((item) => item.type === type);
        return (
          <Section
            key={type}
            title={t.deadlines[type]}
            description={deadline ? formatDate(deadline.dueDate) : t.noDate}
            right={
              deadline && (
                <StatusPill
                  label={deadlineText(deadline)}
                  tone={TONE[deadline.status]}
                />
              )
            }
          >
            <Input
              label={t.dates[type]}
              value={dates[type]}
              onChangeText={(text) =>
                setDates((all) => ({ ...all, [type]: maskDate(text) }))
              }
              keyboardType="number-pad"
              error={errors[type]}
              helperText={t.advance[type]}
            />
            <DocumentFile vehicleId={vehicle.id} type={type} />
          </Section>
        );
      })}
      {message && <Notice tone={message.tone} text={message.text} />}
      <Button
        title={t.save}
        isLoading={save.isPending}
        onPress={() => void submit()}
      />
      <ConfirmAction
        title={t.remove}
        text={t.removeText}
        confirmTitle={t.removeConfirm}
        isLoading={isRemoving}
        onConfirm={() => void remove()}
      />
    </>
  );
}

export default function VehicleDocsRoute() {
  return (
    <Screen>
      <ScreenHeader title={t.title} onBack={goBack} />
      <VehicleGate>
        {(vehicle, status) => (
          <VehicleDocs key={vehicle.id} vehicle={vehicle} status={status} />
        )}
      </VehicleGate>
    </Screen>
  );
}
