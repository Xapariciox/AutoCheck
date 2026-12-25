import React, { useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import type { StepResult, Vehicle } from '../../api/types';
import { Card, Text } from '../../components';
import type { Part, Zone } from '../../config/powertrainConfig';
import { es } from '../../i18n/es';
import { partName } from '../../i18n/parts';
import { usePrivateVehicle, type Segment } from '../../store/privateVehicle';
import { theme } from '../../theme';
import { CAR_SOURCES } from '../vehicle/CarImage';
import { BAY, BAY_POINTS, EngineBay } from './EngineBay';
import { NumberedFigure, type Point } from './NumberedFigure';
import { resultColors } from './resultColors';
import { useEnginePhoto } from './useEnginePhoto';

type Points = Partial<Record<string, Point>>;

/** Sitios del dibujo del coche, en tanto por uno. El morro mira a la derecha. */
interface CarSpots {
  ratio: number;
  front: Point;
  rear: Point;
  headlight: Point;
  windshield: Point;
}
const CITY: CarSpots = {
  ratio: 900 / 314,
  front: [0.827, 0.776],
  rear: [0.173, 0.776],
  headlight: [0.93, 0.5],
  windshield: [0.72, 0.2],
};
const SPOTS: Record<Segment | 'GENERIC', CarSpots> = {
  COMPACT: CITY,
  CITY,
  GENERIC: {
    ratio: 900 / 292,
    front: [0.843, 0.78],
    rear: [0.208, 0.78],
    headlight: [0.93, 0.5],
    windshield: [0.71, 0.2],
  },
  SEDAN: {
    ratio: 900 / 270,
    front: [0.8125, 0.77],
    rear: [0.204, 0.77],
    headlight: [0.95, 0.5],
    windshield: [0.71, 0.2],
  },
  SUV: {
    ratio: 900 / 345,
    front: [0.827, 0.76],
    rear: [0.198, 0.76],
    headlight: [0.955, 0.44],
    windshield: [0.71, 0.16],
  },
};

export const carPoints = (spots: CarSpots): Points => ({
  TIRES: [spots.front[0] + 0.085, 0.94],
  BRAKE_PADS: spots.front,
  SHOCK_ABSORBERS: [spots.front[0], spots.front[1] - 0.36],
  AXLE_ROTATION: spots.rear,
  LIGHTS: spots.headlight,
  WIPERS: spots.windshield,
  CABIN_FILTER: [spots.windshield[0] - 0.05, 0.44],
  HV_BATTERY_VENT: [0.34, 0.5],
  LEGAL_KIT: [0.55, 0.56],
  CHARGE_PORT: [0.1, 0.42],
});

interface ZoneFigureProps {
  zone: Zone;
  vehicle: Vehicle;
  /** Todos los puntos de la inspeccion: el numero es su puesto en la lista. */
  parts: Part[];
  results: Partial<Record<string, StepResult>>;
}

/**
 * Dibujo de cada zona con los mismos numeros que la lista. Orienta, no es el plano del modelo.
 * Los lectores de pantalla se lo saltan: la lista de debajo dice lo mismo con palabras.
 */
export function ZoneFigure({ zone, vehicle, parts, results }: ZoneFigureProps) {
  const { segment } = usePrivateVehicle(vehicle.id);
  const [selected, setSelected] = useState<string | null>(null);
  const photo = useEnginePhoto(vehicle.id);
  const isHood = zone === 'HOOD';
  const hasPhoto = isHood && !!photo && Object.keys(photo.points).length > 0;
  const spots = SPOTS[segment ?? 'GENERIC'];
  const points: Points = hasPhoto
    ? photo.points
    : isHood
      ? BAY_POINTS[vehicle.powertrain]
      : carPoints(spots);
  const t = es.checklist.figure;
  const markers = parts.flatMap((part, index) => {
    const point = part.zone === zone ? points[part.code] : undefined;
    if (!point) return [];
    const { background, text } = resultColors(results[part.code]);
    return {
      code: part.code,
      number: index + 1,
      point:
        isHood && !hasPhoto
          ? ([point[0] / BAY.width, point[1] / BAY.height] as const)
          : point,
      background,
      color: text,
    };
  });

  return (
    <Card
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={styles.card}
    >
      <NumberedFigure
        ratio={
          hasPhoto ? photo.ratio : isHood ? BAY.width / BAY.height : spots.ratio
        }
        markers={markers}
        selected={selected}
        onSelect={setSelected}
      >
        {isHood && !hasPhoto ? (
          <EngineBay powertrain={vehicle.powertrain} />
        ) : (
          <Image
            source={
              hasPhoto ? { uri: photo.uri } : CAR_SOURCES[segment ?? 'GENERIC']
            }
            resizeMode="contain"
            style={styles.image}
          />
        )}
      </NumberedFigure>
      <Text
        variant="caption"
        color={selected ? theme.colors.textPrimary : undefined}
        style={styles.caption}
      >
        {selected
          ? `${parts.findIndex(({ code }) => code === selected) + 1} · ${partName(selected, vehicle.powertrain)}`
          : hasPhoto
            ? t.photo
            : isHood
              ? t.hood
              : t.car}
      </Text>
      {isHood && vehicle.powertrain === 'DIESEL' && (
        <Text variant="caption" style={styles.caption}>
          {t.adblue}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.sm, alignItems: 'center' },
  image: { width: '100%', height: '100%' },
  caption: { textAlign: 'center' },
});
