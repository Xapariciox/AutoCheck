import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { theme } from '../theme';
import { Text } from './Text';

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}

export function Checkbox({ label, checked, onChange, error }: CheckboxProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        aria-checked={checked}
        onPress={() => onChange(!checked)}
        style={[styles.row, !!error && styles.rowError]}
      >
        <View aria-hidden style={[styles.box, checked && styles.boxChecked]}>
          {checked && <Check size={16} color={theme.colors.textInverse} />}
        </View>
        <Text
          variant="label"
          color={theme.colors.textPrimary}
          style={styles.label}
        >
          {label}
        </Text>
      </TouchableOpacity>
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
  container: { gap: theme.spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 48,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.surface,
  },
  rowError: { borderColor: theme.colors.error },
  box: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: theme.colors.textMuted,
    borderRadius: theme.radii.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    borderColor: theme.colors.primaryDark,
    backgroundColor: theme.colors.primaryDark,
  },
  label: { flex: 1 },
});
