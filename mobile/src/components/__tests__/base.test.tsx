import React, { useState } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Gauge } from 'lucide-react-native';
import { ActionTile } from '../ActionTile';
import { Button } from '../Button';
import { Input } from '../Input';
import { KmBar } from '../KmBar';
import { LicensePlateBadge } from '../LicensePlateBadge';
import { ProgressBar } from '../ProgressBar';
import { ScreenHeader } from '../ScreenHeader';
import { SegmentedToggle } from '../SegmentedToggle';

jest.setTimeout(30000);

describe('componentes base', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('Button: se anuncia como botón y cargando no se puede pulsar', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(
      <Button title="Guardar" onPress={onPress} />
    );
    await userEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(<Button title="Guardar" isLoading onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button).toBeDisabled();
    await userEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('Input: se encuentra por su etiqueta, enseña el error y respeta el onBlur del formulario', async () => {
    const onBlur = jest.fn();
    const onChangeText = jest.fn();
    await render(
      <Input
        label="Kilómetros"
        error="Demasiado bajo"
        suffix="km"
        onBlur={onBlur}
        onChangeText={onChangeText}
      />
    );
    await userEvent.type(screen.getByLabelText('Kilómetros'), '5');

    expect(onChangeText).toHaveBeenLastCalledWith('5');
    expect(onBlur).toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Demasiado bajo');
  });

  it('SegmentedToggle: marca solo la opción elegida', async () => {
    function Demo() {
      const [value, setValue] = useState<'A' | 'B'>('A');
      return (
        <SegmentedToggle
          label="Prueba"
          options={[
            { value: 'A', label: 'Propio' },
            { value: 'B', label: 'De terceros' },
          ]}
          value={value}
          onChange={setValue}
        />
      );
    }
    await render(<Demo />);
    await userEvent.press(screen.getByRole('radio', { name: 'De terceros' }));

    expect(screen.getByRole('radio', { name: 'De terceros' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Propio' })).not.toBeChecked();
  });

  it('ActionTile: con candado lo dice y no se puede abrir', async () => {
    const onPress = jest.fn();
    await render(
      <ActionTile
        title="Modo Viaje"
        subtitle="Bloqueado"
        Icon={Gauge}
        locked
        onPress={onPress}
      />
    );
    const tile = screen.getByRole('button', { name: /Modo Viaje/ });
    await userEvent.press(tile);

    expect(tile).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
    expect(
      screen.getByTestId('tile-lock', { includeHiddenElements: true })
    ).toBeTruthy();
  });

  it('ActionTile: con aviso lo anuncia, no solo pinta un punto', async () => {
    await render(
      <ActionTile
        title="Checklist"
        subtitle="1 fallo"
        Icon={Gauge}
        alert="danger"
        onPress={jest.fn()}
      />
    );
    expect(
      screen.getByRole('button', { name: /Necesita atención/ })
    ).toBeTruthy();
  });

  it('LicensePlateBadge: solo es botón si abre el selector', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(<LicensePlateBadge plate="1234-BCD" />);
    expect(screen.queryByRole('button')).toBeNull();

    await rerender(<LicensePlateBadge plate="1234-BCD" onPress={onPress} />);
    await userEvent.press(screen.getByRole('button', { name: /1234-BCD/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('KmBar: pone los miles y deja ajustar', async () => {
    const onAdjust = jest.fn();
    await render(<KmBar km={124500} dailyAverage={35} onAdjust={onAdjust} />);
    expect(
      screen.getByText('124.500\u00a0km (estimados) · +35\u00a0km/día')
    ).toBeTruthy();
    await userEvent.press(
      screen.getByRole('button', { name: 'Ajustar kilómetros' })
    );
    expect(onAdjust).toHaveBeenCalledTimes(1);
  });

  it('ProgressBar: un consumo por encima del 100 % se queda en 100', async () => {
    await render(
      <ProgressBar label="Desgaste" value={1.4} status="CRITICAL" />
    );
    expect(screen.getByLabelText('Desgaste')).toHaveAccessibilityValue({
      min: 0,
      max: 100,
      now: 100,
    });
  });

  it('ScreenHeader: la flecha solo sale si hay a dónde volver', async () => {
    const onBack = jest.fn();
    const { rerender } = await render(<ScreenHeader title="Historial" />);
    expect(screen.queryByRole('button', { name: 'Volver' })).toBeNull();

    await rerender(<ScreenHeader title="Historial" onBack={onBack} />);
    await userEvent.press(screen.getByRole('button', { name: 'Volver' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
