import React from 'react';
import { Stack } from 'expo-router';

// Si se entra por el enlace del correo, "volver" lleva al login
export const unstable_settings = { anchor: 'login' };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
