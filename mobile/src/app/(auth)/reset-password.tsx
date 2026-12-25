import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useForm } from 'react-hook-form';
import { endpoints } from '../../api/endpoints';
import { applyApiError } from '../../api/errorText';
import { Button, FormInput, Notice, Screen } from '../../components';
import { AuthHeader } from '../../features/auth/AuthHeader';
import { PasswordRules } from '../../features/auth/PasswordRules';
import { resetSchema } from '../../features/auth/schemas';
import { es } from '../../i18n/es';
import { theme } from '../../theme';

const t = es.auth;

/** Se abre desde el enlace del correo: autocheck://reset-password?token=... */
export default function ResetPasswordRoute() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', repeat: '' },
  });

  const submit = handleSubmit(async ({ newPassword }) => {
    setFailure(null);
    try {
      await endpoints.auth.resetPassword({ token: token ?? '', newPassword });
      setDone(true);
    } catch (error) {
      setFailure(applyApiError(error, setError, ['newPassword']));
    }
  });

  if (done || !token) {
    return (
      <Screen>
        <AuthHeader title={t.resetTitle} subtitle={t.resetSubtitle} />
        <Notice
          tone={done ? 'success' : 'danger'}
          text={done ? t.resetDone : es.apiErrors.TOKEN_INVALID_OR_EXPIRED}
        />
        {done ? (
          <Button
            title={t.loginAction}
            onPress={() => router.replace('/login')}
          />
        ) : (
          <Button
            title={t.askNewLink}
            onPress={() => router.replace('/forgot-password')}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <AuthHeader title={t.resetTitle} subtitle={t.resetSubtitle} />
      {failure && <Notice tone="danger" text={failure} />}
      <View style={styles.group}>
        <FormInput
          control={control}
          name="newPassword"
          label={t.newPassword}
          Icon={Lock}
          secureTextEntry
          autoComplete="new-password"
        />
        <PasswordRules control={control} name="newPassword" />
      </View>
      <FormInput
        control={control}
        name="repeat"
        label={t.repeatPassword}
        Icon={Lock}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={() => void submit()}
      />
      <Button
        title={t.resetAction}
        isLoading={formState.isSubmitting}
        onPress={() => void submit()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ group: { gap: theme.spacing.xs } });
