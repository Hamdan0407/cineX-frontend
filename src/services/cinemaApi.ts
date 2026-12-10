import { api } from "../api/apiClient";
import { coerceJsonPayload, parseTmdbPayload, type BookableMovieDto, type TrailerMediaDto } from "../utils/movieUtils";
export type CityAvailability = {
  city: string;
  tmdbIds: number[];
  languages: string[];
};

export type CineXShow = {
  id: number;
  movieId: number;
  screenId: number;
  theatreId?: number;
  theatreName?: string;
  city?: string;
  screenName?: string;
  screeningLanguage?: string;
  movieTitle?: string;
  showTime: string;
  showDate: string;
  price: number;
  availableSeats: number;
};
export type GoogleTheatre = { placeId: string; name: string; address?: string; latitude?: number; longitude?: number; rating?: number; phoneNumber?: string; websiteUri?: string; googleMapsUri?: string; bookingEnabled: boolean };
export async function fetchGoogleTheatres(city: string): Promise<GoogleTheatre[]> {
  const res = await api.get<GoogleTheatre[]>(`/api/theatres?city=${encodeURIComponent(city)}`);
  return res.data || [];
}
export type MovieGluCinema = { cinema_id?: number; cinema_name?: string; address?: string; showings?: Record<string, { times?: Array<{ start_time?: string; end_time?: string }> }> };
export type MovieGluShowtimes = { film?: { film_name?: string }; cinemas?: MovieGluCinema[]; state?: string; message?: string };
export async function fetchMovieGluShowtimes(title: string, date: string): Promise<MovieGluShowtimes> {
  const res = await api.get<MovieGluShowtimes>(`/api/movieglu/showtimes/by-title?title=${encodeURIComponent(title)}&date=${encodeURIComponent(date)}`, { skipAuth: true });
  return res.data || {};
}
export type ExternalBookmyshowMovie = {
  id?: string; title?: string; city?: string; languages?: string[]; formats?: string[]; scrapedAt?: string; url?: string;
  priceFrom?: number; priceTo?: number; currency?: string; availability?: string;
  posterUrl?: string; description?: string; directors?: string[];
  cast?: Array<{ name?: string; imageUrl?: string; character?: string }>;
  showtimes?: Array<{ date?: string; time?: string; startAt?: string; cinemaName?: string; cinemaCode?: string; language?: string; format?: string; status?: string; prices?: Array<{ seatType?: string; price?: number; availability?: string }> }>;
};
export async function fetchExternalBookmyshowMovies(city: string, showtimeDays = 1): Promise<ExternalBookmyshowMovie[]> {
  const res = await api.get<ExternalBookmyshowMovie[]>(`/api/external/bookmyshow/movies?city=${encodeURIComponent(city)}&showtimeDays=${showtimeDays}&maxItems=20`, { skipAuth: true });
  return Array.isArray(res.data) ? res.data : [];
}

export type CitySearchResultDto = {
  id: string;
  name: string;
  normalizedName: string;
  state: string;
  country: string;
  cinexAvailable: boolean;
  landmarkId?: string | null;
};

export async function fetchCities(): Promise<CitySearchResultDto[]> {
  const res = await api.get<CitySearchResultDto[]>("/api/cities", { skipAuth: true });
  return res.data || [];
}

export async function fetchCityAvailability(city: string, language?: string): Promise<CityAvailability> {
  const langQuery = language && language !== "all" ? `&language=${encodeURIComponent(language)}` : "";
  const res = await api.get<CityAvailability>(
    `/api/shows/availability?city=${encodeURIComponent(city)}${langQuery}`,
    { skipAuth: true }
  );
  return res.data;
}

export async function fetchBookableMovies(city: string, language?: string): Promise<BookableMovieDto[]> {
  const langQuery = language && language !== "all" ? `&language=${encodeURIComponent(language)}` : "";
  const res = await api.get<BookableMovieDto[]>(
    `/api/shows/bookable-movies?city=${encodeURIComponent(city)}${langQuery}`,
    { skipAuth: true }
  );
  return res.data || [];
}

export async function fetchTmdbMovieDetails(tmdbId: number): Promise<Record<string, unknown>> {
  const res = await api.get<unknown>(`/api/tmdb/movie/${tmdbId}`, { skipAuth: true });
  return coerceJsonPayload<Record<string, unknown>>(res.data, {});
}

export async function fetchTmdbMovieCredits(tmdbId: number): Promise<Record<string, unknown>> {
  const res = await api.get<unknown>(`/api/tmdb/movie/${tmdbId}/credits`, { skipAuth: true });
  return coerceJsonPayload<Record<string, unknown>>(res.data, { cast: [], crew: [] });
}

export async function fetchTmdbSimilarMovies(tmdbId: number): Promise<any[]> {
  const res = await api.get<unknown>(`/api/tmdb/movie/${tmdbId}/similar`, { skipAuth: true });
  return parseTmdbPayload(res.data);
}

const showtimesCache = new Map<string, { data: CineXShow[]; timestamp: number }>();
const inFlightRequests = new Map<string, Promise<CineXShow[]>>();
const SHOWTIMES_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes cache

export function clearShowtimesCache(): void {
  showtimesCache.clear();
  inFlightRequests.clear();
}

export async function fetchShowsForTmdbMovie(
  tmdbId: number,
  city: string,
  language?: string,
  options?: { forceRefresh?: boolean }
): Promise<CineXShow[]> {
  const cacheKey = `${tmdbId}:${city}:${language || "all"}`;
  const now = Date.now();
  const cached = showtimesCache.get(cacheKey);

  if (!options?.forceRefresh && cached && now - cached.timestamp < SHOWTIMES_CACHE_TTL_MS) {
    return cached.data;
  }

  const existingRequest = inFlightRequests.get(cacheKey);
  if (!options?.forceRefresh && existingRequest) {
    return existingRequest;
  }

  const langQuery = language && language !== "all" ? `&language=${encodeURIComponent(language)}` : "";
  const requestPromise = api
    .get<CineXShow[]>(
      `/api/shows/tmdb/${tmdbId}?city=${encodeURIComponent(city)}${langQuery}`,
      { skipAuth: true }
    )
    .then((res) => {
      const data = res.data || [];
      showtimesCache.set(cacheKey, { data, timestamp: Date.now() });
      inFlightRequests.delete(cacheKey);
      return data;
    })
    .catch((err) => {
      inFlightRequests.delete(cacheKey);
      throw err;
    });

  inFlightRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

export async function searchCities(query: string): Promise<CitySearchResultDto[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }
  const res = await api.get<CitySearchResultDto[]>(
    `/api/cities/search?query=${encodeURIComponent(trimmed)}`,
    { skipAuth: true }
  );
  return res.data || [];
}

export async function fetchMovieTrailer(tmdbId: number): Promise<TrailerMediaDto> {
  const res = await api.get<TrailerMediaDto>(
    `/api/media/movies/${tmdbId}/trailer`,
    { skipAuth: true }
  );
  return res.data || { available: false, tmdbId };
}

export async function searchMoviesBackend(query: string, signal?: AbortSignal): Promise<any[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const res = await api.get<any[]>(
    `/api/search/movies?q=${encodeURIComponent(trimmed)}&size=20`,
    { skipAuth: true, signal }
  );
  return res.data || [];
}
