import React from 'react';
import type { RecommendationItem } from '../../services/ai/recommendationService';

interface RecommendationRowProps {
  title: string;
  items: RecommendationItem[];
  onSelectMovie: (tmdbId: number) => void;
}

export const RecommendationRow: React.FC<RecommendationRowProps> = ({
  title,
  items,
  onSelectMovie,
}) => {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section className="my-8" aria-label={title}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight text-white">{title}</h2>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {items.map((item) => (
          <button
            key={item.tmdbId}
            type="button"
            onClick={() => onSelectMovie(item.tmdbId)}
            className="group w-44 flex-shrink-0 text-left focus:outline-none"
          >
            <div className="aspect-[2/3] w-full overflow-hidden rounded-lg bg-zinc-900">
              {item.posterPath ? (
                <img
                  src={
                    item.posterPath.startsWith('http')
                      ? item.posterPath
                      : `https://image.tmdb.org/t/p/w342${item.posterPath}`
                  }
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
                  No Poster
                </div>
              )}
            </div>
            <p className="mt-2 truncate text-sm font-medium text-white">{item.title}</p>
            <p className="truncate text-xs text-zinc-400">{item.reason}</p>
          </button>
        ))}
      </div>
    </section>
  );
};
