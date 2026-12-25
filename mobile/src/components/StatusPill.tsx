import React from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import { Text } from './Text';

const { trafficLight, powertrain } = theme.colors;

const TONES = {
  neutral: trafficLight.grey,
  success: trafficLight.green,
  warning: trafficLight.yellow,
  danger: trafficLight.red,
  ...powertrain,
};

export type PillTone = keyof typeof TONES;

/** Etiqueta corta: estado, tipo de motor, titularidad... El color nunca va sin texto. */
export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: PillTone;
}) {
  return (
    <View style={[styles.pill, { backgroundColor: TONES[tone].bg }]}>
      <Text variant="caption" color={TONES[tone].text} style={styles.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.full,
  },
  text: { fontWeight: theme.typography.fontWeight.semibold },
});
