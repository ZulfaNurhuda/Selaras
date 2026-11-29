import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  getRecommendations,
  listTopicProgress,
  listTopics,
} from '../../../src/api/endpoints/wellbeing';
import { Card } from '../../../src/components/Card';
import { Chip } from '../../../src/components/Chip';
import { Pressy } from '../../../src/components/Pressy';
import { ProgressRing } from '../../../src/components/ProgressRing';
import { QueryBoundary } from '../../../src/components/QueryBoundary';
import { Screen } from '../../../src/components/Screen';
import { strings } from '../../../src/strings';
import { fonts, radius, spacing, typography } from '../../../src/theme/tokens';
import { useTheme } from '../../../src/theme/useTheme';

// Huruf pertama kapital untuk label kategori dari server (mis. "tidur" jadi "Tidur").
const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function LearnScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [category, setCategory] = useState<string | null>(null);
  const topicsQuery = useQuery({
    queryKey: ['health-topics', 'list'],
    queryFn: () => listTopics(),
  });
  const progressQuery = useQuery({
    queryKey: ['literacy', 'progress'],
    queryFn: listTopicProgress,
  });
  const recsQuery = useQuery({
    queryKey: ['literacy', 'recommendations'],
    queryFn: getRecommendations,
  });

  const doneIds = new Set((progressQuery.data?.items ?? []).map((p) => p.topic_id));
  const recIds = new Set((recsQuery.data?.items ?? []).map((r) => r.topic_id));

  return (
    <Screen tabbed gap={20} title={strings.learn.title} subtitle={strings.learn.subtitle}>
      <QueryBoundary
        query={topicsQuery}
        empty={{ title: strings.learn.emptyTopics, icon: 'book-outline' }}
        isEmpty={(d) => d.items.length === 0}
      >
        {(data) => {
          const total = data.items.length;
          const done = data.items.filter((t) => doneIds.has(t.id)).length;
          const categories = [...new Set(data.items.map((t) => t.category).filter(Boolean))];
          const visible = category ? data.items.filter((t) => t.category === category) : data.items;
          return (
            <>
              <Card style={styles.summary}>
                <ProgressRing
                  size={64}
                  stroke={6}
                  progress={total ? done / total : 0}
                  color={theme.primary}
                  track={theme.border}
                >
                  <Text style={[typography.headline, { color: theme.primary }]}>
                    {`${done}/${total}`}
                  </Text>
                </ProgressRing>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.headline, { color: theme.ink }]}>
                    {strings.learn.progressTitle}
                  </Text>
                  <Text style={[styles.meta, { color: theme.muted, marginTop: 2, maxWidth: 185 }]}>
                    {strings.learn.progressHint}
                  </Text>
                </View>
              </Card>

              {categories.length > 1 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 20, marginHorizontal: -20 }}
                  contentContainerStyle={{ paddingHorizontal: 20 }}
                >
                  <Chip
                    label="Semua"
                    selected={category === null}
                    onPress={() => setCategory(null)}
                  />
                  {categories.map((c) => (
                    <Chip
                      key={c}
                      label={label(c)}
                      selected={category === c}
                      onPress={() => setCategory(c)}
                    />
                  ))}
                </ScrollView>
              ) : null}

              <View style={{ marginTop: 20, gap: 20 }}>
                {visible.map((t) => {
                  const isDone = doneIds.has(t.id);
                  const recommended = recIds.has(t.id);
                  return (
                    <Pressy
                      key={t.id}
                      onPress={() => router.push(`/learn/${t.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isDone ? `${t.title}. ${strings.learn.doneLabel}` : t.title
                      }
                      style={[
                        styles.card,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}
                    >
                      <View
                        style={[
                          styles.icon,
                          {
                            backgroundColor: recommended ? theme.secondarySoft : theme.primarySoft,
                          },
                        ]}
                      >
                        <Ionicons
                          name="leaf-outline"
                          size={24}
                          color={recommended ? theme.onSecondarySoft : theme.onPrimarySoft}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.rowTitle, { color: theme.ink }]}>{t.title}</Text>
                        <Text style={[styles.meta, { color: theme.muted }]}>
                          {strings.learn.readTime(t.est_read_min)}
                        </Text>
                        {recommended ? (
                          <Text style={[styles.badge, { color: theme.accent }]}>
                            {strings.learn.recommendedBadge}
                          </Text>
                        ) : null}
                      </View>
                      <Ionicons
                        name={isDone ? 'checkmark' : 'chevron-forward'}
                        size={20}
                        color={isDone ? theme.success : theme.muted}
                      />
                    </Pressy>
                  );
                })}
              </View>
            </>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  meta: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  badge: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 18 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
