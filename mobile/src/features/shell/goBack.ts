import { router } from 'expo-router';

/** Si la pantalla se abrio desde un enlace o un aviso no hay a donde volver: va a Inicio. */
export const goBack = () =>
  router.canGoBack() ? router.back() : router.replace('/');
export const goHome = () => router.dismissTo('/');
