import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Gauge } from 'lucide-react-native';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { formatKm } from '../utils/format';
import { Text } from './Text';

interface KmBarProps {
  km: number;
  dailyAverage: number;
  onAdjust: () => void;
}

/** Kilometros que estima el servidor, con el acceso para corregirlos. */
export function KmBar({ km, dailyAverage, onAdjust }: KmBarProps) {
  return (
    <View style={styles.bar}>
      <Gauge aria-hidden size={20} color={theme.colors.primaryDark} />
      <Text
        variant="caption"
        color={theme.colors.textPrimary}
        style={styles.text}
      >
        {`${formatKm(km)} ${es.km.estimated} · +${dailyAverage}\u00a0${es.km.perDay}`}
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={es.km.adjustLabel}
        onPress={onAdjust}
        style={styles.action}
      >
        <Text
          variant="label"
          color={theme.colors.primaryDark}
          style={styles.actionText}
        >
          {es.km.adjust}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingLeft: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.xl,
    backgroundColor: theme.colors.surface,
  },
  text: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  action: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  actionText: { fontWeight: theme.typography.fontWeight.bold },
});
