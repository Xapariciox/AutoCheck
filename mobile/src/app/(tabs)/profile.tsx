import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { endpoints } from '../../api/endpoints';
import { errorText } from '../../api/errorText';
import { useCurrentVehicle, useMe } from '../../api/hooks';
import {
  Button,
  ConfirmAction,
  EmptyState,
  Input,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  Section,
  StatusPill,
  Text,
} from '../../components';
import { ExportButton } from '../../features/profile/ExportButton';
import { VehicleOption } from '../../features/vehicle/VehicleOption';
import { es } from '../../i18n/es';
import {
  Bell,
  CarFront,
  FileText,
  HardDrive,
  type LucideIcon,
} from 'lucide-react-native';
import { useActiveVehicle } from '../../store/activeVehicle';
import { useAttachments } from '../../store/attachments';
import { useMyOutbox } from '../../store/outbox';
import { useSession } from '../../store/session';
import { theme } from '../../theme';

const t = es.profile;

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');

function Preference({
  Icon,
  title,
  text,
}: {
  Icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <View style={styles.preference}>
      <Icon aria-hidden size={22} color={theme.colors.primaryDark} />
      <View style={styles.texts}>
        <Text style={styles.name}>{title}</Text>
        <Text variant="label">{text}</Text>
      </View>
    </View>
  );
}

function Account() {
  const user = useMe();
  const setUser = useSession((state) => state.setUser);
  const pending = useMyOutbox().length;
  /** Nulo mientras no se esta editando. */
  const [name, setName] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: endpoints.me.update,
    onSuccess: (updated) => {
      setUser(updated);
      setName(null);
    },
  });
  if (!user) return null;
  return (
    <Section
      title={user.name}
      description={user.email}
      left={
        <View aria-hidden style={styles.avatar}>
          <Text
            allowFontScaling={false}
            variant="h2"
            color={theme.colors.textInverse}
          >
            {initials(user.name)}
          </Text>
        </View>
      }
    >
      {pending > 0 ? (
        <Button
          title={es.outbox.banner(pending)}
          variant="outline"
          onPress={() => router.push('/pending')}
        />
      ) : (
        <StatusPill label={t.synced} tone="success" />
      )}
      {name === null ? (
        <Button
          title={t.edit}
          variant="outline"
          onPress={() => setName(user.name)}
        />
      ) : (
        <>
          <Input
            label={t.name}
            value={name}
            onChangeText={setName}
            autoComplete="name"
            maxLength={80}
          />
          {save.isError && (
            <Notice tone="danger" text={errorText(save.error)} />
          )}
          <Button
            title={t.save}
            disabled={!name.trim()}
            isLoading={save.isPending}
            onPress={() => save.mutate({ name: name.trim() })}
          />
        </>
      )}
    </Section>
  );
}

function Garage() {
  const current = useCurrentVehicle();
  const setVehicleId = useActiveVehicle((state) => state.setVehicleId);
  const vehicles = current.data ?? [];
  const add = () => router.push('/add-vehicle');
  return (
    <QueryGate queries={[current]}>
      {() =>
        vehicles.length === 0 ? (
          <EmptyState
            Icon={CarFront}
            title={es.home.emptyTitle}
            text={es.home.emptyText}
            action={{ title: es.home.emptyAction, onPress: add }}
          />
        ) : (
          <Section title={`${t.vehicles} (${vehicles.length})`}>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={t.vehicles}
              style={styles.list}
            >
              {vehicles.map((vehicle) => (
                <VehicleOption
                  key={vehicle.id}
                  vehicle={vehicle}
                  selected={vehicle.id === current.vehicle?.id}
                  onPress={() => setVehicleId(vehicle.id)}
                />
              ))}
            </View>
            <Button
              title={t.docs}
              Icon={FileText}
              onPress={() => router.push('/vehicle-docs')}
            />
            <Button
              title={es.home.emptyAction}
              variant="outline"
              onPress={add}
            />
          </Section>
        )
      }
    </QueryGate>
  );
}

function Privacy() {
  const vehicles = useCurrentVehicle().data;
  return (
    <Section title={t.privacy} description={t.legalPending}>
      <Text variant="label">{t.exportText}</Text>
      <ExportButton vehicles={vehicles} />
      <Button
        title={t.remove}
        variant="outline"
        onPress={() => router.push('/delete-account')}
      />
    </Section>
  );
}

function SignOut() {
  const refreshToken = useSession((state) => state.tokens?.refreshToken);
  const signOut = useSession((state) => state.signOut);
  const pending = useMyOutbox().length;
  const leave = () => {
    // Se avisa al servidor, pero sin red tambien hay que poder salir
    if (refreshToken)
      endpoints.auth.logout(refreshToken).catch(() => undefined);
    void signOut();
  };
  return pending > 0 ? (
    <ConfirmAction
      title={es.common.signOut}
      text={t.signOutPending}
      confirmTitle={t.signOutAnyway}
      onConfirm={leave}
    />
  ) : (
    <Button title={es.common.signOut} variant="danger" onPress={leave} />
  );
}

export default function ProfileRoute() {
  const files = Object.values(useAttachments((state) => state.items));
  const bytes = files.reduce((total, { size }) => total + size, 0);
  return (
    <Screen edges={['top']}>
      <ScreenHeader title={t.title} />
      <Account />
      <Garage />
      <Section title={t.preferences}>
        <Preference Icon={Bell} title={t.reminders} text={t.remindersText} />
        <Preference
          Icon={HardDrive}
          title={t.storage}
          text={t.storageText(files.length, bytes)}
        />
      </Section>
      <Privacy />
      {__DEV__ && (
        <Button
          title="Ver componentes"
          variant="outline"
          onPress={() => router.push('/catalog')}
        />
      )}
      <SignOut />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: theme.spacing.sm },
  avatar: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.primaryDark,
  },
  preference: { flexDirection: 'row', gap: theme.spacing.md },
  texts: { flex: 1, gap: theme.spacing.xs },
  name: { fontWeight: theme.typography.fontWeight.bold },
});
