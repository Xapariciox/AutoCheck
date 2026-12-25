import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { HealthItem, Powertrain, Status } from '../../api/types';
import {
  Card,
  ProgressBar,
  StatusPill,
  Text,
  type PillTone,
} from '../../components';
import { es } from '../../i18n/es';
import { dueText } from '../../i18n/health';
import { partName } from '../../i18n/parts';
import { theme } from '../../theme';
import { trafficLightByStatus } from '../../theme/status';

const t = es.plan;
export const statusTone: Record<Status, PillTone> = {
  OK: 'success',
  WARNING: 'warning',
  CRITICAL: 'danger',
  PENDING: 'neutral',
};

interface HealthItemCardProps {
  item: HealthItem;
  powertrain: Powertrain;
  onPress: () => void;
}

export function HealthItemCard({
  item,
  powertrain,
  onPress,
}: HealthItemCardProps) {
  const name = partName(item.code, powertrain);
  const percent =
    item.consumption === null ? null : Math.round(item.consumption * 100);
  const used = percent === null ? null : t.used(percent);
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={[name, t.pill[item.status], dueText(item), used]
        .filter(Boolean)
        .join('. ')}
      accessibilityHint={t.open}
      onPress={onPress}
    >
      <Card
        style={[
          styles.card,
          item.status === 'CRITICAL' && {
            borderColor: theme.colors.trafficLight.red.main,
          },
        ]}
      >
        <View style={styles.row}>
          <Text style={styles.name}>{name}</Text>
          <StatusPill
            label={t.pill[item.status]}
            tone={statusTone[item.status]}
          />
          <ChevronRight
            aria-hidden
            size={18}
            color={theme.colors.textPrimary}
          />
        </View>
        <Text
          variant="label"
          color={
            item.status === 'OK'
              ? undefined
              : trafficLightByStatus[item.status].text
          }
        >
          {dueText(item)}
        </Text>
        {percent !== null && (
          <View aria-hidden style={styles.row}>
            <View style={styles.bar}>
              <ProgressBar
                value={percent / 100}
                label={name}
                status={item.status}
              />
            </View>
            <Text variant="caption">{used}</Text>
          </View>
        )}
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  name: { flex: 1, fontWeight: theme.typography.fontWeight.bold },
  bar: { flex: 1 },
});
