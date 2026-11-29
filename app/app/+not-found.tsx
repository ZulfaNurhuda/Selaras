import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { IconBadge } from '../src/components/IconBadge';
import { spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

export default function NotFoundScreen() {
  const theme = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: 'Halaman tidak ditemukan' }} />
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <IconBadge name="compass-outline" color={theme.primary} bg={theme.primarySoft} size={80} />
        <Text style={[typography.title, { color: theme.ink }]}>Halaman tidak ditemukan.</Text>
        <Link href="/" style={{ minHeight: 44, paddingVertical: spacing.sm }}>
          <Text style={[typography.headline, { color: theme.primary }]}>Kembali ke beranda</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
  },
});
