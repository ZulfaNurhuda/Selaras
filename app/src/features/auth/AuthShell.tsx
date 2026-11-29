import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '../../components/Logo';
import { Sprig } from '../../components/Sprig';
import { strings } from '../../strings';
import { spacing, typography } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

// Kerangka halaman masuk dan daftar, mengikuti layar "01 Masuk" di Figma:
// logo dan judul di atas, formulir di tengah, catatan "bukan diagnosis" di
// dasar, dan dua ranting botani yang tumbuh dari tepi bawah (besar di kanan,
// kecil di kirinya, batangnya bertumpu di atas catatan).
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  const dark = theme.scheme === 'dark';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={{ flex: 1 }}>
          <View style={styles.sprigBig} pointerEvents="none">
            <Sprig
              width={96}
              height={240}
              color={theme.primary}
              strokeWidth={1.5}
              style={{ opacity: 0.3 }}
            />
          </View>
          <View style={styles.sprigSmall} pointerEvents="none">
            <Sprig
              width={64}
              height={150}
              color={theme.primary}
              strokeWidth={1.4}
              style={{ opacity: 0.22 }}
            />
          </View>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.brandRow}>
              <Logo
                size={44}
                left={dark ? theme.primary : '#1E5B46'}
                right={dark ? theme.secondary : '#E3A21A'}
                ring={theme.background}
              />
              <Text style={[typography.largeTitle, { color: theme.primary }]}>
                {strings.brand.name}
              </Text>
            </View>

            <View style={{ marginTop: 20, marginBottom: 20, gap: spacing.sm }}>
              <Text accessibilityRole="header" style={[typography.display, { color: theme.ink }]}>
                {title}
              </Text>
              <Text style={[typography.body, { color: theme.muted }]}>{subtitle}</Text>
            </View>

            {children}

            <View style={styles.footer}>
              <View style={[styles.note, { backgroundColor: theme.surfaceAlt }]}>
                <Ionicons name="information-circle-outline" size={16} color={theme.muted} />
                <Text style={[typography.footnote, { color: theme.muted }]}>
                  {strings.auth.notDiagnosis}
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: Platform.OS === 'web' ? 32 : spacing.xl,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  footer: { flex: 1, justifyContent: 'flex-end', paddingTop: spacing.xl, paddingBottom: 37 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingVertical: 9.5,
    paddingHorizontal: 14,
  },
  sprigBig: { position: 'absolute', right: 0, bottom: 0 },
  sprigSmall: { position: 'absolute', right: 88, bottom: 74 },
});
