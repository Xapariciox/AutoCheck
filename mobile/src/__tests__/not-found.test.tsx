import { screen } from '@testing-library/react-native';
import appConfig from '../../app.json';
import { useSession } from '../store/session';
import { openApp, press, signInFresh } from '../testing';

describe('ruta que no existe', () => {
  beforeEach(signInFresh);

  it('lo dice en español y lleva a Inicio', async () => {
    await openApp('/no-existe/123');
    expect(await screen.findByText('Esta pantalla no existe')).toBeTruthy();
    expect(screen.queryByText(/sitemap|unmatched/i)).toBeNull();
    await press('Ir a Inicio');
    expect(await screen.findByText(/Hola, Carlos/)).toBeTruthy();
  });

  it('sin sesión, Inicio lleva a la pantalla de acceso', async () => {
    await useSession.getState().signOut();
    await openApp('/no-existe');
    await press('Ir a Inicio');
    expect(
      await screen.findByRole('button', { name: 'Iniciar sesión' })
    ).toBeTruthy();
  });

  it('el mapa de rutas de Expo está quitado', () => {
    expect(appConfig.expo.plugins).toContainEqual([
      'expo-router',
      { sitemap: false },
    ]);
  });
});
