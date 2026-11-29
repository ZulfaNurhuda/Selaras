import { api } from '../client';
import { unwrap } from '../unwrap';

export type QuizRef = { quiz_id: string; title: string; question_count: number; version: number };

// IL menjawab 202 { status: 'preparing' } selama soal masih dibuat.
export type QuizState = QuizRef & { status?: 'preparing' };

export async function getTopicQuiz(slug: string): Promise<QuizState> {
  return unwrap(
    await api.GET('/api/v1/topics/{slug}/quiz', { params: { path: { slug } } }),
  ) as QuizState;
}

export type AttemptStart = {
  attempt_id: string;
  quiz_id: string;
  questions: { id: string; text: string; options: string[] }[];
  expires_at: string;
};

export async function startQuizAttempt(quizId: string): Promise<AttemptStart> {
  return unwrap(await api.POST('/api/v1/quiz-attempts', { body: { quiz_id: quizId } }));
}

export type SubmitResult = {
  score: number;
  total: number;
  review: {
    question_id: string;
    chosen_index: number;
    correct_index: number;
    explanation: string;
  }[];
  saved: boolean;
};

export async function submitQuizAttempt(
  attemptId: string,
  topicSlug: string,
  answers: { question_id: string; option_index: number }[],
): Promise<SubmitResult> {
  const res = await api.POST('/api/v1/quiz-attempts/{id}/submit', {
    params: { path: { id: attemptId } },
    body: { topic_slug: topicSlug, answers },
  });
  const unwrapped = unwrap(res) as { data: SubmitResult };
  return unwrapped.data;
}
