import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../theme';
import { Text } from './Text';

interface TextLinkProps {
  title: string;
  /** Texto delante, sin color: "¿No tienes una cuenta?" */
  prefix?: string;
  align?: 'center' | 'right';
  onPress: () => void;
}

/** Enlace de texto con la altura minima para el dedo. */
export function TextLink({
  title,
  prefix,
  align = 'center',
  onPress,
}: TextLinkProps) {
  return (
    <TouchableOpacity
      accessibilityRole="link"
      onPress={onPress}
      style={[styles.link, align === 'right' && styles.right]}
    >
      <Text variant="label" style={styles.text}>
        {prefix ? `${prefix} ` : ''}
        <Text
          variant="label"
          color={theme.colors.primaryDark}
          style={styles.action}
        >
          {title}
        </Text>
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'center' },
  right: { alignSelf: 'flex-end' },
  text: { textAlign: 'center' },
  action: { fontWeight: theme.typography.fontWeight.semibold },
});
