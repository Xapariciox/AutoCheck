import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { theme } from '../theme';
import { Text } from './Text';

interface OptionCardProps {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  tone?: 'default' | 'danger';
}

/** Opcion grande con explicacion: perfil de uso, estado del motor, nivel... */
export function OptionCard({
  title,
  description,
  selected,
  onPress,
  tone = 'default',
}: OptionCardProps) {
  const accent =
    tone === 'danger'
      ? theme.colors.trafficLight.red
      : theme.colors.trafficLight.green;
  return (
    <TouchableOpacity
      accessibilityRole="radio"
      aria-checked={selected}
      onPress={onPress}
      style={[
        styles.card,
        selected && { borderColor: accent.main, backgroundColor: accent.bg },
      ]}
    >
      <View
        aria-hidden
        style={[styles.radio, selected && { borderColor: accent.text }]}
      >
        {selected && (
          <View style={[styles.dot, { backgroundColor: accent.text }]} />
        )}
      </View>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        {description && (
          <Text
            variant="label"
            color={selected ? theme.colors.textPrimary : undefined}
          >
            {description}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.surface,
  },
  radio: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: theme.colors.textMuted,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 10, height: 10, borderRadius: theme.radii.full },
  texts: { flex: 1, gap: theme.spacing.xxs },
  title: { fontWeight: theme.typography.fontWeight.semibold },
});
