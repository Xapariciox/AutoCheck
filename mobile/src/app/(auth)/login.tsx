import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useForm } from 'react-hook-form';
import { endpoints } from '../../api/endpoints';
import { errorText } from '../../api/errorText';
import { Button, FormInput, Notice, Screen, TextLink } from '../../components';
import { AuthHeader } from '../../features/auth/AuthHeader';
import { loginSchema } from '../../features/auth/schemas';
import { es } from '../../i18n/es';
import { useSession } from '../../store/session';

const t = es.auth;

export default function LoginRoute() {
  const signIn = useSession((state) => state.signIn);
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      await signIn(await endpoints.auth.login(values));
    } catch (error) {
      setFailure(errorText(error));
    }
  });

  return (
    <Screen>
      <AuthHeader title={t.loginTitle} subtitle={t.loginSubtitle} />
      {failure && <Notice tone="danger" text={failure} />}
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
      <FormInput
        control={control}
        name="password"
        label={t.password}
        Icon={Lock}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={() => void submit()}
      />
      <TextLink
        title={t.forgotLink}
        align="right"
        onPress={() => router.push('/forgot-password')}
      />
      <Button
        title={t.loginAction}
        isLoading={formState.isSubmitting}
        onPress={() => void submit()}
      />
      <TextLink
        prefix={t.noAccount}
        title={t.registerLink}
        onPress={() => router.push('/register')}
      />
    </Screen>
  );
}
