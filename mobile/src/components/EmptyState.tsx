import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme';
import { Button } from './Button';
import { Text } from './Text';

interface EmptyStateProps {
  Icon: LucideIcon;
  title: string;
  text: string;
  action?: { title: string; onPress: () => void };
}

/** Todavia no hay nada: se dice que falta y como empezar. */
export function EmptyState({ Icon, title, text, action }: EmptyStateProps) {
  return (
    <View style={styles.box}>
      <Icon aria-hidden size={48} color={theme.colors.textMuted} />
      <Text variant="h2" style={styles.center}>
        {title}
      </Text>
      <Text variant="label" style={styles.center}>
        {text}
      </Text>
      {action && (
        <Button
          title={action.title}
          onPress={action.onPress}
          style={styles.action}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.colors.primaryDark,
    borderRadius: theme.radii.xl,
    backgroundColor: theme.colors.surface,
  },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: theme.spacing.sm },
});
