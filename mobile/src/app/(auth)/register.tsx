import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Lock, Mail, User } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { endpoints } from '../../api/endpoints';
import { applyApiError } from '../../api/errorText';
import {
  Button,
  Checkbox,
  FormInput,
  Notice,
  Screen,
  ScreenHeader,
  TextLink,
} from '../../components';
import { PasswordRules } from '../../features/auth/PasswordRules';
import { registerSchema } from '../../features/auth/schemas';
import { es } from '../../i18n/es';
import { useSession } from '../../store/session';
import { theme } from '../../theme';

const t = es.auth;

export default function RegisterRoute() {
  const signIn = useSession((state) => state.signIn);
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', gdprConsent: false },
  });

  const submit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      await signIn(await endpoints.auth.register(values));
    } catch (error) {
      setFailure(applyApiError(error, setError, ['name', 'email', 'password']));
    }
  });

  return (
    <Screen>
      <ScreenHeader
        title={t.registerTitle}
        subtitle={t.registerSubtitle}
        onBack={() => router.replace('/login')}
      />
      {failure && <Notice tone="danger" text={failure} />}
      <FormInput
        control={control}
        name="name"
        label={t.name}
        placeholder={t.nameExample}
        Icon={User}
        autoComplete="name"
      />
      <FormInput
        control={control}
        name="email"
        label={t.email}
        placeholder={t.emailExample}
        Icon={Mail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <View style={styles.group}>
        <FormInput
          control={control}
          name="password"
          label={t.password}
          Icon={Lock}
          secureTextEntry
          autoComplete="new-password"
        />
        <PasswordRules control={control} name="password" />
      </View>
      <Controller
        control={control}
        name="gdprConsent"
        render={({ field, fieldState }) => (
          <Checkbox
            label={t.consent}
            checked={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Button
        title={t.registerAction}
        isLoading={formState.isSubmitting}
        onPress={() => void submit()}
      />
      <TextLink
        prefix={t.hasAccount}
        title={t.loginLink}
        onPress={() => router.replace('/login')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ group: { gap: theme.spacing.xs } });
