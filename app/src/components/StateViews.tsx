import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { strings } from '../strings';
import { radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Button } from './Button';
import { IconBadge } from './IconBadge';

type EmptyProps = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  icon = 'leaf-outline',
}: EmptyProps) {
  const theme = useTheme();
  if (!title && !message) return null;
  return (
    <View style={styles.center} accessibilityRole="text">
      <IconBadge name={icon} color={theme.primary} bg={theme.primarySoft} size={72} />
      <Text
        style={[typography.title, { color: theme.ink, textAlign: 'center', marginTop: spacing.lg }]}
      >
        {title}
      </Text>
      {message ? (
        <Text
          style={[
            typography.body,
            { color: theme.muted, textAlign: 'center', marginTop: spacing.xs },
          ]}
        >
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.xl, alignSelf: 'stretch' }}>
          <Button title={actionLabel} onPress={onAction} variant="tonal" />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <IconBadge
        name="cloud-offline-outline"
        color={theme.onAccentSoft}
        bg={theme.accentSoft}
        size={72}
      />
      <Text
        style={[typography.title, { color: theme.ink, textAlign: 'center', marginTop: spacing.lg }]}
      >
        {message}
      </Text>
      <View style={{ marginTop: spacing.xl, alignSelf: 'stretch' }}>
        <Button title={strings.common.retry} onPress={onRetry} variant="tonal" icon="refresh" />
      </View>
    </View>
  );
}

// Kerangka kartu yang berdenyut pelan saat data dimuat.
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  const theme = useTheme();
  const [pulse] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View>
      {Array.from({ length: rows }).map((_, i) => (
        <Animated.View
          key={i}
          style={{
            height: 84,
            borderRadius: radius.lg,
            backgroundColor: theme.surfaceAlt,
            marginBottom: spacing.md,
            opacity: pulse,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    paddingVertical: spacing.xxxl,
  },
});
