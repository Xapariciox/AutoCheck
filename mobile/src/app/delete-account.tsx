import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { endpoints } from '../api/endpoints';
import { errorText } from '../api/errorText';
import { useVehicles } from '../api/hooks';
import {
  Button,
  Input,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  Section,
  Text,
} from '../components';
import { ExportButton } from '../features/profile/ExportButton';
import { goBack } from '../features/shell/goBack';
import { es } from '../i18n/es';
import { forgetVehicle } from '../store/localData';
import { useSession } from '../store/session';

const t = es.deleteAccount;

export default function DeleteAccountRoute() {
  const [word, setWord] = useState('');
  const vehicles = useVehicles();
  const signOut = useSession((state) => state.signOut);
  const remove = useMutation({
    mutationFn: async () => {
      await endpoints.me.remove(); // Primero el servidor: si falla, no se pierde nada del movil
      for (const { id } of vehicles.data ?? []) await forgetVehicle(id);
      await signOut();
    },
  });
  return (
    <Screen>
      <ScreenHeader title={t.title} onBack={goBack} />
      <Notice tone="danger" title={t.warning} text={t.warningText} />
      {/* Sin la lista de coches no se sabria que borrar de este movil */}
      <QueryGate queries={[vehicles]}>
        {() => (
          <>
            <Section title={t.before} description={es.profile.exportText}>
              <ExportButton vehicles={vehicles.data ?? []} />
            </Section>
            <Section title={t.what}>
              {t.effects.map((effect) => (
                <Text key={effect} variant="label">{`• ${effect}`}</Text>
              ))}
            </Section>
            <Input
              label={t.confirm}
              value={word}
              onChangeText={setWord}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {remove.isError && (
              <Notice tone="danger" text={errorText(remove.error)} />
            )}
            <Button
              title={t.action}
              variant="danger"
              disabled={word.trim().toUpperCase() !== t.word}
              isLoading={remove.isPending}
              onPress={() => remove.mutate()}
            />
            <Button
              title={es.engine.cancel}
              variant="outline"
              onPress={goBack}
            />
          </>
        )}
      </QueryGate>
    </Screen>
  );
}
