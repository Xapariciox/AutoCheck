import React from 'react';
import { MapPinOff } from 'lucide-react-native';
import { EmptyState, Screen } from '../components';
import { goHome } from '../features/shell/goBack';
import { es } from '../i18n/es';

/** Un enlace viejo o mal escrito. Sin sesion, Inicio lleva a la pantalla de acceso. */
export default function NotFoundRoute() {
  return (
    <Screen>
      <EmptyState
        Icon={MapPinOff}
        title={es.notFound.title}
        text={es.notFound.text}
        action={{ title: es.notFound.home, onPress: goHome }}
      />
    </Screen>
  );
}
