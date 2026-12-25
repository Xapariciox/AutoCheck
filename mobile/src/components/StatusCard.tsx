/**
 * ==============================================================================
 * COMPONENTE: <StatusCard /> (Tarjeta del Semaforo con 4 Estados) [T-24]
 * ==============================================================================
 *
 * ¿QUE HAGO EN ESTE COMPONENTE?
 * Aqui pinto la tarjeta grande de la pantalla de Inicio que resume como esta el
 * coche: verde (OK), amarillo (WARNING) o rojo (CRITICAL). PENDING, en gris, no es un
 * cuarto color: significa que el coche esta sin calibrar todavia.
 *
 * ¿COMO FUNCIONA?
 * 1. Solo pinto el estado que recibo. El calculo del semaforo vive en el backend
 *    (unica fuente de verdad), aqui no comparo kilometros ni fechas.
 * 2. STATUS_CONFIG es un diccionario con lo que cambia en cada estado (titulo,
 *    icono y colores). Asi evito cuatro componentes casi iguales o una cadena de if.
 * 3. No dependo solo del color: cada estado tiene su propio icono y su texto, para
 *    que lo entienda tambien una persona daltonica o que use lector de pantalla.
 * 4. Si paso "onPress", la tarjeta es un boton y muestra la flecha. Si no, es solo
 *    informativa y no la muestra, para no prometer una navegacion que no existe.
 *
 * ¿CON QUIEN CONECTA?
 * - Reutilizo Card (caja y sombra), Text y los colores theme.colors.trafficLight.
 * - En la guia del equipo se llama TrafficLightBanner.
 * - Lo usara la pantalla de Inicio cuando la conecte al estado real (T-24.1).
 * - Lo pruebo en src/components/__tests__/StatusCard.test.tsx.
 *
 * ==============================================================================
 */

import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  Check,
  ChevronRight,
  CircleQuestionMark,
  ClipboardList,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import type { Status } from '../api/types';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { trafficLightByStatus } from '../theme/status';
import { Card } from './Card';
import { Text } from './Text';

interface StatusConfig {
  title: string;
  eyebrow?: string;
  Icon: LucideIcon;
  circle: string;
  iconColor: string;
  background: string;
  border: string;
  titleColor: string;
  subtitleColor: string;
}

const { colors } = theme;

const STATUS_CONFIG: Record<Status, StatusConfig> = {
  PENDING: {
    title: es.status.pending,
    Icon: CircleQuestionMark,
    circle: colors.trafficLight.grey.text,
    iconColor: colors.textInverse,
    background: colors.trafficLight.grey.bg,
    border: colors.trafficLight.grey.main,
    titleColor: colors.textPrimary,
    subtitleColor: colors.trafficLight.grey.text,
  },
  OK: {
    title: es.status.ok,
    Icon: Check,
    circle: colors.primaryDark,
    iconColor: colors.textInverse,
    background: colors.surface,
    border: colors.border,
    titleColor: colors.textPrimary,
    subtitleColor: colors.textSecondary,
  },
  WARNING: {
    title: es.status.warning,
    Icon: ClipboardList,
    circle: colors.trafficLight.yellow.main,
    iconColor: colors.secondary,
    background: colors.trafficLight.yellow.bg,
    border: colors.trafficLight.yellow.main,
    titleColor: colors.trafficLight.yellow.text,
    subtitleColor: colors.trafficLight.yellow.text,
  },
  CRITICAL: {
    title: es.status.critical,
    eyebrow: es.status.criticalEyebrow,
    Icon: TriangleAlert,
    circle: colors.error,
    iconColor: colors.textInverse,
    background: colors.trafficLight.red.bg,
    border: colors.trafficLight.red.main,
    titleColor: colors.trafficLight.red.text,
    subtitleColor: colors.secondaryLight,
  },
};

interface StatusCardProps {
  status: Status;
  subtitle: string;
  title?: string;
  onPress?: () => void;
  /** Etiqueta a la derecha, en lugar de la flecha (Plan de Salud). */
  right?: React.ReactNode;
}

export function StatusCard({
  status,
  subtitle,
  title,
  onPress,
  right,
}: StatusCardProps) {
  const config = STATUS_CONFIG[status];
  const visibleTitle = title ?? config.title;

  const spokenStatus =
    config.eyebrow ??
    `${es.status.trafficLight}: ${trafficLightByStatus[status].label}`;
  const accessibilityLabel = `${spokenStatus}. ${visibleTitle}. ${subtitle}`;

  const content = (
    <Card
      style={[
        styles.card,
        { backgroundColor: config.background, borderColor: config.border },
      ]}
    >
      {/* aria-hidden: el icono y la flecha son decorativos, el estado ya se lee en el texto */}
      <View
        aria-hidden
        testID={`status-icon-${status}`}
        style={[styles.iconCircle, { backgroundColor: config.circle }]}
      >
        <config.Icon size={26} color={config.iconColor} />
      </View>

      <View style={styles.texts}>
        {config.eyebrow && (
          <Text
            variant="caption"
            color={config.titleColor}
            style={styles.eyebrow}
          >
            {config.eyebrow}
          </Text>
        )}
        <Text variant="body" color={config.titleColor} style={styles.title}>
          {visibleTitle}
        </Text>
        <Text variant="caption" color={config.subtitleColor}>
          {subtitle}
        </Text>
      </View>

      {right ??
        (onPress && (
          <View aria-hidden testID="status-chevron">
            <ChevronRight size={22} color={colors.textPrimary} />
          </View>
        ))}
    </Card>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel}>
        {content}
      </View>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
    >
      {content}
    </TouchableOpacity>
  );
}

const ICON_CIRCLE_SIZE = 50;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  iconCircle: {
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1, // Ocupa el hueco libre y hace que los textos largos salten de linea
    gap: theme.spacing.xxs,
  },
  eyebrow: {
    fontWeight: theme.typography.fontWeight.semibold,
  },
  title: {
    fontWeight: theme.typography.fontWeight.bold,
  },
});
