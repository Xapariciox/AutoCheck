import { act, screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { mockSession } from '../api/mock/data';
import { useSession } from '../store/session';

describe('navegación', () => {
  beforeEach(async () => {
    await useSession.getState().signOut();
  });

  it('sin sesión solo deja ver el acceso, aunque se pida otra pantalla', async () => {
    await renderRouter('./src/app', { initialUrl: '/history' });

    expect(
      await screen.findByRole('header', { name: 'Bienvenido de nuevo' })
    ).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Inicio' })).toBeNull();
  });

  it('entra, recorre las pestañas, abre el (+) y al salir vuelve al acceso', async () => {
    await useSession.getState().signIn(mockSession);
    await renderRouter('./src/app', { initialUrl: '/' });

    // Inicio lee el coche y el semaforo por la capa de API simulada
    expect(await screen.findByLabelText(/Matrícula 1234-BCD/)).toBeTruthy();
    expect(
      await screen.findByRole('button', { name: /Todo en orden/ })
    ).toBeTruthy();
    expect(screen.getByTestId('simulated-banner')).toBeTruthy();

    for (const tab of ['Historial', 'Pasaporte', 'Perfil']) {
      await userEvent.press(screen.getByRole('tab', { name: tab }));
      expect(
        await screen.findByRole('header', { name: new RegExp(tab, 'i') })
      ).toBeTruthy();
      expect(screen.getByRole('tab', { name: tab })).toBeSelected();
    }

    await userEvent.press(
      screen.getByRole('button', { name: 'Añadir vehículo' })
    );
    expect(
      await screen.findByRole('header', { name: 'Añadir vehículo' })
    ).toBeTruthy();
    await userEvent.press(screen.getByRole('button', { name: 'Volver' }));

    await userEvent.press(
      await screen.findByRole('button', { name: 'Cerrar sesión' })
    );
    expect(
      await screen.findByRole('header', { name: 'Bienvenido de nuevo' })
    ).toBeTruthy();
  });

  it('recupera la sesión guardada al volver a abrir la app', async () => {
    await useSession.getState().signIn(mockSession);
    await act(async () =>
      useSession.setState({ status: 'loading', tokens: null, user: null })
    );
    await renderRouter('./src/app', { initialUrl: '/' });

    expect(await screen.findByRole('tab', { name: 'Inicio' })).toBeTruthy();
    expect(useSession.getState().tokens?.accessToken).toBe('simulado-access');
  });
});
