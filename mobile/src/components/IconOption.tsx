import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme';
import { Text } from './Text';

interface IconOptionProps {
  title: string;
  description: string;
  Icon: LucideIcon;
  selected: boolean;
  onPress: () => void;
}

/** Opcion con icono, para poner dos o tres en la misma fila: titularidad, uso habitual... */
export function IconOption({
  title,
  description,
  Icon,
  selected,
  onPress,
}: IconOptionProps) {
  const { green } = theme.colors.trafficLight;
  return (
    <TouchableOpacity
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${description}`}
      aria-checked={selected}
      onPress={onPress}
      style={[styles.card, selected && styles.selected]}
    >
      <Icon
        aria-hidden
        size={26}
        color={selected ? green.text : theme.colors.textSecondary}
      />
      <Text variant="label" style={styles.title}>
        {title}
      </Text>
      <Text
        variant="caption"
        color={selected ? green.text : undefined}
        style={styles.center}
      >
        {description}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xs,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.surface,
  },
  selected: {
    borderColor: theme.colors.primaryDark,
    backgroundColor: theme.colors.trafficLight.green.bg,
  },
  title: {
    textAlign: 'center',
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.fontWeight.bold,
  },
  center: { textAlign: 'center' },
});
