import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { WifiOff } from './WifiOff';

import { typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type Props = { kind: 'partial' | 'stale' | 'offline'; text: string };

// Banner informatif yang tidak menutupi konten.
export function Banner({ kind, text }: Props) {
  const theme = useTheme();
  const cfg = {
    partial: {
      icon: 'information-circle-outline',
      bg: theme.secondarySoft,
      fg: theme.onSecondarySoft,
    },
    stale: { icon: 'time-outline', bg: theme.accentSoft, fg: theme.onAccentSoft },
    offline: { icon: 'cloud-offline-outline', bg: theme.surfaceAlt, fg: theme.ink },
  }[kind] as { icon: keyof typeof Ionicons.glyphMap; bg: string; fg: string };
  return (
    <View accessibilityRole="alert" style={[styles.container, { backgroundColor: cfg.bg }]}>
      {kind === 'offline' ? (
        <WifiOff size={20} color={cfg.fg} />
      ) : (
        <Ionicons name={cfg.icon} size={20} color={cfg.fg} />
      )}
      <Text
        style={[
          typography.callout,
          { color: cfg.fg, flex: 1, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 40,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
});
