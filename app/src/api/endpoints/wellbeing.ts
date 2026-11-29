import { api } from '../client';
import { unwrap } from '../unwrap';

export type Checkin = { date: string; mood: number; energy: number; sleep: number; stress: number };

export async function postCheckin(input: {
  date?: string;
  mood: number;
  energy: number;
  sleep: number;
  stress: number;
  note?: string;
}) {
  return unwrap(await api.POST('/api/v1/checkins', { body: input }));
}

export async function listCheckins(from: string, to: string): Promise<{ items: Checkin[] }> {
  return unwrap(await api.GET('/api/v1/checkins', { params: { query: { from, to } } }));
}

export type Trend = {
  days: Checkin[];
  averages: {
    mood: number | null;
    energy: number | null;
    sleep: number | null;
    stress: number | null;
  };
  streak: number;
  flags: string[];
};

export async function getTrend(days = 7): Promise<Trend> {
  return unwrap(await api.GET('/api/v1/wellbeing/trend', { params: { query: { days } } }));
}

export type TopicSummary = {
  id: string;
  title: string;
  summary: string;
  category: string;
  est_read_min: number;
  version: number;
};

export async function listTopics(category?: string): Promise<{ items: TopicSummary[] }> {
  return unwrap(await api.GET('/api/v1/health-topics', { params: { query: { category } } }));
}

export type TopicDetail = TopicSummary & { body_md: string; risk_codes: string[] };

export async function getTopic(id: string): Promise<TopicDetail> {
  return unwrap(await api.GET('/api/v1/health-topics/{id}', { params: { path: { id } } }));
}

export type Recommendation = {
  topic_id: string;
  title: string;
  summary: string;
  score: number;
  reason: string;
};

export async function getRecommendations(): Promise<{ items: Recommendation[] }> {
  return unwrap(await api.GET('/api/v1/literacy/recommendations', {}));
}

export async function markTopicProgress(topicId: string): Promise<void> {
  const res = await api.POST('/api/v1/literacy/progress', { body: { topic_id: topicId } });
  if (res.error) unwrap(res);
}

export async function listTopicProgress(): Promise<{
  items: { topic_id: string; completed_at: string }[];
}> {
  return unwrap(await api.GET('/api/v1/literacy/progress', {}));
}

export async function listQuizResults(topicId?: string) {
  return unwrap(
    await api.GET('/api/v1/literacy/results', { params: { query: { topic_id: topicId } } }),
  );
}
