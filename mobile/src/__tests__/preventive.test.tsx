import { screen, userEvent } from '@testing-library/react-native';
import { endpoints } from '../api/endpoints';
import { db } from '../api/mock/state';
import { powertrainConfig } from '../config/powertrainConfig';
import { BAY_POINTS } from '../features/preventive/EngineBay';
import { carPoints } from '../features/preventive/ZoneFigure';
import { partName } from '../i18n/parts';
import { choose, fill, openApp, press, signInFresh } from '../testing';

describe('inspección preventiva', () => {
  beforeEach(signInFresh);
  afterEach(() => jest.restoreAllMocks());

  it('las cuatro motorizaciones tienen los puntos de la guía', () => {
    const count = (engine: keyof typeof powertrainConfig) => {
      const { checklist } = powertrainConfig[engine];
      return [
        checklist.length,
        checklist.filter((part) => part.expandable).length,
      ];
    };
    expect(count('GASOLINE')).toEqual([13, 11]);
    expect(count('DIESEL')).toEqual([14, 12]);
    expect(count('HYBRID')).toEqual([15, 13]);
    expect(count('ELECTRIC')).toEqual([11, 8]);
  });

  it('cada pieza sale numerada en el dibujo de su zona', () => {
    const inCar = Object.keys(
      carPoints({
        ratio: 1,
        front: [0, 0],
        rear: [0, 0],
        headlight: [0, 0],
        windshield: [0, 0],
      })
    );
    for (const [engine, { checklist }] of Object.entries(powertrainConfig)) {
      const inBay = Object.keys(BAY_POINTS[engine as keyof typeof BAY_POINTS]);
      const missing = checklist
        .filter(
          ({ code, zone }) => !(zone === 'HOOD' ? inBay : inCar).includes(code)
        )
        .map(({ code }) => code);
      // El AdBlue se explica con una frase: no va bajo el capo
      expect(missing).toEqual(engine === 'DIESEL' ? ['ADBLUE'] : []);
    }
  });

  it('solo el refrigerante pregunta por el motor; caliente bloquea esa pieza y las demás siguen', async () => {
    const answer = jest.spyOn(endpoints.checklists, 'answer');
    await openApp('/preventive');
    await press('Aceite de motor y filtro: Sin revisar');
    expect(
      await screen.findByRole('button', {
        name: 'Aceite de motor y filtro: Correcto',
      })
    ).toBeTruthy();

    await press('Líquido refrigerante: Sin revisar');
    await choose(/No, o no estoy seguro/);
    await press('Continuar');
    expect(await screen.findByText(/No abras el tapón/)).toBeTruthy();
    expect(screen.getByText('Podrás abrirlo en 2 h')).toBeTruthy();
    await press('Esperar a que enfríe');

    expect(
      await screen.findByRole('button', {
        name: 'Líquido refrigerante: Sin revisar',
      })
    ).toBeTruthy();
    await press('Líquido de frenos: Sin revisar');
    expect(
      await screen.findByRole('button', { name: 'Líquido de frenos: Correcto' })
    ).toBeTruthy();
    expect(answer.mock.calls.map(([, code]) => code)).toEqual([
      'ENGINE_OIL',
      'BRAKE_FLUID',
    ]);
  });

  it('en frío lo abre a la primera', async () => {
    await openApp('/preventive');
    await press('Líquido refrigerante: Sin revisar');
    await choose('Sí, el motor está frío');
    await press('Continuar');
    expect(
      await screen.findByRole('button', {
        name: 'Líquido refrigerante: Correcto',
      })
    ).toBeTruthy();
  });

  it('"Soy mecánico" pasa solo tras dos confirmaciones y queda anotado', async () => {
    const unlock = jest.spyOn(endpoints.checklists, 'unlock');
    await openApp('/preventive');
    await press('Líquido refrigerante: Sin revisar');
    await choose(/No, o no estoy seguro/);
    await press('Continuar');
    expect(await screen.findByText('Podrás abrirlo en 2 h')).toBeTruthy();
    await userEvent.press(
      await screen.findByRole('link', { name: 'Soy mecánico' })
    );
    await press('Soy mecánico, continuar');
    expect(
      await screen.findByRole('button', { name: 'Continuar igualmente' })
    ).toBeDisabled();
    expect(unlock).toHaveBeenCalledTimes(1);
    await userEvent.press(
      screen.getByRole('checkbox', { name: /Entiendo el riesgo/ })
    );
    await press('Continuar igualmente');

    expect(
      await screen.findByRole('button', {
        name: 'Líquido refrigerante: Correcto',
      })
    ).toBeTruthy();
    expect(
      unlock.mock.calls.map(([, , check]) => check.mechanicOverride)
    ).toEqual([false, true]);
  });

  it('si lo hace el taller no pregunta por el motor', async () => {
    const unlock = jest.spyOn(endpoints.checklists, 'unlock');
    const answer = jest.spyOn(endpoints.checklists, 'answer');
    await openApp('/preventive');
    await press('Líquido refrigerante: Sin revisar');
    await press('Lo ha revisado el taller');
    expect(
      await screen.findByRole('button', {
        name: 'Líquido refrigerante: Correcto',
      })
    ).toBeTruthy();
    expect(unlock).not.toHaveBeenCalled();
    expect(answer.mock.calls[0][2]).toEqual({
      result: 'OK',
      origin: 'WORKSHOP',
    });
  });

  it('en el eléctrico el refrigerante no pregunta por el motor', async () => {
    db.statuses['vehicle-4'].needsOdometer = false;
    db.statuses['vehicle-4'].odometer = db.statuses['vehicle-1'].odometer;
    await openApp('/preventive', 'vehicle-4');
    await press('Refrigerante de la batería: Sin revisar');
    expect(
      await screen.findByRole('button', {
        name: 'Refrigerante de la batería: Correcto',
      })
    ).toBeTruthy();
  });

  it('exige todos los puntos; lo que está bajo sale en ámbar en el plan', async () => {
    await openApp('/preventive');
    await press('Finalizar y guardar diagnóstico');
    expect(
      await screen.findByText('Faltan 13 puntos por revisar.')
    ).toBeTruthy();

    for (const { code, coolant } of powertrainConfig.GASOLINE.checklist) {
      await press(`${partName(code)}: Sin revisar`);
      if (coolant) await press('Lo ha revisado el taller');
    }
    await press('Líquido lavaparabrisas: Correcto');
    await screen.findByRole('button', {
      name: 'Líquido lavaparabrisas: Rellenar',
    });
    await press('Finalizar y guardar diagnóstico');
    expect(await screen.findByText(/Hay 1 punto que revisar/)).toBeTruthy();
    expect(db.statuses['vehicle-1'].status).toBe('WARNING');

    await press('Ver Plan de Salud');
    expect(
      await screen.findByRole('button', {
        name: /Líquido lavaparabrisas\. Pronto/,
      })
    ).toBeTruthy();
  });

  it('apunta el cambio de una pieza desde su fila y la da por correcta', async () => {
    const add = jest.spyOn(endpoints.passport, 'add');
    await openApp('/preventive');
    await press('Bujías de encendido. Apuntar cambio');
    await fill('Coste (opcional)', '62,5');
    await press('Guardar cambio de pieza');

    expect(
      await screen.findByText('Cambio guardado en tu Historial.')
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Bujías de encendido: Correcto' })
    ).toBeTruthy();
    expect(add.mock.calls[0][1]).toMatchObject({
      costCents: 6250,
      items: [{ code: 'SPARK_PLUGS', action: 'REPLACE', quantity: null }],
      invoiceHash: null,
    });
  });

  it.each([
    ['CRITICAL', /aún tiene cambios pendientes/],
    ['PENDING', /Faltan datos/],
    ['OK', /Todo está correcto/],
  ] as const)(
    'todo bien a la vista y semáforo %s: el mensaje final no engaña',
    async (status, text) => {
      jest
        .spyOn(endpoints.checklists, 'complete')
        .mockResolvedValue({ status, recordId: null });
      await openApp('/preventive');
      const { checklist } = powertrainConfig.GASOLINE;
      for (const { code, coolant } of checklist) {
        await press(`${partName(code, 'GASOLINE')}: Sin revisar`);
        if (coolant) {
          await choose('Sí, el motor está frío');
          await press('Continuar');
        }
      }
      await press('Finalizar y guardar diagnóstico');
      expect(await screen.findByText(text)).toBeTruthy();
    }
  );
});
