import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { register as registerRequest } from '../../src/api/endpoints/auth';
import { ApiError } from '../../src/api/errors';
import { Button } from '../../src/components/Button';
import { TextField } from '../../src/components/TextField';
import { AuthShell } from '../../src/features/auth/AuthShell';
import { registerSchema, type RegisterForm } from '../../src/features/auth/schema';
import { setRefreshToken } from '../../src/lib/secure';
import { useSession } from '../../src/lib/session';
import { strings } from '../../src/strings';
import { fonts, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function RegisterScreen() {
  const theme = useTheme();
  const setSignedIn = useSession((s) => s.setSignedIn);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setSubmitting(true);
    setFormError(null);
    try {
      const pair = await registerRequest(values.email, values.password, values.displayName);
      if (pair.refresh_token) await setRefreshToken(pair.refresh_token);
      setSignedIn(pair.access_token, pair.user?.display_name ?? values.displayName);
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : strings.common.unknownError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title={strings.auth.registerTitle} subtitle={strings.auth.registerSubtitle}>
      <Controller
        control={control}
        name="displayName"
        render={({ field, fieldState }) => (
          <TextField
            label={strings.auth.displayName}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoComplete="name"
            textContentType="name"
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label={strings.auth.email}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label={strings.auth.password}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
        )}
      />

      {formError ? (
        <Text style={[typography.footnote, { color: theme.danger, marginBottom: spacing.md }]}>
          {formError}
        </Text>
      ) : null}

      <Button
        title={strings.auth.registerButton}
        onPress={handleSubmit(onSubmit)}
        loading={submitting || formState.isSubmitting}
      />

      <View style={{ alignItems: 'center', marginTop: spacing.xl }}>
        <Link href="/(auth)/login" style={{ minHeight: 44, paddingVertical: spacing.sm }}>
          <Text style={[typography.callout, { color: theme.primary, fontFamily: fonts.semibold }]}>
            {strings.auth.hasAccount}
          </Text>
        </Link>
      </View>
    </AuthShell>
  );
}
