import React from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { ChevronRight, Lock, type LucideIcon } from 'lucide-react-native';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { Text } from './Text';

interface ActionTileProps {
  title: string;
  subtitle: string;
  Icon: LucideIcon;
  onPress: () => void;
  locked?: boolean;
  /** Punto de color: hay algo que atender dentro. */
  alert?: 'warning' | 'danger';
}

/** Acceso de Inicio: Calibrar Km, Checklist Seguro, Modo Viaje y Pasaporte. */
export function ActionTile({
  title,
  subtitle,
  Icon,
  onPress,
  locked = false,
  alert,
}: ActionTileProps) {
  const { trafficLight } = theme.colors;
  // En moviles muy estrechos la flecha dejaba el titulo partido por la mitad
  const showChevron = useWindowDimensions().width >= 360 && !locked;
  const isDanger = alert === 'danger' && !locked;
  const circle = locked
    ? theme.colors.textMuted
    : isDanger
      ? theme.colors.error
      : theme.colors.primaryDark;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={[
        title,
        subtitle,
        locked && es.common.locked,
        !locked && alert && es.common.needsAttention,
      ]
        .filter(Boolean)
        .join('. ')}
      accessibilityState={{ disabled: locked }}
      disabled={locked}
      onPress={onPress}
      style={[styles.tile, locked && styles.locked]}
    >
      <View aria-hidden style={[styles.circle, { backgroundColor: circle }]}>
        <Icon size={20} color={theme.colors.textInverse} />
      </View>
      <View style={styles.texts}>
        <Text
          variant="label"
          color={locked ? theme.colors.textSecondary : theme.colors.textPrimary}
          style={styles.title}
        >
          {title}
        </Text>
        <Text
          variant="caption"
          color={isDanger ? trafficLight.red.text : undefined}
        >
          {subtitle}
        </Text>
      </View>
      {showChevron && (
        <ChevronRight aria-hidden size={16} color={theme.colors.textPrimary} />
      )}
      {locked ? (
        <View aria-hidden testID="tile-lock" style={styles.corner}>
          <Lock size={14} color={trafficLight.red.text} />
        </View>
      ) : (
        alert && (
          <View
            aria-hidden
            testID="tile-alert"
            style={[
              styles.corner,
              styles.dot,
              {
                backgroundColor: isDanger
                  ? trafficLight.red.main
                  : trafficLight.yellow.main,
              },
            ]}
          />
        )
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: '45%', // Dos por fila, y se estiran por igual
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.surface,
  },
  locked: { backgroundColor: theme.colors.background },
  circle: {
    width: 36,
    height: 36,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: theme.spacing.xxs },
  title: { fontWeight: theme.typography.fontWeight.bold },
  corner: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
  },
  dot: { width: 10, height: 10, borderRadius: theme.radii.full },
});
