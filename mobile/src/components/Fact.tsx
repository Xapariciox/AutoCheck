import React from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import { Text } from './Text';

/** Una linea de ficha: nombre a la izquierda y dato a la derecha. */
export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text variant="label">{label}</Text>
      <Text
        variant="label"
        color={theme.colors.textPrimary}
        style={styles.value}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  value: {
    flex: 1,
    textAlign: 'right',
    fontWeight: theme.typography.fontWeight.semibold,
  },
});
