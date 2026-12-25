/**
 * De donde salen los datos. Para conectar el back de verdad:
 *   EXPO_PUBLIC_API_MODE=real
 *   EXPO_PUBLIC_API_URL=http://<ip>:8080
 * No hay que tocar ninguna pantalla. Sin EXPO_PUBLIC_API_MODE=real responde el
 * simulador de src/api/mock y la app enseña siempre la franja "Datos simulados".
 */
const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

export const apiConfig = {
  isSimulated: process.env.EXPO_PUBLIC_API_MODE !== 'real',
  baseURL: `${baseUrl.replace(/\/+$/, '')}/api/v1`,
  timeoutMs: 10000,
};
