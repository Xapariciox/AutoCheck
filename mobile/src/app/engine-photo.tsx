import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, Image as ImageIcon, Trash2 } from 'lucide-react-native';
import type { Vehicle } from '../api/types';
import {
  Button,
  Card,
  ChipGroup,
  Notice,
  Screen,
  ScreenHeader,
  Text,
} from '../components';
import { powertrainConfig } from '../config/powertrainConfig';
import { BAY, BAY_POINTS, EngineBay } from '../features/preventive/EngineBay';
import {
  NumberedFigure,
  type Point,
} from '../features/preventive/NumberedFigure';
import { useEnginePhoto } from '../features/preventive/useEnginePhoto';
import { useReleaseAttachment } from '../features/records/useReleaseAttachment';
import { goBack } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { es } from '../i18n/es';
import { partLook, partName } from '../i18n/parts';
import {
  CameraDeniedError,
  useAttachments,
  type AttachmentSource,
} from '../store/attachments';
import {
  privateVehicleKey,
  privateVehicles,
  usePrivateVehicle,
  type PrivateVehicle,
} from '../store/privateVehicle';
import { theme } from '../theme';

const t = es.checklist.photo;
const round = (value: number) =>
  Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000;

/** Cada cambio se guarda al momento: salir a medias no pierde nada. */
function EnginePhoto({ vehicle }: { vehicle: Vehicle }) {
  const client = useQueryClient();
  const data = usePrivateVehicle(vehicle.id);
  const photo = useEnginePhoto(vehicle.id);
  const attach = useAttachments((state) => state.attach);
  const release = useReleaseAttachment(vehicle.id);
  const { checklist } = powertrainConfig[vehicle.powertrain];
  // Los mismos numeros que en la inspeccion. Lo que no va bajo el capo no se pregunta
  const parts = checklist
    .map(({ code }, index) => ({ code, number: index + 1 }))
    .filter(({ code }) => BAY_POINTS[vehicle.powertrain][code]);
  const points = data.enginePoints;
  const [selected, setSelected] = useState(
    () => parts.find(({ code }) => !points[code])?.code ?? parts[0].code
  );
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [failure, setFailure] = useState<string | null>(null);

  const save = async (change: Partial<PrivateVehicle>) => {
    const next = { ...data, ...change };
    client.setQueryData(privateVehicleKey(vehicle.id), next);
    await privateVehicles.write(vehicle.id, next);
  };
  const replacePhoto = async (hash: string | null) => {
    const old = data.engineFile;
    if (old === hash) return;
    await save({ engineFile: hash, enginePoints: {} });
    setSelected(parts[0].code);
    if (old) await release(old, 'engineFile');
  };
  const choose = async (source: AttachmentSource) => {
    setFailure(null);
    try {
      const item = await attach(vehicle.id, source);
      if (item) await replacePhoto(item.hash);
    } catch (error) {
      setFailure(
        error instanceof CameraDeniedError ? es.records.cameraDenied : t.failed
      );
    }
  };
  const place = (point: Point) => {
    const next = { ...points, [selected]: point };
    void save({ enginePoints: next });
    const missing = parts.find(({ code }) => !next[code]);
    if (missing) setSelected(missing.code);
  };
  const unplace = () => {
    const next = { ...points };
    delete next[selected];
    void save({ enginePoints: next });
  };

  const sources = (
    <>
      <Button
        title={t.camera}
        Icon={Camera}
        variant={photo ? 'outline' : 'primary'}
        onPress={() => void choose('CAMERA')}
      />
      <Button
        title={t.gallery}
        Icon={ImageIcon}
        variant="outline"
        onPress={() => void choose('GALLERY')}
      />
      {failure && <Notice tone="danger" text={failure} />}
    </>
  );
  if (!photo) {
    return (
      <>
        <Text variant="body">{t.intro}</Text>
        <Text variant="label">{t.tip}</Text>
        <Text variant="label">{t.optional}</Text>
        {sources}
        <Text variant="caption">{t.private}</Text>
      </>
    );
  }

  const [x, y] = BAY_POINTS[vehicle.powertrain][selected] ?? [0, 0];
  const placed = parts.filter(({ code }) => points[code]);
  return (
    <>
      <ChipGroup
        label={t.choose}
        value={selected}
        onChange={setSelected}
        options={parts.map(({ code, number }) => ({
          value: code,
          label: `${number} · ${partName(code, vehicle.powertrain)}`,
        }))}
      />
      <Card style={styles.look}>
        <NumberedFigure
          aria-hidden
          ratio={BAY.width / BAY.height}
          markers={[
            {
              code: selected,
              number: parts.find(({ code }) => code === selected)?.number ?? 0,
              point: [x / BAY.width, y / BAY.height],
              background: theme.colors.primaryDark,
              color: theme.colors.textInverse,
            },
          ]}
          style={styles.miniature}
        >
          <EngineBay powertrain={vehicle.powertrain} />
        </NumberedFigure>
        <View style={styles.lookText}>
          <Text variant="label" color={theme.colors.textPrimary}>
            {t.lookTitle}
          </Text>
          <Text variant="caption">{partLook[selected]}</Text>
        </View>
      </Card>
      <NumberedFigure
        ratio={photo.ratio}
        selected={selected}
        markers={placed.map(({ code, number }) => ({
          code,
          number,
          point: points[code] as Point,
          background:
            code === selected
              ? theme.colors.primaryDark
              : theme.colors.secondary,
          color: theme.colors.textInverse,
        }))}
        style={styles.photo}
      >
        <Pressable
          accessibilityLabel={t.photoLabel}
          onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}
          onPress={({ nativeEvent }) => {
            if (size.width && size.height)
              place([
                round(nativeEvent.locationX / size.width),
                round(nativeEvent.locationY / size.height),
              ]);
          }}
          style={styles.fill}
        >
          <Image
            source={{ uri: photo.uri }}
            resizeMode="contain"
            style={styles.fill}
          />
        </Pressable>
      </NumberedFigure>
      <Text variant="label" aria-live="polite">
        {t.placed(placed.length, parts.length)}
      </Text>
      <Text variant="caption">{t.unsure}</Text>
      {points[selected] && (
        <Button title={t.unplace} variant="outline" onPress={unplace} />
      )}
      <Button title={t.done} onPress={goBack} />
      <Text variant="label" accessibilityRole="header">
        {t.change}
      </Text>
      {sources}
      <Button
        title={t.remove}
        Icon={Trash2}
        variant="outline"
        onPress={() => void replacePhoto(null)}
      />
      <Text variant="caption">{t.private}</Text>
    </>
  );
}

export default function EnginePhotoRoute() {
  return (
    <Screen>
      <ScreenHeader title={t.title} onBack={goBack} />
      <VehicleGate>
        {(vehicle) => <EnginePhoto key={vehicle.id} vehicle={vehicle} />}
      </VehicleGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { alignSelf: 'center' },
  look: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.sm,
  },
  miniature: { flex: 1 },
  lookText: { flex: 1, gap: theme.spacing.xxs },
  fill: { width: '100%', height: '100%' },
});
