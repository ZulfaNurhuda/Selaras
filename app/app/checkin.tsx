import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '../src/api/errors';
import { postCheckin } from '../src/api/endpoints/wellbeing';
import { Button } from '../src/components/Button';
import { ScaleControl } from '../src/features/checkin/ScaleControl';
import { strings } from '../src/strings';
import { fonts, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

// Frame "04 Check-in" di Figma: bilah atas dengan tombol kembali, catatan
// "bukan diagnosis", empat kartu skala, lalu tombol simpan.
export default function CheckinModal() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  // Awalnya kosong: nilai yang tidak dipilih pengguna tidak boleh masuk ke tren.
  const [mood, setMood] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [sleep, setSleep] = useState<number | null>(null);
  const [stress, setStress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete = mood !== null && energy !== null && sleep !== null && stress !== null;
  const needsSupport = mood === 1 || stress === 5;

  const submit = async () => {
    if (mood === null || energy === null || sleep === null || stress === null) return;
    setSubmitting(true);
    setError(null);
    try {
      await postCheckin({ mood, energy, sleep, stress });
      await queryClient.invalidateQueries({ queryKey: ['wellbeing', 'trend'] });
      await queryClient.invalidateQueries({ queryKey: ['checkins', 'list'] });
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : strings.common.unknownError);
    } finally {
      setSubmitting(false);
    }
  };

  const { checkin: c } = strings;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top }}>
      <Stack.Screen options={{ presentation: 'modal', headerShown: false }} />
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={strings.common.cancel}
          style={styles.back}
        >
          <Ionicons name="chevron-back" size={24} color={theme.ink} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
          {c.title}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={[styles.notice, { backgroundColor: theme.secondarySoft }]}>
          <Ionicons name="information-circle-outline" size={18} color={theme.onSecondarySoft} />
          <Text style={[styles.noticeText, { color: theme.onSecondarySoft }]}>{c.disclaimer}</Text>
        </View>

        <ScaleControl
          label={c.mood}
          value={mood}
          onChange={setMood}
          lowLabel={c.scaleLowHigh.low}
          highLabel={c.scaleLowHigh.high}
          levels={c.levels.mood}
        />
        <ScaleControl
          label={c.energy}
          value={energy}
          onChange={setEnergy}
          lowLabel={c.scaleLowHighEnergy.low}
          highLabel={c.scaleLowHighEnergy.high}
          levels={c.levels.energy}
        />
        <ScaleControl
          label={c.sleep}
          value={sleep}
          onChange={setSleep}
          lowLabel={c.scaleLowHigh.low}
          highLabel={c.scaleLowHigh.high}
          levels={c.levels.sleep}
        />
        <ScaleControl
          label={c.stress}
          value={stress}
          onChange={setStress}
          lowLabel={c.scaleLowHighStress.low}
          highLabel={c.scaleLowHighStress.high}
          levels={c.levels.stress}
          reversed
        />

        {needsSupport ? (
          <View style={[styles.support, { backgroundColor: theme.accentSoft }]}>
            <View style={styles.supportHead}>
              <Ionicons name="heart-outline" size={18} color={theme.onAccentSoft} />
              <Text style={[styles.supportTitle, { color: theme.onAccentSoft }]}>
                {c.supportTitle}
              </Text>
            </View>
            <Text style={[styles.supportBody, { color: theme.onAccentSoft }]}>{c.support}</Text>
          </View>
        ) : null}

        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[typography.footnote, { color: theme.danger }]}
          >
            {error}
          </Text>
        ) : null}

        <Button title={c.submit} onPress={submit} loading={submitting} disabled={!complete} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { height: 64, flexDirection: 'row', alignItems: 'center', paddingLeft: 8 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 28, marginLeft: 4 },
  container: { paddingHorizontal: 20, paddingTop: 12, gap: 16, paddingBottom: spacing.xxxl },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 41,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  support: { borderRadius: 20, padding: 16, gap: 8 },
  supportHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  supportTitle: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  supportBody: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  noticeText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
});
