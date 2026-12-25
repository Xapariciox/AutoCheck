import React from 'react';
import { Image, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { usePassport } from '../../api/hooks';
import type { ServiceRecord, Vehicle } from '../../api/types';
import {
  Button,
  Fact,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  Section,
  Text,
} from '../../components';
import { goBack } from '../../features/shell/goBack';
import { VehicleGate } from '../../features/shell/VehicleGate';
import { es } from '../../i18n/es';
import { recordTitle } from '../../i18n/records';
import {
  fileOf,
  openAttachment,
  useAttachments,
} from '../../store/attachments';
import { theme } from '../../theme';
import { formatDate } from '../../utils/date';
import { formatKm } from '../../utils/format';

const t = es.records;

function Detail({
  record,
  vehicle,
}: {
  record: ServiceRecord;
  vehicle: Vehicle;
}) {
  const invoice = useAttachments((state) =>
    record.invoiceHash ? state.items[record.invoiceHash] : undefined
  );
  const linked = record.voidedByRecordId ?? record.voidedRecordId;
  return (
    <>
      {linked && (
        <>
          <Notice
            tone={record.voidedByRecordId ? 'warning' : 'info'}
            text={record.voidedByRecordId ? t.correctedBy : t.corrects}
          />
          <Button
            title={t.seeOther}
            variant="outline"
            onPress={() =>
              router.push({
                pathname: '/maintenance/[id]',
                params: { id: linked },
              })
            }
          />
        </>
      )}
      <Section title={recordTitle(record, vehicle.powertrain)}>
        <Fact label="Fecha" value={formatDate(record.date)} />
        <Fact label={t.km} value={formatKm(record.km)} />
        <Fact label="Origen" value={t.originName[record.origin]} />
        {record.workshop && <Fact label="Taller" value={record.workshop} />}
        {record.costCents !== null && (
          <Fact label="Importe" value={t.euros(record.costCents)} />
        )}
        {record.notes && <Fact label="Nota" value={record.notes} />}
      </Section>
      {record.kind !== 'TRIP_CERTIFICATE' && (
        <Section title="Factura">
          <Text variant="label">
            {invoice
              ? invoice.name
              : record.invoiceHash
                ? t.invoiceElsewhere
                : t.noInvoice}
          </Text>
          {invoice && (
            <>
              {invoice.mimeType.startsWith('image/') && (
                <Image
                  source={{ uri: fileOf(invoice).uri }}
                  accessibilityLabel={invoice.name}
                  resizeMode="contain"
                  style={styles.image}
                />
              )}
              <Button
                title={t.openFile}
                variant="outline"
                onPress={() => void openAttachment(invoice)}
              />
            </>
          )}
        </Section>
      )}
      <Notice tone="success" title={t.included} text={t.includedText} />
      {record.kind !== 'TRIP_CERTIFICATE' && !record.voidedByRecordId && (
        <Button
          title={t.correct}
          variant="outline"
          onPress={() =>
            router.push({
              pathname: '/add-maintenance',
              params: { correct: record.id },
            })
          }
        />
      )}
    </>
  );
}

function DetailLoader({ id, vehicle }: { id: string; vehicle: Vehicle }) {
  const passport = usePassport(vehicle.id);
  const record = passport.data?.find((item) => item.id === id);
  return (
    <QueryGate queries={[passport]}>
      {() =>
        record ? (
          <Detail record={record} vehicle={vehicle} />
        ) : (
          <Notice tone="warning" text={t.notFound} />
        )
      }
    </QueryGate>
  );
}

export default function MaintenanceDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Screen>
      <ScreenHeader title={t.detail} onBack={goBack} />
      <VehicleGate>
        {(vehicle) => <DetailLoader id={id} vehicle={vehicle} />}
      </VehicleGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 260,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.surfaceAlt,
  },
});
