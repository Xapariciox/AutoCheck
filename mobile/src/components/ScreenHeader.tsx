import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { Text } from './Text';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Solo en pantallas apiladas. Las pestañas raiz no llevan flecha. */
  onBack?: () => void;
  right?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      {onBack && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={es.common.back}
          onPress={onBack}
          style={styles.back}
        >
          <ChevronLeft aria-hidden size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      )}
      <View style={styles.texts}>
        <Text variant="h1" accessibilityRole="header">
          {title}
        </Text>
        {subtitle && <Text variant="label">{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  back: {
    width: 44, // Minimo comodo para el dedo
    height: 44,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: theme.spacing.xxs },
});
