import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useForm } from 'react-hook-form';
import { endpoints } from '../../api/endpoints';
import { errorText } from '../../api/errorText';
import { Button, FormInput, Notice, Screen } from '../../components';
import { AuthHeader } from '../../features/auth/AuthHeader';
import { forgotSchema } from '../../features/auth/schemas';
import { es } from '../../i18n/es';

const t = es.auth;

export default function ForgotPasswordRoute() {
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const submit = handleSubmit(async ({ email }) => {
    setFailure(null);
    try {
      await endpoints.auth.forgotPassword(email);
      setSent(true);
    } catch (error) {
      setFailure(errorText(error));
    }
  });

  return (
    <Screen>
      <AuthHeader title={t.forgotTitle} subtitle={t.forgotSubtitle} />
      {failure && <Notice tone="danger" text={failure} />}
      {/* Mismo texto exista o no el correo, para no revelar quien tiene cuenta */}
      {sent && <Notice tone="success" text={t.forgotSent} />}
      <FormInput
        control={control}
        name="email"
        label={t.email}
        placeholder={t.emailExample}
        Icon={Mail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        onSubmitEditing={() => void submit()}
      />
      <Button
        title={sent ? t.forgotAgain : t.forgotAction}
        isLoading={formState.isSubmitting}
        onPress={() => void submit()}
      />
      <Button
        title={t.backToLogin}
        variant="outline"
        onPress={() => router.replace('/login')}
      />
    </Screen>
  );
}
