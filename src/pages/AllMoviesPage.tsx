import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MovieCard, type MovieCardMovie } from "../components/MovieCard";
import type { WishlistMovie } from "../utils/useWishlist";

const PAGE_SIZE = 24;

type BrowseMovie = MovieCardMovie & WishlistMovie;

type AllMoviesPageProps = {
  movies: BrowseMovie[];
  onSelectMovie: (movie: BrowseMovie) => void;
  isWishlisted: (movieId: number) => boolean;
  onToggleWishlist: (movie: BrowseMovie) => void;
};

export function AllMoviesPage({ movies, onSelectMovie, isWishlisted, onToggleWishlist }: AllMoviesPageProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [movies]);

  const visibleMovies = movies.slice(0, visibleCount);

  return (
    <div className="cx-page">
      <section className="cx-section">
        <div className="cx-section-head">
          <div>
            <h1 className="cx-all-movies-title">All Movies</h1>
            <p className="cx-all-movies-subtitle">Browse the complete now-playing catalog.</p>
          </div>
          <Link to="/" className="cx-section-link">Back to home</Link>
        </div>

        {movies.length === 0 ? (
          <p className="cx-empty-state">No movies are currently available. Please try again shortly.</p>
        ) : (
          <>
            <div className="cx-movie-grid" role="list" aria-label="All now playing movies">
              {visibleMovies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  onClick={() => onSelectMovie(movie)}
                  isWishlisted={isWishlisted(movie.id)}
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
            {visibleCount < movies.length && (
              <div className="cx-all-movies-more">
                <button type="button" className="cx-load-more-btn" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                  Load more movies
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
