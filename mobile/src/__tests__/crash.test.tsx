import { screen } from '@testing-library/react-native';
import { endpoints } from '../api/endpoints';
import { deviceFiles } from '../store/deviceFiles';
import { openApp, press, signInFresh } from '../testing';

describe('pantalla de error general', () => {
  afterEach(() => jest.restoreAllMocks());

  it('si una pantalla se rompe, lo dice y deja reintentar', async () => {
    await signInFresh();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    // Un dato imposible del servidor: la pantalla peta al pintarlo
    const status = jest
      .spyOn(endpoints.vehicles, 'status')
      .mockResolvedValue({ status: 'OK', deadlines: null } as never);
    await deviceFiles.write('ultimo-estado', { userId: 'otro', state: {} });
    await openApp('/');
    expect(await screen.findByText('Algo no ha ido bien')).toBeTruthy();

    expect(await deviceFiles.read('ultimo-estado', null)).toBeNull();
    status.mockRestore();
    await press('Reintentar');
    // Vuelve a pedir los datos: lo guardado que lo rompio se ha descartado
    expect(await screen.findByText('Todo en orden')).toBeTruthy();
  });
});
