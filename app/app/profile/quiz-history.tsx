import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { listQuizResults, listTopics } from '../../src/api/endpoints/wellbeing';
import { IconBadge } from '../../src/components/IconBadge';
import { QueryBoundary } from '../../src/components/QueryBoundary';
import { Body } from '../../src/components/Screen';
import { strings } from '../../src/strings';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function QuizHistoryScreen() {
  const theme = useTheme();
  const query = useQuery({ queryKey: ['literacy', 'results'], queryFn: () => listQuizResults() });
  // Judul topik untuk menggantikan id mentah. Jika gagal dimuat, id tetap tampil.
  const topicsQuery = useQuery({ queryKey: ['topics', 'list'], queryFn: () => listTopics() });
  const titleOf = (id: string) => topicsQuery.data?.items.find((t) => t.id === id)?.title ?? id;

  return (
    <Body>
      <Stack.Screen options={{ headerShown: true, title: strings.profile.quizHistory }} />
      <QueryBoundary
        query={query}
        empty={{ title: strings.profile.emptyQuizHistory, icon: 'ribbon-outline' }}
        isEmpty={(d) => d.items.length === 0}
      >
        {(data) => (
          <View>
            {data.items.map(
              (r: {
                id: string;
                topic_id: string;
                score: number;
                total: number;
                taken_at: string;
              }) => (
                <View
                  key={r.id}
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
                  ]}
                >
                  <IconBadge name="ribbon" color={theme.primary} bg={theme.primarySoft} />
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.headline, { color: theme.ink }]}>
                      {titleOf(r.topic_id)}
                    </Text>
                    <Text style={[typography.footnote, { color: theme.muted }]}>
                      {r.score}/{r.total} • {new Date(r.taken_at).toLocaleDateString('id-ID')}
                    </Text>
                  </View>
                </View>
              ),
            )}
          </View>
        )}
      </QueryBoundary>
    </Body>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
});
