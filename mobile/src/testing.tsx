import { screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { mockSession } from './api/mock/data';
import { resetMock } from './api/mock/state';
import { useActiveVehicle } from './store/activeVehicle';
import { useAttachments } from './store/attachments';
import { useConnection } from './store/connection';
import { deviceFiles } from './store/deviceFiles';
import { useOutbox } from './store/outbox';
import { useSession } from './store/session';

/** Ayudas para los tests que abren la app entera contra el simulador. */
export const openApp = async (initialUrl: string, vehicleId = 'vehicle-1') => {
  useActiveVehicle.getState().setVehicleId(vehicleId);
  await renderRouter('./src/app', { initialUrl });
};

export const signInFresh = async () => {
  resetMock();
  useConnection.setState({ status: 'online' });
  await Promise.all(
    ['pendiente', 'adjuntos', 'ultimo-estado'].map(deviceFiles.remove)
  );
  useOutbox.setState({ items: [], isSending: false });
  useAttachments.setState({ items: {} });
  await useSession.getState().signIn(mockSession);
};

export const press = async (name: string | RegExp) =>
  userEvent.press(await screen.findByRole('button', { name }));
export const choose = async (name: string | RegExp) =>
  userEvent.press(await screen.findByRole('radio', { name }));
export const fill = async (label: string | RegExp, text: string) => {
  const input = await screen.findByLabelText(label);
  await userEvent.clear(input);
  await userEvent.type(input, text);
};
