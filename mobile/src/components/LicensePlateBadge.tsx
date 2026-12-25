import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { Text } from './Text';

interface LicensePlateBadgeProps {
  plate: string;
  size?: 'sm' | 'md';
  /** Si se pasa, la matricula es un boton que abre el selector de vehiculos. */
  onPress?: () => void;
}

export function LicensePlateBadge({
  plate,
  size = 'md',
  onPress,
}: LicensePlateBadgeProps) {
  const content = (
    <>
      <View aria-hidden style={styles.band}>
        <Text allowFontScaling={false} style={styles.bandText}>
          E
        </Text>
      </View>
      <Text mono style={[styles.plate, size === 'sm' && styles.plateSmall]}>
        {plate}
      </Text>
      {onPress && (
        <View aria-hidden style={styles.chevron}>
          <ChevronDown size={18} color={theme.colors.textPrimary} />
        </View>
      )}
    </>
  );
  const boxStyle = [styles.box, size === 'sm' && styles.boxSmall];

  if (!onPress) {
    return (
      <View
        accessible
        accessibilityLabel={`${es.plate.label} ${plate}`}
        style={boxStyle}
      >
        {content}
      </View>
    );
  }
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${es.plate.label} ${plate}. ${es.plate.change}`}
      onPress={onPress}
      style={boxStyle}
    >
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  boxSmall: { height: 28 },
  band: {
    width: 20,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: theme.spacing.xs,
    backgroundColor: theme.colors.euBlue,
  },
  bandText: {
    color: theme.colors.textInverse,
    fontSize: theme.typography.fontSize.xs,
    lineHeight: theme.typography.lineHeight.tight,
    fontWeight: theme.typography.fontWeight.bold,
  },
  plate: {
    paddingHorizontal: theme.spacing.sm,
    fontWeight: theme.typography.fontWeight.bold,
  },
  plateSmall: { fontSize: theme.typography.fontSize.sm },
  chevron: { paddingRight: theme.spacing.sm },
});
