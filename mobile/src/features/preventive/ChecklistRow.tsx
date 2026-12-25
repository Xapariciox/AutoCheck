import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  TriangleAlert,
} from 'lucide-react-native';
import type { StepResult } from '../../api/types';
import { Card, Text } from '../../components';
import type { Part } from '../../config/powertrainConfig';
import { es } from '../../i18n/es';
import { partHint } from '../../i18n/parts';
import { theme } from '../../theme';
import { resultColors } from './resultColors';

const t = es.checklist;
const { trafficLight } = theme.colors;

interface ChecklistRowProps {
  part: Part;
  name: string;
  /** Puesto en la lista: el mismo numero que lleva en el dibujo. */
  number?: number;
  result: StepResult | undefined;
  isOpen?: boolean;
  onToggleResult: () => void;
  onToggleOpen?: () => void;
  children?: React.ReactNode;
}

export function ChecklistRow({
  part,
  name,
  number,
  result,
  isOpen,
  onToggleResult,
  onToggleOpen,
  children,
}: ChecklistRowProps) {
  const look =
    result === 'OK'
      ? { ...trafficLight.green, label: t.ok, Icon: Check }
      : result === 'LOW'
        ? {
            ...trafficLight.yellow,
            label: part.refillable ? t.refill : t.low,
            Icon: TriangleAlert,
          }
        : { ...trafficLight.grey, label: t.unset, Icon: Circle };
  const Chevron = isOpen ? ChevronUp : ChevronDown;
  const badge = resultColors(result);
  const texts = (
    <>
      {number !== undefined && (
        <View
          aria-hidden
          style={[styles.number, { backgroundColor: badge.background }]}
        >
          <Text
            allowFontScaling={false}
            variant="caption"
            color={badge.text}
            style={styles.name}
          >
            {number}
          </Text>
        </View>
      )}
      <View style={styles.texts}>
        <Text
          variant="label"
          color={theme.colors.textPrimary}
          style={styles.name}
        >
          {name}
        </Text>
        <Text variant="caption">{partHint[part.code]}</Text>
      </View>
    </>
  );
  return (
    <Card style={[styles.card, isOpen && styles.open]}>
      <View style={styles.row}>
        {part.expandable ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${name}. ${isOpen ? t.closeForm : t.open}`}
            aria-expanded={isOpen}
            onPress={onToggleOpen}
            style={styles.main}
          >
            {texts}
            <Chevron aria-hidden size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.main}>{texts}</View>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${name}: ${look.label}`}
          accessibilityHint={t.toggleHint}
          onPress={onToggleResult}
          style={[
            styles.result,
            { backgroundColor: look.bg, borderColor: look.main },
          ]}
        >
          <look.Icon aria-hidden size={14} color={look.text} />
          <Text variant="caption" color={look.text} style={styles.name}>
            {look.label}
          </Text>
        </TouchableOpacity>
      </View>
      {isOpen && <View style={styles.form}>{children}</View>}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: theme.spacing.sm },
  open: { borderColor: theme.colors.primaryDark },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  main: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  number: {
    width: 26,
    height: 26,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: theme.spacing.xxs },
  name: { fontWeight: theme.typography.fontWeight.semibold },
  result: {
    minHeight: 44,
    minWidth: 104,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.radii.full,
  },
  form: { gap: theme.spacing.md, paddingTop: theme.spacing.md },
});
