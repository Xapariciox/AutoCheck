import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { theme } from '../theme';
import { Text } from './Text';

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface SegmentedToggleProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
}

/** Elegir una entre 2 y 4 opciones cortas: Propio / De terceros, Cambio / Rellenado... */
export function SegmentedToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedToggleProps<T>) {
  return (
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
            style={[styles.option, checked && styles.checked]}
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
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    padding: theme.spacing.xs,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.surfaceAlt,
  },
  option: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: theme.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.md - theme.spacing.xs,
  },
  checked: { backgroundColor: theme.colors.primaryDark },
  text: { textAlign: 'center' },
});
