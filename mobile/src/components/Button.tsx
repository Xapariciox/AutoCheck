/**
 * ==============================================================================
 * COMPONENTE BASE: <Button /> (Boton Interactivo con Estados)
 * ==============================================================================
 *
 * ¿QUE HAGO EN ESTE COMPONENTE?
 * Aqui creo el boton principal reutilizable de la aplicacion movil.
 * Lo disene para soportar multiples variantes visuales, animaciones de carga
 * y estados de bloqueo sin tener que duplicar codigo en las pantallas.
 *
 * ¿COMO FUNCIONA?
 * 1. Propiedad "variant":
 *    - primary: fondo verde AutoCheck para la accion principal (por ejemplo "Iniciar Sesion").
 *    - secondary: fondo azul pizarra para acciones complementarias.
 *    - outline: fondo transparente con borde para opciones secundarias como "Cancelar".
 *    - danger: fondo rojo para acciones destructivas como "Eliminar Vehiculo".
 * 2. Propiedad "isLoading":
 *    - Si esta cargando (true), oculto el texto y pinto un indicador de carga (ActivityIndicator).
 *    - Al mismo tiempo desactivo el boton para evitar que el usuario pulse dos veces.
 * 3. Propiedad "disabled":
 *    - Reduce la opacidad al 50% y anula las pulsaciones tactiles.
 *
 * ¿CON QUIEN CONECTA?
 * - Utilizo theme desde ../theme y el componente Text desde ./Text.
 * - Lo pruebo en src/components/__tests__/Button.test.tsx.
 *
 * ==============================================================================
 */

import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme';
import { Text } from './Text';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'warning';

interface ButtonProps extends TouchableOpacityProps {
  /** Texto visible dentro del boton */
  title: string;
  /** Variante de estilo segun la importancia de la accion */
  variant?: ButtonVariant;
  /** Si esta cargando, muestro un spinner y bloqueo las pulsaciones */
  isLoading?: boolean;
  Icon?: LucideIcon;
}

export function Button({
  title,
  variant = 'primary',
  isLoading = false,
  Icon,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  // El boton se bloquea tanto si viene disabled como si esta en estado de carga
  const isButtonDisabled = disabled || isLoading;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={title}
      aria-disabled={!!isButtonDisabled}
      aria-busy={isLoading}
      disabled={isButtonDisabled}
      style={[
        styles.base,
        styles[variant],
        isButtonDisabled && styles.disabled,
        style,
      ]}
      {...rest}
    >
      {isLoading ? (
        <ActivityIndicator aria-hidden color={textStyles[variant].color} />
      ) : (
        <View style={styles.content}>
          {Icon && (
            <Icon aria-hidden size={18} color={textStyles[variant].color} />
          )}
          <Text variant="label" style={[styles.title, textStyles[variant]]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  primary: {
    backgroundColor: theme.colors.primaryDark,
  },
  secondary: {
    backgroundColor: theme.colors.secondary,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: theme.colors.border,
  },
  danger: {
    backgroundColor: theme.colors.error,
  },
  warning: {
    backgroundColor: theme.colors.warning,
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  title: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: theme.typography.fontSize.md,
  },
});

const textStyles = StyleSheet.create({
  primary: {
    color: theme.colors.textInverse,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  secondary: {
    color: theme.colors.textInverse,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  outline: {
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.fontWeight.medium,
  },
  danger: {
    color: theme.colors.textInverse,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  warning: {
    color: theme.colors.secondary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
});
