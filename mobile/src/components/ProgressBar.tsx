import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Status } from '../api/types';
import { theme } from '../theme';
import { trafficLightByStatus } from '../theme/status';

interface ProgressBarProps {
  /** De 0 a 1. Si el consumo pasa de 1, la barra se queda llena. */
  value: number;
  label: string;
  status?: Status;
  /** Con tramos, sirve de "paso 2 de 5" en los asistentes. */
  segments?: number;
}

export function ProgressBar({
  value,
  label,
  status = 'OK',
  segments = 1,
}: ProgressBarProps) {
  const filled = Math.min(Math.max(value, 0), 1);
  const color = trafficLightByStatus[status].main;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(filled * 100)}
      style={styles.row}
    >
      {Array.from({ length: segments }, (_, index) => {
        const part = Math.min(Math.max(filled * segments - index, 0), 1);
        return (
          <View key={index} style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${part * 100}%`, backgroundColor: color },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: theme.spacing.xs },
  track: {
    flex: 1,
    height: 8,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.border,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: theme.radii.full },
});
