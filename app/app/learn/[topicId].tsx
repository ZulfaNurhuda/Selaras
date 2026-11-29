import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { getTopic, listTopicProgress, markTopicProgress } from '../../src/api/endpoints/wellbeing';
import { getTopicQuiz } from '../../src/api/endpoints/quiz';
import { Button } from '../../src/components/Button';
import { QueryBoundary } from '../../src/components/QueryBoundary';
import { Sprig } from '../../src/components/Sprig';
import { TopBar } from '../../src/components/TopBar';
import { parseMarkdown } from '../../src/features/learn/markdown';
import { strings } from '../../src/strings';
import { fonts, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

// Frame "07 Topik" di Figma: kartu judul dengan ranting, waktu baca, isi
// materi, lalu dua tombol "Tandai selesai" dan "Mulai kuis" berdampingan.
export default function TopicDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { topicId } = useLocalSearchParams<{ topicId: string }>();

  const topicQuery = useQuery({
    queryKey: ['health-topics', 'detail', topicId],
    queryFn: () => getTopic(topicId),
  });
  const quizQuery = useQuery({
    queryKey: ['topics', topicId, 'quiz'],
    queryFn: () => getTopicQuiz(topicId),
    retry: false,
  });
  const progressQuery = useQuery({
    queryKey: ['literacy', 'progress'],
    queryFn: listTopicProgress,
  });
  const [marking, setMarking] = useState(false);
  const [marked, setMarked] = useState(false);
  const [markError, setMarkError] = useState(false);

  const markDone = async () => {
    setMarking(true);
    setMarkError(false);
    try {
      await markTopicProgress(topicId);
      setMarked(true);
      await queryClient.invalidateQueries({ queryKey: ['literacy', 'progress'] });
      await queryClient.invalidateQueries({ queryKey: ['literacy', 'recommendations'] });
    } catch {
      setMarkError(true);
    } finally {
      setMarking(false);
    }
  };

  const done = marked || !!progressQuery.data?.items?.some((p) => p.topic_id === topicId);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <TopBar title="Topik" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <QueryBoundary query={topicQuery} empty={{ title: '' }} isEmpty={() => false}>
          {(topic) => (
            <View style={{ gap: 20 }}>
              <View style={[styles.hero, { backgroundColor: theme.primarySoft }]}>
                <Sprig
                  width={70}
                  height={150}
                  color={theme.primary}
                  strokeWidth={1.2}
                  style={styles.sprig}
                />
                <Text
                  accessibilityRole="header"
                  style={[styles.heroTitle, { color: theme.onPrimarySoft }]}
                >
                  {topic.title}
                </Text>
              </View>
              <View style={styles.meta}>
                <Ionicons name="time-outline" size={16} color={theme.muted} />
                <Text style={[styles.metaText, { color: theme.muted }]}>
                  {strings.learn.readTime(topic.est_read_min)}
                </Text>
              </View>
              {parseMarkdown(topic.body_md).map((block, i) => (
                <Text
                  key={i}
                  style={[
                    block.type === 'heading' ? styles.heading : styles.body,
                    {
                      color: block.type === 'italic' ? theme.muted : theme.ink,
                      fontStyle: block.type === 'italic' ? 'italic' : 'normal',
                    },
                  ]}
                >
                  {block.type === 'bullet' ? `•  ${block.text}` : block.text}
                </Text>
              ))}

              {markError ? (
                <Text
                  accessibilityLiveRegion="polite"
                  style={[typography.footnote, { color: theme.danger }]}
                >
                  {strings.common.actionFailed}
                </Text>
              ) : null}
              <View style={styles.actions}>
                <View style={{ flex: 1 }}>
                  <Button
                    title={done ? strings.learn.doneLabel : strings.learn.markDone}
                    onPress={markDone}
                    loading={marking}
                    disabled={done}
                    variant="tonal"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title={
                      quizQuery.isError ? strings.learn.quizUnavailable : strings.learn.startQuiz
                    }
                    disabled={quizQuery.isError || !quizQuery.data}
                    onPress={() => router.push(`/learn/quiz/${topicId}`)}
                  />
                </View>
              </View>
            </View>
          )}
        </QueryBoundary>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 20 },
  hero: {
    height: 140,
    borderRadius: 20,
    padding: 16,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  sprig: { position: 'absolute', right: 14, top: 6, opacity: 0.45 },
  heroTitle: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 32, maxWidth: 250 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 16 },
  metaText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  heading: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 28 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  actions: { flexDirection: 'row', gap: 10 },
});
