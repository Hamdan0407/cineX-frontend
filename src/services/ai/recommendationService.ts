import { api } from '../../api/apiClient';

export interface RecommendationItem {
  movieId: number | null;
  tmdbId: number;
  title: string;
  genre: string;
  posterPath: string | null;
  score: number;
  strategy: string;
  reason: string;
}

export async function fetchPersonalizedRecommendations(city?: string): Promise<RecommendationItem[]> {
  const params = city ? `?city=${encodeURIComponent(city)}` : '';
  const res = await api.get<RecommendationItem[]>(`/api/recommendations/me${params}`);
  return res.data;
}

export async function fetchSimilarMovies(movieId: number): Promise<RecommendationItem[]> {
  const res = await api.get<RecommendationItem[]>(`/api/recommendations/similar/${movieId}`);
  return res.data;
}

export async function fetchTrendingRecommendations(city?: string): Promise<RecommendationItem[]> {
  const params = city ? `?city=${encodeURIComponent(city)}` : '';
  const res = await api.get<RecommendationItem[]>(`/api/recommendations/trending${params}`);
  return res.data;
}

export async function submitRecommendationFeedback(tmdbId: number, feedbackType: 'LIKE' | 'DISLIKE'): Promise<void> {
  await api.post('/api/recommendations/feedback', { tmdbId, feedbackType });
}
