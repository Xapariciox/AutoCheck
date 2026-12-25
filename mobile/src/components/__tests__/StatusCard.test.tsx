/**
 * ==============================================================================
 * PRUEBAS UNITARIAS DEL COMPONENTE: <StatusCard /> (Semaforo) [T-24]
 * ==============================================================================
 *
 * ¿QUE HAGO EN ESTE ARCHIVO?
 * Compruebo que cada uno de los 4 estados se entiende sin depender del color y
 * que la tarjeta solo se comporta como boton cuando le paso una accion.
 *
 * CASOS QUE CUBRO:
 * - Los 4 estados: titulo, subtitulo, icono y texto para el lector de pantalla.
 * - El rojo se distingue del amarillo por la forma (triangulo), no solo por el color.
 * - Titulo propio en lugar del titulo por defecto.
 * - Con onPress: es un boton, muestra la flecha y ejecuta la accion.
 * - Sin onPress: no es un boton y no muestra la flecha.
 *
 * ==============================================================================
 */

import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { Status } from '../../api/types';
import { Text } from '../Text';
import { StatusCard } from '../StatusCard';

const CASOS: {
  status: Status;
  title: string;
  spoken: string;
}[] = [
  {
    status: 'PENDING',
    title: 'Calibración inicial requerida',
    spoken: 'Semáforo: Sin calibrar',
  },
  {
    status: 'OK',
    title: 'Todo en orden',
    spoken: 'Semáforo: Al día',
  },
  {
    status: 'WARNING',
    title: 'Estado Preventivo · Atención',
    spoken: 'Semáforo: Atención Próxima',
  },
  {
    status: 'CRITICAL',
    title: 'VISITA A UN PROFESIONAL',
    spoken: 'Semáforo: ESTADO ROJO',
  },
];

// La primera pulsacion carga modulos de React Native en frio y puede pasar de los 5 s por defecto
// (sin cache o midiendo cobertura, como en el CI). Las siguientes tardan milisegundos.
jest.setTimeout(30000);

// El icono y la flecha estan ocultos al lector de pantalla: aqui pido buscarlos igualmente
const OCULTO = { includeHiddenElements: true };

describe('<StatusCard />', () => {
  // Reloj simulado: userEvent espera como un dedo real y asi el test no depende de lo rapido que vaya el PC
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each(CASOS)(
    'estado $status: muestra su título, subtítulo e icono y lo anuncia al lector de pantalla',
    async ({ status, title, spoken }) => {
      await render(
        <StatusCard status={status} subtitle="Detalle del estado" />
      );

      expect(screen.getByText(title)).toBeTruthy();
      expect(screen.getByText('Detalle del estado')).toBeTruthy();
      expect(screen.getByTestId(`status-icon-${status}`, OCULTO)).toBeTruthy();
      expect(
        screen.getByLabelText(`${spoken}. ${title}. Detalle del estado`)
      ).toBeTruthy();
    }
  );

  it('solo el rojo lleva el aviso "Semáforo: ESTADO ROJO"', async () => {
    const { rerender } = await render(
      <StatusCard status="CRITICAL" subtitle="Detalle" />
    );
    expect(screen.getByText('Semáforo: ESTADO ROJO')).toBeTruthy();

    await rerender(<StatusCard status="WARNING" subtitle="Detalle" />);
    expect(screen.queryByText('Semáforo: ESTADO ROJO')).toBeNull();
  });

  it('usa el título propio si se lo paso', async () => {
    await render(
      <StatusCard
        status="PENDING"
        title="Revisión Inicial Pendiente"
        subtitle="Detalle"
      />
    );

    expect(screen.getByText('Revisión Inicial Pendiente')).toBeTruthy();
    expect(screen.queryByText('Calibración inicial requerida')).toBeNull();
  });

  it('con onPress es un botón con flecha y ejecuta la acción', async () => {
    const onPressMock = jest.fn();
    await render(
      <StatusCard status="OK" subtitle="Detalle" onPress={onPressMock} />
    );

    expect(screen.getByTestId('status-chevron', OCULTO)).toBeTruthy();
    // Uso userEvent y no fireEvent: fireEvent llama al onPress de la prop aunque el boton
    // interno no lo tenga conectado, y el test pasaria con el boton roto
    await userEvent.press(
      screen.getByRole('button', { name: /Todo en orden/ })
    );

    expect(onPressMock).toHaveBeenCalledTimes(1);
  });

  it('sin onPress no es un botón ni muestra la flecha', async () => {
    await render(<StatusCard status="OK" subtitle="Detalle" />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByTestId('status-chevron', OCULTO)).toBeNull();
  });

  it('con etiqueta a la derecha, la enseña en lugar de la flecha', async () => {
    await render(
      <StatusCard
        status="OK"
        subtitle="Detalle"
        onPress={jest.fn()}
        right={<Text>Apto</Text>}
      />
    );

    expect(screen.getByText('Apto')).toBeTruthy();
    expect(screen.queryByTestId('status-chevron', OCULTO)).toBeNull();
  });
});
