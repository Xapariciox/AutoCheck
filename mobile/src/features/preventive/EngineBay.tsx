import React from 'react';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import type { Powertrain } from '../../api/types';

/** Medidas del dibujo: los numeros se colocan con estas mismas unidades. */
export const BAY = { width: 360, height: 230 };

const INK = '#475569';
const PAINT = {
  body: '#CBD5E1',
  bay: '#E2E8F0',
  part: '#F8FAFC',
  dark: '#334155',
  glass: '#BAE6FD',
  coolant: '#F9A8D4',
  washer: '#60A5FA',
  oil: '#FACC15',
  brake: '#FDE68A',
  highVoltage: '#F97316',
};

/** Donde va cada pieza. AdBlue no esta: su boca suele ir junto a la del gasoil. */
export const BAY_POINTS: Record<
  Powertrain,
  Partial<Record<string, readonly [number, number]>>
> = {
  GASOLINE: {
    ENGINE_OIL: [152, 134],
    COOLANT: [290, 112],
    BRAKE_FLUID: [284, 66],
    WASHER_FLUID: [292, 164],
    AIR_FILTER: [70, 88],
    SPARK_PLUGS: [180, 94],
  },
  DIESEL: {
    ENGINE_OIL: [152, 134],
    COOLANT: [290, 112],
    BRAKE_FLUID: [284, 66],
    WASHER_FLUID: [292, 164],
    AIR_FILTER: [70, 88],
    FUEL_FILTER: [180, 92],
  },
  HYBRID: {
    ENGINE_OIL: [152, 134],
    COOLANT: [290, 112],
    INVERTER_COOLANT: [70, 172],
    BRAKE_FLUID: [284, 66],
    WASHER_FLUID: [292, 164],
    AIR_FILTER: [70, 88],
    SPARK_PLUGS: [180, 94],
  },
  ELECTRIC: {
    BATTERY_COOLANT: [290, 112],
    BRAKE_FLUID: [284, 66],
    WASHER_FLUID: [292, 164],
    CABIN_FILTER: [84, 62],
  },
};

/** Esquema visto de pie delante del coche, con el parabrisas arriba. Es orientativo. */
export function EngineBay({ powertrain }: { powertrain: Powertrain }) {
  const isElectric = powertrain === 'ELECTRIC';
  const isHybrid = powertrain === 'HYBRID';
  const isDiesel = powertrain === 'DIESEL';
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${BAY.width} ${BAY.height}`}
      fill="none"
    >
      <Path
        d="M26 34 Q180 -8 334 34 L354 178 Q352 222 180 226 Q8 222 6 178 Z"
        fill={PAINT.body}
        stroke={INK}
        strokeWidth={2}
      />
      <Path
        d="M40 30 Q180 -2 320 30 L314 42 Q180 14 46 42 Z"
        fill={PAINT.glass}
      />
      <Path
        d="M172 22 L96 32 M250 24 L180 22"
        stroke={PAINT.dark}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path
        d="M34 50 Q180 26 326 50 L338 176 Q180 208 22 176 Z"
        fill={PAINT.bay}
        stroke={INK}
        strokeWidth={1.5}
      />
      <Path
        d="M14 182 Q30 208 70 214 L66 196 Q36 192 14 182 Z M346 182 Q330 208 290 214 L294 196 Q324 192 346 182 Z"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth={1.5}
      />
      <Path
        d="M112 206 Q180 212 248 206 M116 213 Q180 219 244 213"
        stroke={INK}
        strokeWidth={2.5}
        strokeLinecap="round"
      />

      {isElectric ? (
        <G>
          <Path
            d="M160 158 Q160 176 148 188 M200 158 Q200 176 212 188"
            stroke={PAINT.highVoltage}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <Rect
            x={116}
            y={76}
            width={128}
            height={82}
            rx={12}
            fill={PAINT.part}
            stroke={INK}
            strokeWidth={2}
          />
          <Rect
            x={128}
            y={88}
            width={104}
            height={58}
            rx={6}
            stroke={INK}
            strokeWidth={1.2}
          />
          <Path
            d="M186 94 L166 120 H180 L174 140 L196 112 H182 Z"
            fill={PAINT.highVoltage}
          />
          <Rect
            x={46}
            y={52}
            width={76}
            height={20}
            rx={4}
            fill={PAINT.part}
            stroke={INK}
            strokeWidth={1.5}
          />
          <Path
            d="M56 54 V70 M66 54 V70 M76 54 V70 M92 54 V70 M102 54 V70 M112 54 V70"
            stroke={INK}
            strokeWidth={1.2}
          />
        </G>
      ) : (
        <G>
          <Path
            d="M100 88 Q112 88 122 98"
            stroke={PAINT.dark}
            strokeWidth={12}
          />
          <Rect
            x={40}
            y={64}
            width={62}
            height={48}
            rx={8}
            fill={PAINT.part}
            stroke={INK}
            strokeWidth={2}
          />
          <Path
            d="M50 70 V106 M58 70 V106 M82 70 V106 M90 70 V106"
            stroke={INK}
            strokeWidth={1.2}
          />
          <Rect
            x={116}
            y={68}
            width={128}
            height={90}
            rx={12}
            fill={PAINT.part}
            stroke={INK}
            strokeWidth={2}
          />
          {isDiesel ? (
            <G>
              <Rect
                x={164}
                y={74}
                width={32}
                height={36}
                rx={8}
                fill={PAINT.bay}
                stroke={INK}
                strokeWidth={2}
              />
              <Path
                d="M128 82 H156 M128 92 H156 M204 82 H232 M204 92 H232"
                stroke={INK}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </G>
          ) : (
            <G>
              <Rect
                x={128}
                y={82}
                width={104}
                height={24}
                rx={6}
                fill={PAINT.bay}
                stroke={INK}
                strokeWidth={1.2}
              />
              {[140, 162, 198, 220].map((x) => (
                <Circle key={x} cx={x} cy={94} r={6} fill={PAINT.dark} />
              ))}
            </G>
          )}
          <Circle
            cx={152}
            cy={134}
            r={15}
            fill={PAINT.oil}
            stroke={INK}
            strokeWidth={2}
          />
          <Line
            x1={214}
            y1={118}
            x2={214}
            y2={146}
            stroke={PAINT.oil}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Circle cx={214} cy={118} r={6} stroke={PAINT.oil} strokeWidth={4} />
        </G>
      )}

      {isHybrid ? (
        <G>
          <Path
            d="M96 134 Q108 134 118 142"
            stroke={PAINT.highVoltage}
            strokeWidth={6}
          />
          <Rect
            x={36}
            y={118}
            width={62}
            height={30}
            rx={6}
            fill={PAINT.part}
            stroke={INK}
            strokeWidth={2}
          />
          <Path
            d="M70 121 L60 135 H68 L65 145 L77 130 H69 Z"
            fill={PAINT.highVoltage}
          />
          <Rect
            x={46}
            y={156}
            width={48}
            height={28}
            rx={8}
            fill={PAINT.part}
            stroke={INK}
            strokeWidth={2}
          />
          <Path
            d="M48 172 H92 V176 Q92 182 86 182 H54 Q48 182 48 176 Z"
            fill={PAINT.coolant}
          />
        </G>
      ) : (
        <G>
          <Rect
            x={40}
            y={128}
            width={60}
            height={40}
            rx={5}
            fill={PAINT.dark}
          />
          <Path
            d="M50 138 H58 M54 134 V142 M82 138 H90"
            stroke="#FFFFFF"
            strokeWidth={2}
          />
        </G>
      )}

      <Rect
        x={264}
        y={54}
        width={40}
        height={24}
        rx={6}
        fill={PAINT.brake}
        stroke={INK}
        strokeWidth={2}
      />
      <Rect
        x={262}
        y={92}
        width={56}
        height={40}
        rx={10}
        fill={PAINT.part}
        stroke={INK}
        strokeWidth={2}
      />
      <Path
        d="M264 114 H316 V122 Q316 130 308 130 H272 Q264 130 264 122 Z"
        fill={PAINT.coolant}
      />
      <Circle
        cx={292}
        cy={164}
        r={18}
        fill={PAINT.washer}
        stroke={INK}
        strokeWidth={2}
      />
    </Svg>
  );
}
