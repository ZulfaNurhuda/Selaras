import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  getTopicQuiz,
  startQuizAttempt,
  submitQuizAttempt,
  type AttemptStart,
  type SubmitResult,
} from '../../../src/api/endpoints/quiz';
import { getTopic } from '../../../src/api/endpoints/wellbeing';
import { ApiError } from '../../../src/api/errors';
import { Button } from '../../../src/components/Button';
import { Card } from '../../../src/components/Card';
import { EmptyState } from '../../../src/components/StateViews';
import { IconBadge } from '../../../src/components/IconBadge';
import { ProgressRing } from '../../../src/components/ProgressRing';
import { TopBar } from '../../../src/components/TopBar';
import { strings } from '../../../src/strings';
import { fonts, radius, spacing, typography } from '../../../src/theme/tokens';
import { useTheme } from '../../../src/theme/useTheme';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Frame "08 Kuis": satu soal per layar, segmen kemajuan yang bisa diketuk,
// pilihan berhuruf bulat, lalu "Kirim jawaban".
export default function QuizScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { topicId } = useLocalSearchParams<{ topicId: string }>();

  // Selama soal dibuat, cek tiap 3 detik, paling lama 90 detik.
  const [timedOut, setTimedOut] = useState(false);
  const quizQuery = useQuery({
    queryKey: ['topics', topicId, 'quiz'],
    queryFn: () => getTopicQuiz(topicId),
    refetchInterval: (query) =>
      query.state.data?.status === 'preparing' && !timedOut ? 3000 : false,
  });
  const preparing = quizQuery.data?.status === 'preparing';
  useEffect(() => {
    if (!preparing || timedOut) return;
    const timer = setTimeout(() => setTimedOut(true), 90_000);
    return () => clearTimeout(timer);
  }, [preparing, timedOut]);
  const topicQuery = useQuery({
    queryKey: ['health-topics', 'detail', topicId],
    queryFn: () => getTopic(topicId),
  });
  const [attempt, setAttempt] = useState<AttemptStart | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);

  const begin = async () => {
    if (!quizQuery.data) return;
    setBusy(true);
    setError(null);
    try {
      setIndex(0);
      setAttempt(await startQuizAttempt(quizQuery.data.quiz_id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : strings.common.unknownError);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!attempt) return;
    setBusy(true);
    setError(null);
    try {
      const payload = Object.entries(answers).map(([questionId, optionIndex]) => ({
        question_id: questionId,
        option_index: optionIndex,
      }));
      setResult(await submitQuizAttempt(attempt.attempt_id, topicId, payload));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : strings.quiz.expired);
    } finally {
      setBusy(false);
    }
  };

  const topicName = topicQuery.data?.category ? cap(topicQuery.data.category) : '';
  const frame = (title: string, body: ReactNode) => (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <TopBar title={title} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>{body}</ScrollView>
    </View>
  );

  if (result) {
    return frame(
      strings.quiz.score,
      <>
        <Card tone="primary" style={{ alignItems: 'center', padding: spacing.xl }}>
          <ProgressRing
            size={140}
            stroke={12}
            progress={result.total ? result.score / result.total : 0}
            color={theme.primary}
            track={theme.surface}
          >
            <Text style={[typography.display, { color: theme.primary }]}>
              {result.score}/{result.total}
            </Text>
          </ProgressRing>
        </Card>
        {!result.saved ? (
          <Text style={[typography.footnote, { color: theme.warning }]}>
            {strings.quiz.savedFailed}
          </Text>
        ) : null}
        <View>
          {result.review.map((r) => {
            const ok = r.chosen_index === r.correct_index;
            const q = attempt?.questions.find((x) => x.id === r.question_id);
            return (
              <View
                key={r.question_id}
                style={[
                  styles.review,
                  { backgroundColor: ok ? theme.successSoft : theme.dangerSoft },
                ]}
              >
                <View style={styles.reviewHead}>
                  <Ionicons
                    name={ok ? 'checkmark-circle' : 'information-circle'}
                    size={20}
                    color={ok ? theme.success : theme.danger}
                  />
                  <Text style={[typography.headline, { color: ok ? theme.success : theme.danger }]}>
                    {ok ? strings.quiz.correct : strings.quiz.incorrect}
                  </Text>
                </View>
                {q ? (
                  <>
                    <Text
                      style={[typography.headline, { color: theme.ink, marginTop: spacing.sm }]}
                    >
                      {q.text}
                    </Text>
                    <Text style={[typography.body, { color: theme.ink, marginTop: spacing.xs }]}>
                      {strings.quiz.yourAnswer(q.options[r.chosen_index] ?? '')}
                    </Text>
                    {ok ? null : (
                      <Text style={[typography.body, { color: theme.ink, marginTop: spacing.xs }]}>
                        {strings.quiz.rightAnswer(q.options[r.correct_index] ?? '')}
                      </Text>
                    )}
                  </>
                ) : null}
                <Text style={[typography.body, { color: theme.ink, marginTop: spacing.xs }]}>
                  {r.explanation}
                </Text>
              </View>
            );
          })}
        </View>
        <Button title={strings.quiz.done} onPress={() => router.back()} />
        <Button
          title={strings.quiz.retry}
          variant="tonal"
          onPress={() => {
            setResult(null);
            setAttempt(null);
            setAnswers({});
          }}
        />
      </>,
    );
  }

  if (attempt) {
    const total = attempt.questions.length;
    const q = attempt.questions[Math.min(index, total - 1)];
    if (!q) return null;
    const allAnswered = attempt.questions.every((x) => answers[x.id] !== undefined);

    const choose = (oi: number) => {
      const next = { ...answers, [q.id]: oi };
      setAnswers(next);
      if (advance.current) clearTimeout(advance.current);
      // Maju ke soal berikutnya yang belum dijawab, memutar bila perlu.
      const target =
        attempt.questions
          .map((_, i) => (index + 1 + i) % total)
          .find((i) => next[attempt.questions[i]!.id] === undefined) ?? -1;
      if (target >= 0) advance.current = setTimeout(() => setIndex(target), 300);
    };

    return frame(
      topicName ? `Kuis: ${topicName}` : 'Kuis',
      <>
        <View style={styles.segments}>
          {attempt.questions.map((x, i) => (
            <Pressable
              key={x.id}
              onPress={() => setIndex(i)}
              hitSlop={{ top: 12, bottom: 12 }}
              accessibilityRole="button"
              accessibilityLabel={`Soal ${i + 1}`}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    i <= index || answers[x.id] !== undefined ? theme.primary : theme.border,
                },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.count, { color: theme.muted }]}>
          {`Soal ${index + 1} dari ${total}`}
        </Text>
        <Text style={[styles.question, { color: theme.ink }]} accessibilityRole="header">
          {q.text}
        </Text>
        <View style={{ gap: 16, marginTop: -3 }}>
          {q.options.map((opt, oi) => {
            const selected = answers[q.id] === oi;
            return (
              <Pressable
                key={oi}
                onPress={() => choose(oi)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${LETTERS[oi] ?? oi + 1}. ${opt}`}
                style={[
                  styles.option,
                  {
                    backgroundColor: selected ? theme.primarySoft : theme.surface,
                    borderColor: selected ? theme.primary : theme.outline,
                    borderWidth: selected ? 2 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.letter,
                    { backgroundColor: selected ? theme.primary : theme.surfaceAlt },
                  ]}
                >
                  <Text
                    style={[styles.letterText, { color: selected ? theme.onPrimary : theme.ink }]}
                  >
                    {LETTERS[oi] ?? oi + 1}
                  </Text>
                </View>
                <Text style={[styles.optionText, { color: theme.ink }]}>{opt}</Text>
              </Pressable>
            );
          })}
        </View>
        {error ? <Text style={[typography.footnote, { color: theme.danger }]}>{error}</Text> : null}
        {allAnswered ? (
          <Button title={strings.quiz.submit} onPress={submit} loading={busy} />
        ) : null}
      </>,
    );
  }

  return frame(
    strings.learn.startQuiz,
    preparing ? (
      timedOut ? (
        <EmptyState
          icon="time-outline"
          title={strings.quiz.stillPreparing}
          actionLabel={strings.quiz.retry}
          onAction={() => {
            setTimedOut(false);
            quizQuery.refetch();
          }}
        />
      ) : (
        <View style={{ alignItems: 'center', paddingTop: spacing.xl, gap: spacing.lg }}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text
            accessibilityLiveRegion="polite"
            style={[typography.title, { color: theme.ink, textAlign: 'center' }]}
          >
            {strings.quiz.preparing}
          </Text>
        </View>
      )
    ) : quizQuery.data ? (
      <View style={{ alignItems: 'center', paddingTop: spacing.xl }}>
        <IconBadge name="help-circle" color={theme.primary} bg={theme.primarySoft} size={88} />
        <Text
          style={[
            typography.largeTitle,
            { color: theme.ink, marginTop: spacing.xl, textAlign: 'center' },
          ]}
        >
          {quizQuery.data.title}
        </Text>
        <Text
          style={[
            typography.body,
            { color: theme.muted, marginTop: spacing.sm, marginBottom: spacing.xl },
          ]}
        >
          {quizQuery.data.question_count} soal
        </Text>
        {error ? (
          <Text style={[typography.footnote, { color: theme.danger, marginBottom: spacing.md }]}>
            {error}
          </Text>
        ) : null}
        <View style={{ alignSelf: 'stretch' }}>
          <Button title="Mulai" icon="play" onPress={begin} loading={busy} />
        </View>
      </View>
    ) : quizQuery.isError ? (
      <EmptyState icon="help-circle-outline" title={strings.learn.quizUnavailable} />
    ) : null,
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 16 },
  segments: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  count: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  question: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 32, marginBottom: 2 },
  option: {
    minHeight: 54,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  letter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  optionText: { flex: 1, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  review: { borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.sm },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
