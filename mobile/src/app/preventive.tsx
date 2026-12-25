import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { useEnginePhoto } from '../features/preventive/useEnginePhoto';
import { endpoints } from '../api/endpoints';
import { errorText } from '../api/errorText';
import { useVehicleMutation } from '../api/hooks';
import { newIdempotencyKey } from '../api/idempotency';
import type { ServiceOrigin, Status, StepResult, Vehicle } from '../api/types';
import {
  Button,
  Notice,
  ProgressBar,
  QueryGate,
  Screen,
  ScreenHeader,
  Text,
} from '../components';
import {
  powertrainConfig,
  type Part,
  type Zone,
} from '../config/powertrainConfig';
import { ChecklistRow } from '../features/preventive/ChecklistRow';
import { ZoneFigure } from '../features/preventive/ZoneFigure';
import { VehicleSummary } from '../features/preventive/VehicleSummary';
import { CoolantSheet } from '../features/preventive/CoolantSheet';
import { RecordForm } from '../features/records/RecordForm';
import { goBack, goHome } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { es } from '../i18n/es';
import { partName } from '../i18n/parts';

const t = es.checklist;
const ZONES: Zone[] = ['HOOD', 'WHEELS', 'CABIN'];
type Message = { tone: 'success' | 'warning' | 'danger'; text: string };

function Inspection({
  vehicle,
  km,
  checklistId,
}: {
  vehicle: Vehicle;
  km: number;
  checklistId: string;
}) {
  const parts = powertrainConfig[vehicle.powertrain].checklist;
  const photo = useEnginePhoto(vehicle.id);
  const [results, setResults] = useState<Partial<Record<string, StepResult>>>(
    {}
  );
  /** Refrigerantes ya abiertos y quien los ha mirado. */
  const [unlocked, setUnlocked] = useState<
    Partial<Record<string, ServiceOrigin>>
  >({});
  const [asking, setAsking] = useState<{
    part: Part;
    then: 'mark' | 'open';
  } | null>(null);
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  /** Como queda el semaforo al cerrar: una pieza puede verse bien y tocar cambiarla. */
  const [finalStatus, setFinalStatus] = useState<Status | null>(null);
  const complete = useVehicleMutation(vehicle.id, () =>
    endpoints.checklists.complete(checklistId)
  );

  const mark = async (
    code: string,
    result: StepResult,
    origin: ServiceOrigin = 'SELF'
  ) => {
    const previous = results[code];
    setMessage(null);
    setResults((all) => ({ ...all, [code]: result }));
    try {
      await endpoints.checklists.answer(checklistId, code, { result, origin });
    } catch (error) {
      setResults((all) => ({ ...all, [code]: previous })); // No se ha guardado: vuelve a como estaba
      setMessage({ tone: 'danger', text: errorText(error) });
    }
  };
  const toggle = (part: Part) => {
    if (part.coolant && !unlocked[part.code])
      return setAsking({ part, then: 'mark' });
    void mark(
      part.code,
      results[part.code] === 'OK' ? 'LOW' : 'OK',
      unlocked[part.code]
    );
  };
  const open = (part: Part) => {
    if (openCode === part.code) return setOpenCode(null);
    if (part.coolant && !unlocked[part.code])
      return setAsking({ part, then: 'open' });
    setOpenCode(part.code);
  };
  const afterEngine = (origin: ServiceOrigin) => {
    if (!asking) return;
    const { part, then } = asking;
    setUnlocked((all) => ({ ...all, [part.code]: origin }));
    setAsking(null);
    if (then === 'open') setOpenCode(part.code);
    else void mark(part.code, 'OK', origin);
  };

  const pending = parts.filter(({ code }) => !results[code]);
  const lowCount = parts.filter(({ code }) => results[code] === 'LOW').length;
  const finish = async () => {
    if (pending.length > 0)
      return setMessage({ tone: 'warning', text: t.pending(pending.length) });
    try {
      const { status } = await complete.mutateAsync(undefined);
      setFinalStatus(status);
    } catch (error) {
      setMessage({ tone: 'danger', text: errorText(error) });
    }
  };

  if (finalStatus) {
    const isClear = lowCount === 0 && finalStatus === 'OK';
    const text =
      lowCount > 0
        ? t.doneLow(lowCount)
        : isClear
          ? t.doneOk
          : finalStatus === 'PENDING'
            ? t.doneNoData
            : t.doneStillDue;
    return (
      <>
        <Notice
          tone={isClear ? 'success' : 'warning'}
          title={t.doneTitle}
          text={text}
        />
        <Button
          title={t.seePlan}
          onPress={() => router.replace('/health-plan')}
        />
        <Button title={es.common.goHome} variant="outline" onPress={goHome} />
      </>
    );
  }

  const done = parts.length - pending.length;
  return (
    <>
      <VehicleSummary vehicle={vehicle} km={km} />
      <Text variant="label">{t.help}</Text>
      <Text variant="label">{t.progress(done, parts.length)}</Text>
      <ProgressBar
        value={done / parts.length}
        label={t.progress(done, parts.length)}
      />
      {ZONES.map((zone) => (
        <React.Fragment key={zone}>
          <Text variant="label" accessibilityRole="header">
            {zone === 'CABIN' && vehicle.powertrain === 'ELECTRIC'
              ? t.zonesElectric.CABIN
              : t.zones[zone]}
          </Text>
          <ZoneFigure
            zone={zone}
            vehicle={vehicle}
            parts={parts}
            results={results}
          />
          {zone === 'HOOD' && !photo && (
            <Text variant="caption">{t.photo.mismatch}</Text>
          )}
          {zone === 'HOOD' && (
            <Button
              title={photo ? t.photo.edit : t.photo.add}
              Icon={Camera}
              variant="outline"
              onPress={() => router.push('/engine-photo')}
            />
          )}
          {parts
            .filter((part) => part.zone === zone)
            .map((part) => (
              <ChecklistRow
                key={part.code}
                part={part}
                number={parts.indexOf(part) + 1}
                name={partName(part.code, vehicle.powertrain)}
                result={results[part.code]}
                isOpen={openCode === part.code}
                onToggleResult={() => toggle(part)}
                onToggleOpen={() => open(part)}
              >
                <RecordForm
                  vehicle={vehicle}
                  km={km}
                  part={part.code}
                  fixedOrigin={
                    unlocked[part.code] === 'WORKSHOP' ? 'WORKSHOP' : undefined
                  }
                  onSaved={({ record, origin }) => {
                    setOpenCode(null);
                    void mark(part.code, 'OK', origin).then(() =>
                      setMessage(
                        record
                          ? { tone: 'success', text: t.pieceSaved }
                          : { tone: 'warning', text: t.pieceQueued }
                      )
                    );
                  }}
                />
              </ChecklistRow>
            ))}
        </React.Fragment>
      ))}
      {message && <Notice tone={message.tone} text={message.text} />}
      <Button
        title={t.finish}
        isLoading={complete.isPending}
        onPress={() => void finish()}
      />
      {asking && (
        <CoolantSheet
          checklistId={checklistId}
          code={asking.part.code}
          onUnlocked={() => afterEngine('SELF')}
          onWorkshop={() => afterEngine('WORKSHOP')}
          onClose={() => setAsking(null)}
        />
      )}
    </>
  );
}

function StartInspection({ vehicle, km }: { vehicle: Vehicle; km: number }) {
  const [key] = useState(newIdempotencyKey);
  const checklist = useQuery({
    queryKey: ['checklist', key],
    queryFn: () =>
      endpoints.checklists.start(vehicle.id, { type: 'PREVENTIVE' }, key),
    staleTime: Infinity,
    gcTime: 0,
  });
  return (
    <QueryGate queries={[checklist]}>
      {() =>
        checklist.data && (
          <Inspection
            vehicle={vehicle}
            km={km}
            checklistId={checklist.data.id}
          />
        )
      }
    </QueryGate>
  );
}

export default function PreventiveRoute() {
  return (
    <Screen>
      <ScreenHeader title={t.title} onBack={goBack} />
      <VehicleGate>
        {(vehicle, status) =>
          status.odometer ? (
            <StartInspection
              key={vehicle.id}
              vehicle={vehicle}
              km={status.odometer.km}
            />
          ) : (
            <>
              <Notice tone="warning" text={es.home.needsKm} />
              <Button
                title={es.home.kmTile}
                onPress={() => router.replace('/calibrate-km')}
              />
            </>
          )
        }
      </VehicleGate>
    </Screen>
  );
}
