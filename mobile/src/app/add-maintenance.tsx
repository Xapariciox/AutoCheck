import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { usePassport } from '../api/hooks';
import type { Vehicle } from '../api/types';
import { Button, Notice, QueryGate, Screen, ScreenHeader } from '../components';
import { planCodes } from '../config/powertrainConfig';
import { RecordForm } from '../features/records/RecordForm';
import { goBack, goHome } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { es } from '../i18n/es';
import { partName } from '../i18n/parts';

const t = es.records;

function Correction({
  vehicle,
  km,
  id,
  onSaved,
}: {
  vehicle: Vehicle;
  km: number;
  id: string;
  onSaved: React.ComponentProps<typeof RecordForm>['onSaved'];
}) {
  const passport = usePassport(vehicle.id);
  const corrected = passport.data?.find((record) => record.id === id);
  return (
    <QueryGate queries={[passport]}>
      {() =>
        corrected ? (
          <>
            <Notice text={t.correctText} />
            <RecordForm
              vehicle={vehicle}
              km={km}
              corrected={corrected}
              onSaved={onSaved}
            />
          </>
        ) : (
          <Notice tone="warning" text={t.notFound} />
        )
      }
    </QueryGate>
  );
}

/** Registro nuevo. Con ?code= sale con la pieza puesta y con ?correct= corrige otro. */
export default function AddMaintenanceRoute() {
  const { code, correct } = useLocalSearchParams<{
    code?: string;
    correct?: string;
  }>();
  const [isQueued, setIsQueued] = useState(false);
  const onSaved: React.ComponentProps<typeof RecordForm>['onSaved'] = ({
    record,
  }) => {
    if (record) router.dismissTo('/history');
    else setIsQueued(true);
  };
  return (
    <Screen>
      <ScreenHeader
        title={correct ? t.correctTitle : code ? partName(code) : t.newTitle}
        onBack={goBack}
      />
      {isQueued ? (
        <>
          <Notice
            tone="warning"
            title={es.outbox.savedTitle}
            text={es.outbox.savedText}
          />
          <Button title={es.common.goHome} onPress={goHome} />
        </>
      ) : (
        <VehicleGate>
          {(vehicle, status) => {
            const km = status.odometer?.km ?? 0;
            if (correct)
              return (
                <Correction
                  vehicle={vehicle}
                  km={km}
                  id={correct}
                  onSaved={onSaved}
                />
              );
            const part =
              code && planCodes(vehicle.powertrain).includes(code)
                ? code
                : undefined;
            return (
              <RecordForm
                vehicle={vehicle}
                km={km}
                part={part}
                onSaved={onSaved}
              />
            );
          }}
        </VehicleGate>
      )}
    </Screen>
  );
}
