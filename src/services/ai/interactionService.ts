import { apiClient } from '../apiClient';

export type InteractionEventType =
  | 'MOVIE_VIEWED'
  | 'MOVIE_SEARCHED'
  | 'WISHLIST_ADDED'
  | 'TICKET_BOOKED'
  | 'POSITIVE_RATING';

export interface TrackInteractionPayload {
  tmdbId?: number;
  movieId?: number;
  eventType: InteractionEventType;
  city?: string;
}

/**
 * Fire-and-forget user behaviour tracking for CineX AI recommendations.
 * Never throws or blocks UI navigation.
 */
export function trackInteraction(payload: TrackInteractionPayload): void {
  apiClient.post('/api/interactions', payload).catch(() => {
    // Non-blocking telemetry; ignore network errors
  });
}
