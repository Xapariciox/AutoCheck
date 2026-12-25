import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleCheck, Info, TriangleAlert } from 'lucide-react-native';
import { theme } from '../theme';
import { Text } from './Text';

const { trafficLight, powertrain } = theme.colors;

const TONES = {
  info: { ...powertrain.DIESEL, Icon: Info },
  success: { ...trafficLight.green, Icon: CircleCheck },
  warning: { ...trafficLight.yellow, Icon: TriangleAlert },
  danger: { ...trafficLight.red, Icon: TriangleAlert },
};

interface NoticeProps {
  text: string;
  title?: string;
  tone?: keyof typeof TONES;
}

/** Aviso dentro de la pantalla. Los de peligro se leen en voz alta al aparecer. */
export function Notice({ text, title, tone = 'info' }: NoticeProps) {
  const { bg, text: color, Icon } = TONES[tone];
  return (
    <View
      accessible
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.box, { backgroundColor: bg }]}
    >
      <Icon aria-hidden size={20} color={color} />
      <View style={styles.texts}>
        {title && (
          <Text variant="label" color={color} style={styles.title}>
            {title}
          </Text>
        )}
        <Text variant="label" color={color}>
          {text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
  },
  texts: { flex: 1, gap: theme.spacing.xxs },
  title: { fontWeight: theme.typography.fontWeight.bold },
});
