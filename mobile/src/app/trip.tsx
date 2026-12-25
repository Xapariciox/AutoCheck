import React, { useState } from 'react';
import { router } from 'expo-router';
import { endpoints } from '../api/endpoints';
import { errorText } from '../api/errorText';
import { useHealthPlan } from '../api/hooks';
import { useSubmitKey } from '../api/useSubmitKey';
import type {
  Checklist,
  EngineCheck,
  Trip,
  Vehicle,
  VehicleStatus,
} from '../api/types';
import {
  Button,
  Fact,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  Section,
  Text,
} from '../components';
import { powertrainConfig } from '../config/powertrainConfig';
import { EngineQuestion } from '../features/engine/EngineQuestion';
import { useEngineCheck } from '../features/engine/useEngineCheck';
import { openWorkshops } from '../features/home/openWorkshops';
import { goBack, goHome } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { TripPoints } from '../features/trip/TripPoints';
import { TripSetup } from '../features/trip/TripSetup';
import { es } from '../i18n/es';
import { formatDateTime } from '../utils/date';
import { formatKm } from '../utils/format';

const t = es.trip;

function Summary({
  vehicle,
  km,
  trip,
  recordId,
}: {
  vehicle: Vehicle;
  km: number;
  trip: Trip;
  recordId: string | null;
}) {
  const [finishedAt] = useState(() => new Date().toISOString());
  return (
    <>
      <Notice tone="success" title={t.doneTitle} text={t.doneText} />
      <Section title={t.summary}>
        <Fact label={es.plate.label} value={vehicle.plate} />
        <Fact label={t.summaryKm} value={formatKm(km)} />
        <Fact label={t.load} value={t.loads[trip.load].title} />
        <Fact label={t.summaryTime} value={formatDateTime(finishedAt)} />
      </Section>
      <Text>{t.goodTrip}</Text>
      <Button title={es.common.goHome} onPress={goHome} />
      {recordId && (
        <Button
          title={t.see}
          variant="outline"
          onPress={() =>
            router.replace({
              pathname: '/maintenance/[id]',
              params: { id: recordId },
            })
          }
        />
      )}
    </>
  );
}

function TripMode({
  vehicle,
  status,
}: {
  vehicle: Vehicle;
  status: VehicleStatus;
}) {
  const plan = useHealthPlan(vehicle.id);
  const [trip, setTrip] = useState<Trip>({
    distance: 'SHORT',
    load: 'LIGHT',
    nightOrRain: false,
  });
  const [isAskingEngine, setIsAskingEngine] = useState(false);
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [result, setResult] = useState<{ recordId: string | null } | null>(
    null
  );
  const [isStarting, setIsStarting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const keyFor = useSubmitKey();
  const start = async (engineCheck?: EngineCheck) => {
    const body = { type: 'TRIP' as const, trip, engineCheck };
    setChecklist(
      await endpoints.checklists.start(vehicle.id, body, keyFor(body))
    );
  };
  const engine = useEngineCheck(start);

  const next = async () => {
    if (powertrainConfig[vehicle.powertrain].asksEngine)
      return setIsAskingEngine(true);
    setIsStarting(true);
    setFailure(null);
    try {
      await start();
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setIsStarting(false);
    }
  };

  if (result) {
    return (
      <Summary
        vehicle={vehicle}
        km={status.odometer?.km ?? 0}
        trip={trip}
        recordId={result.recordId}
      />
    );
  }
  if (status.needsOdometer || status.needsInitialReview) {
    return (
      <>
        <Notice
          tone="warning"
          text={status.needsOdometer ? es.home.needsKm : es.home.reviewText}
        />
        <Button
          title={status.needsOdometer ? es.home.kmTile : es.plan.startReview}
          onPress={() =>
            router.replace(
              status.needsOdometer ? '/calibrate-km' : '/initial-review'
            )
          }
        />
      </>
    );
  }
  if (!status.tripModeAllowed) {
    return (
      <>
        <Notice tone="danger" title={t.blockedTitle} text={t.blockedText} />
        <Button
          title={t.blockedPlan}
          onPress={() => router.replace('/health-plan')}
        />
        <Button
          title={es.home.workshop}
          variant="outline"
          onPress={() => void openWorkshops()}
        />
      </>
    );
  }
  if (checklist) {
    return (
      <TripPoints
        vehicle={vehicle}
        trip={trip}
        checklist={checklist}
        onDone={(recordId) => setResult({ recordId })}
      />
    );
  }
  if (isAskingEngine) {
    return (
      <>
        <Text variant="label">{es.engine.text}</Text>
        <EngineQuestion engine={engine} onWait={goBack} />
      </>
    );
  }
  return (
    <QueryGate queries={[plan]}>
      {() => (
        <>
          <TripSetup
            trip={trip}
            onChange={setTrip}
            oil={plan.data?.find(({ code }) => code === 'ENGINE_OIL')}
            isStarting={isStarting}
            onStart={() => void next()}
          />
          {failure && <Notice tone="danger" text={failure} />}
        </>
      )}
    </QueryGate>
  );
}

export default function TripRoute() {
  return (
    <Screen>
      <ScreenHeader title={t.title} onBack={goBack} />
      <VehicleGate>
        {(vehicle, status) => (
          <TripMode key={vehicle.id} vehicle={vehicle} status={status} />
        )}
      </VehicleGate>
    </Screen>
  );
}
