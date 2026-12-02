import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import MovieGrid from './MovieGrid';
import { useI18n } from '../../i18n';

function RelatedMovies({ categorySlug, currentMovieSlug, limit = 10 }) {
  const { t } = useI18n();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!categorySlug) {
      setMovies([]);
      return;
    }

    let isCancelled = false;
    const loadRelated = async () => {
      setLoading(true);
      try {
        const data = await api.getMoviesByCategory(categorySlug, 1);
        if (isCancelled) return;
        const filtered = (data.movies || [])
          .filter((item) => item?.slug && item.slug !== currentMovieSlug)
          .slice(0, limit);
        setMovies(filtered);
      } catch (err) {
        if (!isCancelled) {
          console.error('Failed to load related movies:', err);
          setMovies([]);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    loadRelated();
    return () => {
      isCancelled = true;
    };
  }, [categorySlug, currentMovieSlug, limit]);

  if (!categorySlug || (!loading && movies.length === 0)) {
    return null;
  }

  return (
    <section className="mt-12">
      <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
        <span className="w-1 h-7 bg-blue-600 rounded-full" />
        {t('movie.relatedMovies')}
      </h3>
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {[...Array(5)].map((_, idx) => (
            <div key={idx} className="animate-pulse">
              <div className="aspect-[2/3] rounded-xl bg-white/10" />
            </div>
          ))}
        </div>
      ) : (
        <MovieGrid movies={movies} />
      )}
    </section>
  );
}

export default RelatedMovies;
