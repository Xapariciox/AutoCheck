import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import QRCode from 'react-native-qrcode-svg';
import { apiConfig } from '../api/config';
import { endpoints } from '../api/endpoints';
import { newIdempotencyKey } from '../api/idempotency';
import type { Vehicle } from '../api/types';
import {
  Button,
  Fact,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  Section,
  Text,
} from '../components';
import { reportHtml } from '../features/passport/reportHtml';
import { goBack } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { es } from '../i18n/es';
import { usePrivateVehicle } from '../store/privateVehicle';
import { theme } from '../theme';
import { formatDate } from '../utils/date';

const t = es.passport;

interface QrRef {
  toDataURL?: (callback: (base64: string) => void) => void;
}
/** El QR se dibuja en pantalla y de ahi se saca la imagen para el PDF. */
const qrImage = (qr: QrRef | null) =>
  new Promise<string | null>((resolve, reject) => {
    if (!qr?.toDataURL) return resolve(null);
    // Si el dibujo no contesta, mejor un aviso que un boton girando para siempre
    setTimeout(() => reject(new Error('QR')), 5000);
    qr.toDataURL((base64) => resolve(base64.replace(/\s/g, '')));
  });

function Report({ vehicle, km }: { vehicle: Vehicle; km: number }) {
  const [key] = useState(newIdempotencyKey);
  const { vin } = usePrivateVehicle(vehicle.id);
  const qr = useRef<QrRef | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>(
    'idle'
  );
  const query = useQuery({
    queryKey: ['report', key],
    queryFn: () => endpoints.passport.report(vehicle.id, key),
    staleTime: Infinity,
    gcTime: 0,
  });

  const share = async () => {
    if (!query.data) return;
    setState('busy');
    try {
      const html = reportHtml({
        report: query.data,
        vin,
        km,
        qr: await qrImage(qr.current),
        isSimulated: apiConfig.isSimulated,
      });
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
        });
      }
      setState('done');
    } catch {
      setState('error');
    }
  };

  return (
    <QueryGate queries={[query]}>
      {() =>
        query.data && (
          <>
            <Text variant="label">{t.pdfIntro}</Text>
            <Section title={t.pdfTitle}>
              <Fact label={t.number} value={query.data.reportId} />
              <Fact label={t.issued} value={formatDate(query.data.issuedAt)} />
              <Fact label={es.plate.label} value={vehicle.plate} />
              <Fact
                label={t.records}
                value={String(query.data.records.length)}
              />
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={t.qr}
                style={styles.qr}
              >
                <QRCode
                  value={query.data.verifyUrl}
                  size={140}
                  getRef={(ref: QrRef | null) => {
                    qr.current = ref;
                  }}
                />
              </View>
            </Section>
            <Notice text={t.pdfPrivacy} />
            {state === 'done' && <Notice tone="success" text={t.created} />}
            {state === 'error' && <Notice tone="danger" text={t.createError} />}
            <Button
              title={t.create}
              isLoading={state === 'busy'}
              onPress={() => void share()}
            />
          </>
        )
      }
    </QueryGate>
  );
}

export default function PassportPdfRoute() {
  return (
    <Screen>
      <ScreenHeader title={es.screens.passportPdf} onBack={goBack} />
      <VehicleGate>
        {(vehicle, status) => (
          <Report
            key={vehicle.id}
            vehicle={vehicle}
            km={status.odometer?.km ?? 0}
          />
        )}
      </VehicleGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  qr: {
    alignSelf: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.surface,
  },
});
