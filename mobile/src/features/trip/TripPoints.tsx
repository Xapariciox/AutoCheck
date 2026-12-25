import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { endpoints } from '../../api/endpoints';
import { errorText } from '../../api/errorText';
import { queryKeys, useVehicleMutation } from '../../api/hooks';
import type { Checklist, StepResult, Trip, Vehicle } from '../../api/types';
import {
  Button,
  Notice,
  OptionCard,
  ProgressBar,
  Text,
} from '../../components';
import { es } from '../../i18n/es';
import { partName } from '../../i18n/parts';
import { theme } from '../../theme';
import { openWorkshops } from '../home/openWorkshops';
import { ChecklistRow } from '../preventive/ChecklistRow';

const t = es.trip;

interface TripPointsProps {
  vehicle: Vehicle;
  trip: Trip;
  checklist: Checklist;
  onDone: (recordId: string | null) => void;
}

/** Niveles de refrigerante y puntos de salida. Con algo en ambar no se puede terminar. */
export function TripPoints({
  vehicle,
  trip,
  checklist,
  onDone,
}: TripPointsProps) {
  const [results, setResults] = useState<Partial<Record<string, StepResult>>>(
    {}
  );
  const [failure, setFailure] = useState<{
    tone: 'warning' | 'danger';
    text: string;
  } | null>(null);
  const pressure = useQuery({
    queryKey: queryKeys.tirePressure(vehicle.id, trip.load),
    queryFn: () => endpoints.vehicles.tirePressure(vehicle.id, trip.load),
  }).data;
  const complete = useVehicleMutation(vehicle.id, () =>
    endpoints.checklists.complete(checklist.id)
  );

  const mark = async (code: string, result: StepResult) => {
    const previous = results[code];
    setFailure(null);
    setResults((all) => ({ ...all, [code]: result }));
    try {
      await endpoints.checklists.answer(checklist.id, code, {
        result,
        origin: 'SELF',
      });
    } catch (error) {
      setResults((all) => ({ ...all, [code]: previous }));
      setFailure({ tone: 'danger', text: errorText(error) });
    }
  };

  const { steps } = checklist;
  const coolants = steps.filter((step) => step.requiresColdEngine);
  const points = steps.filter((step) => !step.requiresColdEngine);
  const done = steps.filter(({ code }) => results[code] === 'OK').length;
  const isCoolantLow = coolants.some(({ code }) => results[code] === 'LOW');

  const finish = async () => {
    if (done < steps.length) {
      const hasLow = Object.values(results).includes('LOW');
      return setFailure({ tone: 'warning', text: hasLow ? t.low : t.pending });
    }
    try {
      onDone((await complete.mutateAsync(undefined)).recordId);
    } catch (error) {
      setFailure({ tone: 'danger', text: errorText(error) });
    }
  };

  return (
    <>
      <Text variant="label">{t.progress(done, steps.length)}</Text>
      <ProgressBar
        value={done / steps.length}
        label={t.progress(done, steps.length)}
      />
      {coolants.map(({ code }) => {
        const question = t.coolantQuestion(partName(code, vehicle.powertrain));
        return (
          <View key={code} style={styles.options}>
            <Text style={styles.question}>{question}</Text>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={question}
              style={styles.options}
            >
              <OptionCard
                title={t.coolantOk.title}
                description={t.coolantOk.text}
                selected={results[code] === 'OK'}
                onPress={() => void mark(code, 'OK')}
              />
              <OptionCard
                title={t.coolantLow.title}
                description={t.coolantLow.text}
                tone="danger"
                selected={results[code] === 'LOW'}
                onPress={() => void mark(code, 'LOW')}
              />
            </View>
          </View>
        );
      })}
      {isCoolantLow && (
        <>
          <Notice
            tone="danger"
            title={t.coolantStop}
            text={t.coolantStopText}
          />
          <Button
            title={es.home.workshop}
            variant="danger"
            onPress={() => void openWorkshops()}
          />
        </>
      )}
      {pressure && (
        <Notice
          title={t.pressure(pressure.frontBar, pressure.rearBar)}
          text={pressure.generic ? t.pressureGeneric : t.pressureBrand}
        />
      )}
      {trip.nightOrRain && <Notice tone="warning" text={t.night} />}
      {points.map(({ code }) => (
        <ChecklistRow
          key={code}
          part={{ code, zone: 'CABIN', expandable: false }}
          name={partName(code, vehicle.powertrain)}
          result={results[code]}
          onToggleResult={() =>
            void mark(code, results[code] === 'OK' ? 'LOW' : 'OK')
          }
        />
      ))}
      {failure && <Notice tone={failure.tone} text={failure.text} />}
      <Button
        title={t.finish}
        disabled={isCoolantLow}
        isLoading={complete.isPending}
        onPress={() => void finish()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  question: { fontWeight: theme.typography.fontWeight.bold },
  options: { gap: theme.spacing.sm },
});
