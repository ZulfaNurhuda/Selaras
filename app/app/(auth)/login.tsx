import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { login as loginRequest } from '../../src/api/endpoints/auth';
import { ApiError } from '../../src/api/errors';
import { Button } from '../../src/components/Button';
import { TextField } from '../../src/components/TextField';
import { AuthShell } from '../../src/features/auth/AuthShell';
import { loginSchema, type LoginForm } from '../../src/features/auth/schema';
import { setRefreshToken } from '../../src/lib/secure';
import { useSession } from '../../src/lib/session';
import { strings } from '../../src/strings';
import { spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function LoginScreen() {
  const theme = useTheme();
  const setSignedIn = useSession((s) => s.setSignedIn);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginForm) => {
    setSubmitting(true);
    setFormError(null);
    try {
      const pair = await loginRequest(values.email, values.password);
      if (pair.refresh_token) await setRefreshToken(pair.refresh_token);
      setSignedIn(pair.access_token, pair.user?.display_name ?? '');
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : strings.common.unknownError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title={strings.auth.loginTitle} subtitle={strings.auth.loginSubtitle}>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label={strings.auth.email}
            placeholder="nama@email.com"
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
            placeholder="••••••••••"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />
        )}
      />

      {formError ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.footnote, { color: theme.danger, marginBottom: spacing.md }]}
        >
          {formError}
        </Text>
      ) : null}

      <View style={{ marginTop: 3 }}>
        <Button
          title={strings.auth.loginButton}
          onPress={handleSubmit(onSubmit)}
          loading={submitting || formState.isSubmitting}
        />
      </View>

      <View style={{ alignItems: 'center', marginTop: 17 }}>
        <Link href="/(auth)/register" style={{ minHeight: 44, paddingVertical: spacing.sm }}>
          <Text style={[typography.control, { color: theme.primary }]}>
            {strings.auth.noAccount}
          </Text>
        </Link>
      </View>
    </AuthShell>
  );
}
