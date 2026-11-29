import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
};

// Label persisten di atas kolom (tidak hilang saat mengetik). Kolom kata sandi
// otomatis mendapat tombol tampil/sembunyi.
export function TextField({ label, error, icon, ...inputProps }: Props) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!inputProps.secureTextEntry);
  const isSecret = !!inputProps.secureTextEntry;
  const border = error ? theme.danger : focused ? theme.primary : theme.outline;

  return (
    <View style={styles.container}>
      <Text style={[typography.caption, { color: theme.muted, marginBottom: spacing.xs }]}>
        {label}
      </Text>
      <View
        style={[
          styles.field,
          {
            borderColor: border,
            backgroundColor: theme.surface,
            borderWidth: focused || error ? 2 : 1,
          },
        ]}
      >
        {icon ? <Ionicons name={icon} size={20} color={theme.muted} /> : null}
        <TextInput
          {...inputProps}
          secureTextEntry={isSecret ? hidden : false}
          accessibilityLabel={label}
          placeholderTextColor={theme.muted}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={[typography.body, styles.input, { color: theme.ink }, inputProps.style]}
        />
        {isSecret ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi'}
            hitSlop={8}
            style={styles.eye}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={theme.muted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color={theme.danger} />
          <Text style={[typography.footnote, { color: theme.danger }]}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 20 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  input: { flex: 1, minHeight: 48, paddingVertical: 0, outlineStyle: 'none' } as object,
  eye: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.md,
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs },
});
