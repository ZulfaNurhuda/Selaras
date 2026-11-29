import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { minTouchTarget, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Pressy } from './Pressy';

type Props = {
  title: string;
  onPress: () => void;
  // primary: aksi utama (satu per layar). tonal: aksi pendamping.
  // ghost: aksi tersier tanpa latar. destructive: aksi berbahaya.
  variant?:
    'primary' | 'accent' | 'tonal' | 'secondary' | 'ghost' | 'destructive' | 'danger' | 'outlined';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  accessibilityLabel,
}: Props) {
  const theme = useTheme();
  const v = variant === 'secondary' ? 'tonal' : variant;
  const palette = {
    primary: { bg: theme.primary, fg: theme.onPrimary, line: 'transparent' },
    // Kunyit: dipakai di atas kartu hijau (hero check-in).
    accent: { bg: theme.secondary, fg: theme.onSecondary, line: 'transparent' },
    tonal: { bg: theme.primarySoft, fg: theme.onPrimarySoft, line: 'transparent' },
    ghost: { bg: 'transparent', fg: theme.primary, line: 'transparent' },
    destructive: { bg: 'transparent', fg: theme.danger, line: theme.danger },
    // Tombol konfirmasi tindakan berbahaya dan pembatalnya, sama di ketiga app.
    danger: { bg: theme.danger, fg: theme.onPrimary, line: 'transparent' },
    outlined: { bg: theme.surface, fg: theme.primary, line: theme.outline },
  }[v];
  const isDisabled = disabled || loading;

  return (
    <Pressy
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!isDisabled }}
      style={[
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.line,
          borderWidth: palette.line === 'transparent' ? 0 : 1.5,
          opacity: isDisabled ? 0.5 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={20} color={palette.fg} /> : null}
          <Text
            style={[v === 'accent' ? typography.label : typography.control, { color: palette.fg }]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressy>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    minWidth: minTouchTarget,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
