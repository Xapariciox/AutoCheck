import React, { useState } from 'react';
import { View } from 'react-native';
import { endpoints } from '../api/endpoints';
import { errorText } from '../api/errorText';
import { useVehicleMutation } from '../api/hooks';
import type { ConsumableStart, OdometerEstimate, Vehicle } from '../api/types';
import {
  Button,
  ChipGroup,
  Input,
  KmBar,
  Notice,
  ProgressBar,
  Screen,
  ScreenHeader,
  Section,
  Text,
} from '../components';
import { approximations } from '../config/assumptions';
import { planCodes, powertrainConfig } from '../config/powertrainConfig';
import { goBack, goHome } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { FirstReading } from '../features/vehicle/FirstReading';
import { kmValue, maskKm } from '../features/vehicle/schemas';
import { es } from '../i18n/es';
import { partName } from '../i18n/parts';
import { inputToIso, maskDate, monthsAgoIso, todayIso } from '../utils/date';
import { router } from 'expo-router';

const t = es.review;

interface Answer {
  choice: 'RECENT' | 'YEAR' | 'EXACT' | 'UNKNOWN' | null;
  date: string;
  km: string;
}
const EMPTY: Answer = { choice: null, date: '', km: '' };

/** Que falla en una respuesta, o null si esta bien. */
function problemOf({ choice, date, km }: Answer, currentKm: number) {
  if (choice === null) return t.answerAll;
  if (choice !== 'EXACT') return null;
  const iso = inputToIso(date);
  if (!date && !km) return t.exactMissing;
  if (date && !iso) return t.dateInvalid;
  if (iso && iso > todayIso()) return t.dateFuture;
  return kmValue(km) > currentKm ? t.kmTooHigh : null;
}

function toConsumable(
  code: string,
  { choice, date, km }: Answer
): ConsumableStart {
  const base = {
    code,
    lastChangeKm: null,
    lastChangeDate: null,
    unknown: false,
  };
  if (choice === 'RECENT')
    return {
      ...base,
      lastChangeDate: monthsAgoIso(approximations.recentMonths),
    };
  if (choice === 'YEAR')
    return {
      ...base,
      lastChangeDate: monthsAgoIso(approximations.aYearMonths),
    };
  if (choice === 'EXACT') {
    return {
      ...base,
      lastChangeKm: km ? kmValue(km) : null,
      lastChangeDate: inputToIso(date),
    };
  }
  return { ...base, unknown: true };
}

function InitialReview({
  vehicle,
  odometer,
}: {
  vehicle: Vehicle;
  odometer: OdometerEstimate;
}) {
  const codes = powertrainConfig[vehicle.powertrain].initialReview;
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [showProblems, setShowProblems] = useState(false);
  const save = useVehicleMutation(vehicle.id, (body: ConsumableStart[]) =>
    endpoints.vehicles.startConsumables(vehicle.id, body)
  );
  const answerOf = (code: string) => answers[code] ?? EMPTY;
  const change = (code: string, part: Partial<Answer>) =>
    setAnswers((all) => ({
      ...all,
      [code]: { ...(all[code] ?? EMPTY), ...part },
    }));
  const problems = codes.map((code) => problemOf(answerOf(code), odometer.km));
  const done = problems.filter((problem) => problem === null).length;

  const submit = () => {
    setShowProblems(true);
    if (done < codes.length) return;
    // Lo que no se pregunta va como "no lo se": asi el servidor crea el plan completo
    const body = planCodes(vehicle.powertrain).map((code) =>
      toConsumable(
        code,
        codes.includes(code) ? answerOf(code) : { ...EMPTY, choice: 'UNKNOWN' }
      )
    );
    save.mutate(body, { onSuccess: goHome });
  };

  return (
    <>
      <Text variant="label">{t.progress(done, codes.length)}</Text>
      <ProgressBar
        value={done / codes.length}
        segments={codes.length}
        label={t.progress(done, codes.length)}
      />
      <KmBar
        km={odometer.km}
        dailyAverage={odometer.dailyAverage}
        onAdjust={() => router.push('/calibrate-km')}
      />
      {codes.map((code, index) => {
        const answer = answerOf(code);
        const name = partName(code, vehicle.powertrain);
        const problem = showProblems ? problems[index] : null;
        return (
          <Section key={code} title={name} description={t.question}>
            <ChipGroup
              label={`${name}. ${t.question}`}
              showLabel={false}
              options={t.options}
              value={answer.choice}
              onChange={(choice) => change(code, { choice })}
            />
            {answer.choice === 'EXACT' && (
              <View>
                <Input
                  label={t.date}
                  value={answer.date}
                  onChangeText={(text) =>
                    change(code, { date: maskDate(text) })
                  }
                  keyboardType="number-pad"
                  placeholder="12/11/2026"
                />
                <Input
                  label={t.kmChange}
                  value={answer.km}
                  onChangeText={(text) => change(code, { km: maskKm(text) })}
                  keyboardType="number-pad"
                  suffix="km"
                />
              </View>
            )}
            {problem && <Notice tone="danger" text={problem} />}
          </Section>
        );
      })}
      <Notice text={t.rest} />
      {save.isError && <Notice tone="danger" text={errorText(save.error)} />}
      <Button title={t.submit} isLoading={save.isPending} onPress={submit} />
    </>
  );
}

export default function InitialReviewRoute() {
  return (
    <Screen>
      <ScreenHeader title={t.title} subtitle={t.subtitle} onBack={goBack} />
      <VehicleGate>
        {(vehicle, status) =>
          status.odometer ? (
            <InitialReview
              key={vehicle.id}
              vehicle={vehicle}
              odometer={status.odometer}
            />
          ) : (
            <FirstReading vehicleId={vehicle.id} />
          )
        }
      </VehicleGate>
    </Screen>
  );
}
