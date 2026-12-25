import React from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import { Card } from './Card';
import { Text } from './Text';

interface SectionProps {
  title: string;
  description?: string;
  /** Delante del titulo: un avatar o un icono */
  left?: React.ReactNode;
  /** A la derecha del titulo: una etiqueta de estado, por ejemplo */
  right?: React.ReactNode;
  children?: React.ReactNode;
}

/** Tarjeta con titulo: la forma de casi todos los formularios. */
export function Section({
  title,
  description,
  left,
  right,
  children,
}: SectionProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        {left}
        <View style={styles.texts}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {description && <Text variant="label">{description}</Text>}
        </View>
        {right}
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  texts: { flex: 1, gap: theme.spacing.xxs },
  title: { fontWeight: theme.typography.fontWeight.bold },
});
