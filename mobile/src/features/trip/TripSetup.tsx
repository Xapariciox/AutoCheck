import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { HealthItem, Trip } from '../../api/types';
import {
  Button,
  Notice,
  OptionCard,
  SegmentedToggle,
  Text,
} from '../../components';
import { approximations, assumptions } from '../../config/assumptions';
import { es } from '../../i18n/es';
import { theme } from '../../theme';

const t = es.trip;
const DISTANCES = ['SHORT', 'MEDIUM', 'LONG'] as const;

interface TripSetupProps {
  trip: Trip;
  onChange: (trip: Trip) => void;
  /** Sin aceite en el plan (electrico) no hay margen que mirar. */
  oil: HealthItem | undefined;
  isStarting: boolean;
  onStart: () => void;
}

export function TripSetup({
  trip,
  onChange,
  oil,
  isStarting,
  onStart,
}: TripSetupProps) {
  const oilKm = oil?.remainingKm ?? null;
  const isShort =
    oilKm !== null && oilKm < approximations.tripKm[trip.distance];
  return (
    <>
      <Text variant="label">{t.intro}</Text>
      <Text style={styles.question}>{t.distance}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t.distance}
        style={styles.options}
      >
        {DISTANCES.map((distance) => (
          <OptionCard
            key={distance}
            title={t.distances[distance].title}
            description={t.distances[distance].text}
            selected={trip.distance === distance}
            onPress={() => onChange({ ...trip, distance })}
          />
        ))}
      </View>
      {oilKm !== null &&
        (isShort ? (
          <>
            <Notice tone="warning" title={t.oilTitle} text={t.oilLow(oilKm)} />
            <Button
              title={t.oilRegister}
              variant="outline"
              onPress={() =>
                router.push({
                  pathname: '/add-maintenance',
                  params: { code: 'ENGINE_OIL' },
                })
              }
            />
          </>
        ) : (
          <Notice tone="success" text={t.oilOk(oilKm)} />
        ))}
      <Text style={styles.question}>{t.load}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t.load}
        style={styles.options}
      >
        {assumptions.tripLoads.map((load) => (
          <OptionCard
            key={load}
            title={t.loads[load].title}
            description={t.loads[load].text}
            selected={trip.load === load}
            onPress={() => onChange({ ...trip, load })}
          />
        ))}
      </View>
      <SegmentedToggle
        label={t.conditions}
        options={t.conditionOptions}
        value={trip.nightOrRain ? 'NIGHT' : 'DAY'}
        onChange={(value) =>
          onChange({ ...trip, nightOrRain: value === 'NIGHT' })
        }
      />
      <Button
        title={isShort ? t.startAnyway : t.start}
        isLoading={isStarting}
        onPress={onStart}
      />
    </>
  );
}

const styles = StyleSheet.create({
  question: { fontWeight: theme.typography.fontWeight.bold },
  options: { gap: theme.spacing.sm },
});
