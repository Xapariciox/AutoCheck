import React from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import { Text } from '../../components';
import { theme } from '../../theme';

export type Point = readonly [number, number];

export interface Marker {
  code: string;
  number: number;
  /** En tanto por uno del ancho y del alto. */
  point: Point;
  background: string;
  color: string;
}

interface NumberedFigureProps extends ViewProps {
  ratio: number;
  markers: Marker[];
  selected?: string | null;
  /** Sin esto los numeros no se tocan y el dedo llega a lo que haya debajo. */
  onSelect?: (code: string) => void;
}

/** Un dibujo o una foto con numeros encima. */
export function NumberedFigure({
  ratio,
  markers,
  selected,
  onSelect,
  children,
  style,
  ...rest
}: NumberedFigureProps) {
  return (
    <View style={[styles.canvas, { aspectRatio: ratio }, style]} {...rest}>
      {children}
      {markers.map(({ code, number, point, background, color }) => (
        <Pressable
          key={code}
          hitSlop={8}
          pointerEvents={onSelect ? 'auto' : 'none'}
          onPress={() => onSelect?.(code)}
          style={[
            styles.marker,
            { left: `${point[0] * 100}%`, top: `${point[1] * 100}%` },
            { backgroundColor: background },
            selected === code && styles.selected,
          ]}
        >
          <Text
            allowFontScaling={false}
            variant="caption"
            color={color}
            style={styles.number}
          >
            {number}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const MARKER = 26;
const styles = StyleSheet.create({
  canvas: { width: '100%', maxWidth: 420 },
  marker: {
    position: 'absolute',
    width: MARKER,
    height: MARKER,
    marginLeft: -MARKER / 2,
    marginTop: -MARKER / 2,
    borderRadius: theme.radii.full,
    borderWidth: 2,
    borderColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { transform: [{ scale: 1.25 }] },
  number: { fontWeight: theme.typography.fontWeight.bold },
});
