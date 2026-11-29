import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  getRecommendations,
  getTrend,
  listCheckins,
  listTopics,
} from '../../src/api/endpoints/wellbeing';
import { Banner } from '../../src/components/Banner';
import { Button } from '../../src/components/Button';
import { Leaf } from '../../src/components/Leaf';
import { Logo } from '../../src/components/Logo';
import { Pressy } from '../../src/components/Pressy';
import { QueryBoundary } from '../../src/components/QueryBoundary';
import { Screen } from '../../src/components/Screen';
import { Stamp } from '../../src/components/Stamp';
import { moodColor } from '../../src/features/wellbeing/trend';
import { useSession } from '../../src/lib/session';
import { strings } from '../../src/strings';
import { fonts, moodLabels, radius, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// Tanggal kalender lokal (YYYY-MM-DD), bukan UTC: di WIB, toISOString() sebelum
// pukul 07.00 masih menghasilkan hari kemarin.
function localISO(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function lastSevenDates() {
  const now = new Date();
  return Array.from({ length: 7 }, (_, i) =>
    localISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i))),
  );
}

function monthRange() {
  const now = new Date();
  return {
    from: localISO(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: localISO(now),
  };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const fmt1 = (v: number | null) => (v === null ? '-' : v.toFixed(1).replace('.', ','));

// Layar Beranda mengikuti frame "02 Beranda", "03 Beranda Sudah Check-in" dan
// "12 Beranda Kosong" di Figma: hero atau kartu tercatat, deret hari, lalu tren
// 7 hari (belum check-in) atau rata-rata bulan dan saran bacaan (sudah check-in).
export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const name = useSession((s) => s.displayName);
  const { from, to } = monthRange();

  const trendQuery = useQuery({ queryKey: ['wellbeing', 'trend', 7], queryFn: () => getTrend(7) });
  const checkinsQuery = useQuery({
    queryKey: ['checkins', 'list', { from, to }],
    queryFn: () => listCheckins(from, to),
  });
  const recsQuery = useQuery({
    queryKey: ['literacy', 'recommendations'],
    queryFn: getRecommendations,
  });
  const topicsQuery = useQuery({
    queryKey: ['health-topics', 'list'],
    queryFn: () => listTopics(),
  });

  const first = name ? name.split(' ')[0] : '';
  const items = checkinsQuery.data?.items ?? [];
  const todayMood = items.find((c) => c.date === to)?.mood;
  const doneToday = todayMood !== undefined;
  const todayIdx = doneToday ? Math.min(Math.max(Math.round(todayMood), 1), 5) - 1 : -1;
  const goCheckin = () => router.push('/checkin');

  const streak = (n: number) => (
    <View style={styles.streak}>
      <Ionicons name="leaf-outline" size={20} color={theme.primary} />
      <Text style={[typography.label, { color: theme.ink }]}>
        {n > 0 ? strings.home.streakLabel(n) : strings.home.streakRestart}
      </Text>
    </View>
  );

  return (
    <Screen tabbed>
      <View style={styles.greetRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.callout, { color: theme.muted }]}>
            {`${strings.home.greeting(new Date().getHours())}${first ? ',' : ''}`}
          </Text>
          <Text accessibilityRole="header" style={[typography.largeTitle, { color: theme.ink }]}>
            {first || strings.brand.name}
          </Text>
        </View>
        {first ? (
          <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
            <Text style={[styles.avatarText, { color: theme.onPrimarySoft }]}>
              {first.charAt(0).toUpperCase()}
            </Text>
          </View>
        ) : null}
      </View>

      <QueryBoundary query={trendQuery} empty={{ title: '' }} isEmpty={() => false}>
        {(trend) => (
          <>
            {trend.flags.length > 0 ? (
              <View style={{ marginBottom: 24 }}>
                <Banner kind="partial" text={strings.banner.partial} />
              </View>
            ) : null}
            {trend.days.length === 0 ? (
              <>
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <View style={[styles.emptyHalo, { backgroundColor: theme.primarySoft }]}>
                    <Logo
                      size={64}
                      left={theme.primary}
                      right={theme.accent}
                      ring={theme.primarySoft}
                    />
                  </View>
                  <Text style={[styles.emptyTitle, { color: theme.ink, marginTop: 5 }]}>
                    {strings.home.emptyCheckins}
                  </Text>
                  <Text style={[styles.emptyMessage, { color: theme.muted, marginTop: 2 }]}>
                    {strings.home.emptyMessage}
                  </Text>
                  <View style={{ alignSelf: 'stretch', marginTop: 3 }}>
                    <Button title={strings.home.emptyCheckinsAction} onPress={goCheckin} />
                  </View>
                </View>
                <View style={[styles.notice, { backgroundColor: theme.secondarySoft }]}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={theme.onSecondarySoft}
                  />
                  <Text style={[styles.noticeText, { color: theme.onSecondarySoft }]}>
                    {strings.auth.notDiagnosis}
                  </Text>
                </View>
              </>
            ) : (
              <QueryBoundary query={checkinsQuery} empty={{ title: '' }} isEmpty={() => false}>
                {() =>
                  doneToday ? (
                    <>
                      <View
                        style={[
                          styles.doneCard,
                          { backgroundColor: theme.surface, borderColor: theme.border },
                        ]}
                      >
                        <View style={styles.doneRow}>
                          <View
                            style={{ alignSelf: 'stretch' }}
                            accessible
                            accessibilityRole="text"
                            accessibilityLabel={strings.home.checkinDone}
                          >
                            <Text style={[styles.doneText, { color: theme.ink }]}>
                              {strings.home.todayFeels(moodLabels[todayIdx] ?? '')}
                            </Text>
                            <View style={styles.doneLeaves}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Leaf
                                  key={n}
                                  size={20}
                                  color={
                                    n <= todayIdx + 1
                                      ? (theme.mood[todayIdx] ?? theme.primary)
                                      : theme.border
                                  }
                                />
                              ))}
                            </View>
                          </View>
                          <Stamp label={strings.home.stamped} />
                        </View>
                        <Button
                          title={strings.home.checkinAgain}
                          variant="tonal"
                          onPress={goCheckin}
                        />
                      </View>

                      {streak(trend.streak)}

                      <Text style={[styles.section, { color: theme.ink }]}>
                        {strings.home.monthTitle}
                      </Text>
                      <View style={styles.tiles}>
                        {[
                          {
                            label: strings.home.avgEnergy,
                            v: avg(items.map((c) => c.energy)),
                            c: theme.mood[2],
                          },
                          {
                            label: strings.home.avgSleep,
                            v: avg(items.map((c) => c.sleep)),
                            c: theme.mood[1],
                          },
                          {
                            label: strings.home.avgStress,
                            v: avg(items.map((c) => c.stress)),
                            c: theme.mood[3],
                          },
                        ].map((s) => (
                          <View
                            key={s.label}
                            style={[
                              styles.tile,
                              { backgroundColor: theme.surface, borderColor: theme.border },
                            ]}
                          >
                            <Text style={[styles.tileLabel, { color: theme.muted }]}>
                              {s.label}
                            </Text>
                            <Text style={[styles.tileValue, { color: theme.ink }]}>
                              {fmt1(s.v)}
                            </Text>
                            <View style={[styles.tileBar, { backgroundColor: s.c }]} />
                          </View>
                        ))}
                      </View>

                      <QueryBoundary
                        query={recsQuery}
                        empty={{ title: '' }}
                        isEmpty={(d) => d.items.length === 0}
                      >
                        {(data) => {
                          const rec = data.items[0];
                          if (!rec) return null;
                          const minutes = topicsQuery.data?.items.find(
                            (t) => t.id === rec.topic_id,
                          )?.est_read_min;
                          return (
                            <>
                              <View style={styles.sectionRow}>
                                <Text style={[styles.sectionInline, { color: theme.ink }]}>
                                  {strings.home.recommendedTitle}
                                </Text>
                                <Pressable
                                  onPress={() => router.push('/learn')}
                                  accessibilityRole="link"
                                  accessibilityLabel={strings.home.seeAll}
                                  hitSlop={8}
                                >
                                  <Text style={[styles.seeAll, { color: theme.primary }]}>
                                    {strings.home.seeAll}
                                  </Text>
                                </Pressable>
                              </View>
                              <Pressy
                                onPress={() => router.push(`/learn/${rec.topic_id}`)}
                                accessibilityRole="button"
                                accessibilityLabel={`${rec.title}. ${rec.reason}`}
                                style={[
                                  styles.rec,
                                  { backgroundColor: theme.surface, borderColor: theme.border },
                                ]}
                              >
                                <View
                                  style={[styles.recIcon, { backgroundColor: theme.secondarySoft }]}
                                >
                                  <Ionicons
                                    name="leaf-outline"
                                    size={24}
                                    color={theme.onSecondarySoft}
                                  />
                                </View>
                                <View style={{ flex: 1, paddingRight: 8 }}>
                                  <Text style={[styles.recTitle, { color: theme.ink }]}>
                                    {rec.title}
                                  </Text>
                                  {minutes ? (
                                    <Text style={[styles.recMeta, { color: theme.muted }]}>
                                      {strings.learn.readTime(minutes)}
                                    </Text>
                                  ) : null}
                                  <Text style={[styles.recBadge, { color: theme.accent }]}>
                                    {strings.learn.recommendedBadge}
                                  </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={theme.muted} />
                              </Pressy>
                            </>
                          );
                        }}
                      </QueryBoundary>
                    </>
                  ) : (
                    <>
                      <View style={[styles.hero, { backgroundColor: theme.primary }]}>
                        <View style={styles.heroInner}>
                          <Text style={[styles.heroLabel, { color: theme.onPrimary }]}>
                            {strings.home.heroLabel}
                          </Text>
                          <Text style={[styles.heroTitle, { color: theme.onPrimary }]}>
                            {strings.home.checkinPrompt.replace(' ', '\n')}
                          </Text>
                          <View
                            style={styles.heroLeaves}
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                          >
                            {theme.mood.map((c) => (
                              <Leaf key={c} size={28} color={c} />
                            ))}
                          </View>
                          <Button
                            title={strings.home.checkinCta}
                            variant="accent"
                            onPress={goCheckin}
                          />
                        </View>
                      </View>

                      {streak(trend.streak)}

                      <Text style={[styles.section, { color: theme.ink }]}>
                        {strings.home.trendTitle}
                      </Text>
                      <View
                        style={[
                          styles.chart,
                          { backgroundColor: theme.surface, borderColor: theme.border },
                        ]}
                        accessibilityLabel={strings.home.trendTitle}
                      >
                        {lastSevenDates().map((date) => {
                          const d = trend.days.find((x) => x.date === date);
                          const day = DAY_SHORT[new Date(`${date}T00:00:00`).getDay()];
                          return (
                            <View
                              key={date}
                              style={styles.barCol}
                              accessible
                              accessibilityLabel={`${day}, ${
                                d
                                  ? (moodLabels[Math.min(Math.max(Math.round(d.mood), 1), 5) - 1] ??
                                    '')
                                  : strings.home.noCheckinDay
                              }`}
                            >
                              <Text style={[styles.barValue, { color: theme.muted }]}>
                                {d ? Math.round(d.mood) : ''}
                              </Text>
                              <View
                                style={[
                                  styles.bar,
                                  {
                                    height: d ? 16 * Math.round(d.mood) : 8,
                                    backgroundColor: d
                                      ? moodColor(d.mood, theme.mood)
                                      : theme.surfaceAlt,
                                  },
                                ]}
                              />
                              <Text style={[styles.barValue, { color: theme.muted }]}>{day}</Text>
                            </View>
                          );
                        })}
                      </View>
                    </>
                  )
                }
              </QueryBoundary>
            )}
          </>
        )}
      </QueryBoundary>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greetRow: { flexDirection: 'row', alignItems: 'center', height: 56, marginBottom: 24 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  hero: { borderRadius: radius.lg, paddingHorizontal: 8, paddingVertical: 10 },
  heroInner: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    // Garis putus-putus selalu terang (F8FAF5 40%), di kedua tema.
    borderColor: 'rgba(248, 250, 245, 0.4)',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 13,
  },
  heroLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 1.5,
    opacity: 0.8,
    marginBottom: 16,
  },
  heroTitle: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 30, marginBottom: 14 },
  heroLeaves: { flexDirection: 'row', gap: 2, marginBottom: 16 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 20, marginTop: 24 },
  section: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 24,
    marginBottom: 24,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 162,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 16,
  },
  barCol: { width: 24, alignItems: 'center', gap: 4 },
  barValue: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 18 },
  bar: { width: 24, borderRadius: 6 },
  doneCard: { borderRadius: radius.lg, borderWidth: 1, padding: 16, gap: 19 },
  doneRow: { alignItems: 'flex-start', gap: 12 },
  doneText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  doneLeaves: { flexDirection: 'row', gap: 3, marginTop: 8, height: 18 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: {
    width: 100,
    height: 103,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 16,
  },
  tileLabel: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  tileValue: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 32, marginTop: 7 },
  tileBar: { width: 60, height: 4, borderRadius: 2, marginTop: 10 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 24,
    height: 24,
  },
  sectionInline: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  seeAll: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  rec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 17,
    paddingLeft: 12,
    paddingRight: 12,
  },
  recIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  recMeta: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, marginTop: 2 },
  recBadge: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 18, marginTop: 2 },
  emptyCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  emptyHalo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 28, textAlign: 'center' },
  emptyMessage: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 250,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 24,
  },
  noticeText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
});
