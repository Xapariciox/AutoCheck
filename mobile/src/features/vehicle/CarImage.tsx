import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../../components';
import { es } from '../../i18n/es';
import { usePrivateVehicle, type Segment } from '../../store/privateVehicle';
import { theme } from '../../theme';
import { brandLogo } from './brandLogos';

export const CAR_SOURCES: Record<Segment | 'GENERIC', number> = {
  COMPACT: require('../../../assets/vehicles/compact.webp'),
  SEDAN: require('../../../assets/vehicles/sedan.webp'),
  SUV: require('../../../assets/vehicles/suv.webp'),
  CITY: require('../../../assets/vehicles/compact.webp'),
  GENERIC: require('../../../assets/vehicles/generic.webp'),
};

/** El dibujo depende de la carroceria elegida al darlo de alta. Sin ella, una silueta. */
export function CarImage({
  vehicleId,
  brand,
  small = false,
}: {
  vehicleId: string;
  /** Pone su logo en la puerta o, si no lo tenemos, su nombre. */
  brand?: string;
  small?: boolean;
}) {
  const { segment } = usePrivateVehicle(vehicleId);
  const image = (
    <Image
      source={CAR_SOURCES[segment ?? 'GENERIC']}
      accessibilityLabel={es.home.carImage}
      resizeMode="contain"
      style={small ? styles.small : styles.large}
    />
  );
  if (!brand) return image;
  const logo = brandLogo(brand);
  return (
    <View>
      {image}
      <View aria-hidden pointerEvents="none" style={styles.door}>
        {logo ? (
          <Svg testID="brand-logo" width={32} height={32} viewBox="0 0 24 24">
            <Path d={logo} fill={theme.colors.border} />
          </Svg>
        ) : (
          <Text allowFontScaling={false} numberOfLines={1} style={styles.brand}>
            {brand}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  large: { width: '100%', height: 120 },
  small: { width: 96, height: 48 },
  door: {
    position: 'absolute',
    top: '50%',
    bottom: '16%',
    left: '30%',
    right: '30%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    fontSize: 13,
    lineHeight: 17,
    letterSpacing: 1.5,
    color: theme.colors.trafficLight.grey.main,
    fontWeight: theme.typography.fontWeight.semibold,
  },
});
