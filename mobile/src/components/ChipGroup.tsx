import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { theme } from '../theme';
import type { Option } from './SegmentedToggle';
import { Text } from './Text';

interface ChipGroupProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Titulo a la vista encima. Si no, solo lo lee el lector de pantalla. */
  showLabel?: boolean;
  error?: string;
  /** Dos por fila y del mismo ancho */
  inPairs?: boolean;
}

/** Elegir una entre varias opciones que no caben en una fila. */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  showLabel = true,
  error,
  inPairs = false,
}: ChipGroupProps<T>) {
  return (
    <View style={styles.container}>
      {showLabel && (
        <Text variant="label" color={theme.colors.textPrimary}>
          {label}
        </Text>
      )}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={styles.group}
      >
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <TouchableOpacity
              key={option.value}
              accessibilityRole="radio"
              aria-checked={checked}
              onPress={() => onChange(option.value)}
              style={[
                styles.chip,
                inPairs && styles.pair,
                checked && styles.checked,
              ]}
            >
              <Text
                variant="label"
                color={
                  checked ? theme.colors.textInverse : theme.colors.textPrimary
                }
                style={styles.text}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {error && (
        <Text
          variant="caption"
          accessibilityRole="alert"
          color={theme.colors.error}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: theme.spacing.sm },
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.surface,
  },
  pair: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: theme.radii.md,
  },
  checked: {
    borderColor: theme.colors.primaryDark,
    backgroundColor: theme.colors.primaryDark,
  },
  text: { textAlign: 'center' },
});
