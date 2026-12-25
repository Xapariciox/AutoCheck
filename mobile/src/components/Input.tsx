/**
 * ==============================================================================
 * COMPONENTE BASE: <Input /> (Campo de Formulario con Opcion de Contrasena)
 * ==============================================================================
 *
 * ¿QUE HAGO EN ESTE COMPONENTE?
 * Aqui construyo el campo de texto universal para todos los formularios de la app
 * (Login, Registro, datos de matricula, kilometraje del odometro, etc.).
 *
 * ¿COMO FUNCIONA?
 * 1. Etiqueta superior (label): pinto el titulo del campo con formato claro.
 * 2. Gestion de errores (error): si paso un string de error, el borde cambia a rojo
 *    y muestro el mensaje explicativo justo debajo.
 * 3. Texto de ayuda (helperText): si no hay error, muestro una pista o formato esperado.
 * 4. Soporte para contrasenas (secureTextEntry):
 *    - Si activo esta propiedad, detecto automaticamente que es un campo de clave.
 *    - Renderizo un boton tactil (un ojo) en el lateral derecho para que
 *      el usuario pueda alternar la visibilidad sin que la pantalla tenga que programarlo.
 * 5. Estados de foco (isFocused): cuando el usuario hace tap para escribir, resalto
 *    el borde con el color verde principal (borderFocus).
 *
 * ¿CON QUIEN CONECTA?
 * - Utilizo theme y el componente Text.
 * - Lo utilizo en los formularios de autenticacion y en las pantallas de registro de coches.
 *
 * ==============================================================================
 */

import React, { useState } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { Text } from './Text';

export interface InputProps extends TextInputProps {
  /** Etiqueta descriptiva superior */
  label?: string;
  /** Mensaje de error para avisar de validaciones fallidas */
  error?: string;
  /** Mensaje de ayuda o formato sugerido debajo del campo */
  helperText?: string;
  /** Con icono, la etiqueta va dentro de la caja */
  Icon?: LucideIcon;
  /** Unidad detras del valor: km, €... */
  suffix?: string;
  /** Campo de matricula: banda azul con la E y letra de datos */
  isPlate?: boolean;
  /** Letra de datos, para bastidores y codigos */
  mono?: boolean;
}

export function Input({
  label,
  error,
  helperText,
  Icon,
  suffix,
  isPlate = false,
  mono = false,
  style,
  secureTextEntry,
  ...rest
}: InputProps) {
  // Estado local para saber cuando el usuario tiene el foco en este input
  const [isFocused, setIsFocused] = useState(false);
  // Estado local para alternar entre mostrar u ocultar la contrasena
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Determino si este input fue configurado como campo de clave
  const isPassword = secureTextEntry !== undefined;
  const showPasswordToggle = isPassword;
  const EyeIcon = isPasswordVisible ? EyeOff : Eye;
  const actualSecureEntry = isPassword ? !isPasswordVisible : false;

  return (
    <View style={styles.container}>
      {label && !Icon && (
        <Text variant="label" style={styles.label}>
          {label}
        </Text>
      )}

      <View
        style={[
          styles.inputWrapper,
          isPlate && styles.plateWrapper,
          isFocused && styles.focusedWrapper,
          !!error && styles.errorWrapper,
        ]}
      >
        {isPlate && (
          <View aria-hidden style={styles.band}>
            <View style={styles.stars} />
            <Text allowFontScaling={false} style={styles.bandText}>
              E
            </Text>
          </View>
        )}
        {Icon && (
          <View aria-hidden style={styles.icon}>
            <Icon size={20} color={theme.colors.textMuted} />
          </View>
        )}
        <View style={styles.field}>
          {label && Icon && (
            <Text aria-hidden variant="caption" style={styles.innerLabel}>
              {label}
            </Text>
          )}
          <TextInput
            accessibilityLabel={label}
            accessibilityHint={error ?? helperText}
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              (mono || isPlate) && styles.mono,
              isPlate && styles.plate,
              !!Icon && styles.inputBelowLabel,
              style,
            ]}
            secureTextEntry={actualSecureEntry}
            {...rest}
            onFocus={(event) => {
              setIsFocused(true);
              rest.onFocus?.(event);
            }}
            onBlur={(event) => {
              setIsFocused(false);
              rest.onBlur?.(event);
            }}
          />
        </View>

        {suffix && (
          <Text aria-hidden variant="label">
            {suffix}
          </Text>
        )}

        {showPasswordToggle && (
          <TouchableOpacity
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              isPasswordVisible
                ? es.common.hidePassword
                : es.common.showPassword
            }
            style={styles.toggleButton}
            onPress={() => setIsPasswordVisible((prev) => !prev)}
          >
            <EyeIcon aria-hidden size={22} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <Text
          variant="caption"
          accessibilityRole="alert"
          style={styles.errorText}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text variant="caption" style={styles.helperText}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
  },
  label: {
    marginBottom: theme.spacing.xs,
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.fontWeight.medium,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    minHeight: 48,
  },
  focusedWrapper: {
    borderColor: theme.colors.borderFocus,
  },
  errorWrapper: {
    borderColor: theme.colors.error,
  },
  field: { flex: 1, minWidth: 0 },
  innerLabel: { paddingTop: theme.spacing.sm },
  inputBelowLabel: {
    minHeight: 36,
    paddingTop: 0,
    paddingBottom: 6,
    paddingHorizontal: 0,
  },
  input: {
    minWidth: 0, // En web, sin esto un texto grande empuja la unidad fuera de la caja
    minHeight: 45,
    fontFamily: theme.typography.fontFamily.sans['400'],
    color: theme.colors.textPrimary,
    fontSize: theme.typography.fontSize.md,
  },
  mono: { fontFamily: theme.typography.fontFamily.mono['400'] },
  plateWrapper: { minHeight: 56, paddingLeft: 0, overflow: 'hidden' },
  plate: {
    fontFamily: theme.typography.fontFamily.mono['700'],
    fontSize: theme.typography.fontSize.xl,
    letterSpacing: 2,
    paddingLeft: theme.spacing.md,
  },
  band: {
    alignSelf: 'stretch',
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: theme.colors.euBlue,
  },
  stars: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: theme.colors.trafficLight.yellow.main,
  },
  bandText: {
    color: theme.colors.textInverse,
    fontSize: theme.typography.fontSize.sm,
    lineHeight: theme.typography.lineHeight.tight,
    fontWeight: theme.typography.fontWeight.bold,
  },
  icon: {
    marginRight: theme.spacing.sm,
  },
  toggleButton: {
    // Sin height en %: dentro de un ScrollView, Android estira la caja entera
    alignSelf: 'stretch',
    minWidth: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingLeft: theme.spacing.md,
  },
  errorText: {
    color: theme.colors.error,
    marginTop: theme.spacing.xs,
  },
  helperText: {
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
});
