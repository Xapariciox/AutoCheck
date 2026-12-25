import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CloudCheck } from 'lucide-react-native';
import { codeText } from '../api/errorText';
import { useVehicles } from '../api/hooks';
import {
  Button,
  EmptyState,
  Notice,
  Screen,
  ScreenHeader,
  Section,
  Text,
} from '../components';
import { sendPending } from '../features/shell/useSync';
import { goBack } from '../features/shell/goBack';
import { es } from '../i18n/es';
import { recordTitle } from '../i18n/records';
import { useMyOutbox, useOutbox, type OutboxItem } from '../store/outbox';
import { formatDateTime } from '../utils/date';
import { formatKm } from '../utils/format';
import { PendingFix } from '../features/shell/PendingFix';

const t = es.outbox;

/** Lo guardado sin conexion: que falta por enviar y que ha rechazado el servidor. */
export default function PendingRoute() {
  const items = useMyOutbox();
  const isSending = useOutbox((state) => state.isSending);
  const client = useQueryClient();
  const { data: vehicles = [] } = useVehicles();

  const titleOf = (item: OutboxItem) =>
    item.kind === 'ODOMETER'
      ? `${t.reading} · ${formatKm(item.body.km)}`
      : recordTitle(item.body);

  return (
    <Screen>
      <ScreenHeader title={t.title} onBack={goBack} />
      {items.length === 0 ? (
        <EmptyState Icon={CloudCheck} title={t.emptyTitle} text={t.emptyText} />
      ) : (
        <>
          <Text variant="label">{t.intro}</Text>
          {items.map((item) => {
            const vehicle = vehicles.find(({ id }) => id === item.vehicleId);
            return (
              <Section
                key={item.key}
                title={titleOf(item)}
                description={[vehicle?.plate, formatDateTime(item.createdAt)]
                  .filter(Boolean)
                  .join(' · ')}
              >
                {item.errorCode ? (
                  <>
                    <Notice
                      tone="danger"
                      title={t.rejected}
                      text={codeText(item.errorCode)}
                    />
                    <PendingFix item={item} />
                  </>
                ) : (
                  <Notice tone="warning" text={t.waiting} />
                )}
              </Section>
            );
          })}
          {items.some((item) => !item.errorCode) && (
            <Button
              title={t.sendNow}
              isLoading={isSending}
              onPress={() => void sendPending(client)}
            />
          )}
        </>
      )}
    </Screen>
  );
}
