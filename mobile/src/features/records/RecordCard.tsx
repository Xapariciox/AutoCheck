import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ChevronRight, FileText } from 'lucide-react-native';
import type { Powertrain, ServiceRecord } from '../../api/types';
import { Card, StatusPill, Text } from '../../components';
import { es } from '../../i18n/es';
import { recordTitle } from '../../i18n/records';
import { theme } from '../../theme';
import { formatDate } from '../../utils/date';
import { formatKm } from '../../utils/format';

const t = es.records;

type Shown = Pick<
  ServiceRecord,
  | 'kind'
  | 'items'
  | 'date'
  | 'km'
  | 'origin'
  | 'costCents'
  | 'workshop'
  | 'invoiceHash'
>;

interface RecordCardProps {
  record: Shown;
  powertrain: Powertrain;
  state?: 'corrected' | 'pending' | 'rejected';
  onPress?: () => void;
}

export function RecordCard({
  record,
  powertrain,
  state,
  onPress,
}: RecordCardProps) {
  const title = recordTitle(record, powertrain);
  const details = [
    record.kind !== 'TRIP_CERTIFICATE' &&
      (record.workshop ?? t.originName[record.origin]),
    record.costCents !== null && t.euros(record.costCents),
  ].filter(Boolean);
  const card = (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <Text variant="caption" color={theme.colors.textPrimary}>
          <Text
            mono
            variant="caption"
            color={theme.colors.textPrimary}
            style={styles.bold}
          >
            {formatKm(record.km)}
          </Text>
          {` · ${formatDate(record.date)}`}
        </Text>
        <Text style={[styles.bold, state === 'corrected' && styles.corrected]}>
          {title}
        </Text>
        {details.length > 0 && (
          <Text variant="label">{details.join(' · ')}</Text>
        )}
        {record.invoiceHash && (
          <View style={styles.invoice}>
            <FileText
              aria-hidden
              size={14}
              color={theme.colors.textSecondary}
            />
            <Text variant="caption">{t.withInvoice}</Text>
          </View>
        )}
        {state && (
          <StatusPill
            label={t[state]}
            tone={
              state === 'rejected'
                ? 'danger'
                : state === 'pending'
                  ? 'warning'
                  : 'neutral'
            }
          />
        )}
      </View>
      {onPress && (
        <ChevronRight aria-hidden size={20} color={theme.colors.textPrimary} />
      )}
    </Card>
  );
  return onPress ? (
    <TouchableOpacity accessibilityRole="button" onPress={onPress}>
      {card}
    </TouchableOpacity>
  ) : (
    card
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  texts: { flex: 1, gap: theme.spacing.xs },
  bold: { fontWeight: theme.typography.fontWeight.bold },
  corrected: {
    textDecorationLine: 'line-through',
    color: theme.colors.textSecondary,
  },
  invoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
