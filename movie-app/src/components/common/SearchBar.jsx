import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useI18n } from '../../i18n';

function SearchBar() {
  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const requestIdRef = useRef(0);
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const trimmed = keyword.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      setIsOpen(false);
      return;
    }

    const currentRequestId = ++requestIdRef.current;
    setIsSearching(true);
    setIsOpen(true);

    const timer = setTimeout(async () => {
      try {
        const data = await api.searchMovies(trimmed, 1);
        if (requestIdRef.current !== currentRequestId) return;
        setSuggestions((data.movies || []).slice(0, 6));
      } catch {
        if (requestIdRef.current !== currentRequestId) return;
        setSuggestions([]);
      } finally {
        if (requestIdRef.current === currentRequestId) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [keyword]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = keyword.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
      setKeyword('');
      setSuggestions([]);
      setIsOpen(false);
    }
  };

  const handleSelectMovie = (slug) => {
    navigate(`/movie/${slug}`);
    setKeyword('');
    setSuggestions([]);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form className="relative w-full" onSubmit={handleSubmit}>
        <div className="relative group">
          <input
            type="text"
            className="w-full bg-primary-lighter border border-white/10 rounded-full py-2.5 pl-5 pr-12 text-sm text-white placeholder-gray-500 outline-none transition-all duration-300 focus:border-accent-cyan/50 focus:bg-primary-dark focus:shadow-[0_0_15px_rgba(0,217,255,0.1)] group-hover:border-white/20"
            placeholder={t('search.placeholder')}
            value={keyword}
            onFocus={() => {
              if (keyword.trim().length >= 2) setIsOpen(true);
            }}
            onChange={(e) => setKeyword(e.target.value)}
            autoComplete="off"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1.5 p-1.5 rounded-full bg-transparent text-gray-400 hover:bg-white/10 hover:text-white transition-all duration-300"
            aria-label={t('search.placeholder')}
          >
            {isSearching ? (
              <span className="block w-4 h-4 border-2 border-accent-cyan border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            )}
          </button>
        </div>
      </form>

      {isOpen && keyword.trim().length >= 2 && (
        <div className="absolute left-0 right-0 mt-2 bg-primary-lighter border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50">
          {isSearching ? (
            <div className="px-4 py-4 text-sm text-gray-400 text-center">
              {t('search.searching')}
            </div>
          ) : suggestions.length > 0 ? (
            <>
              <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                {suggestions.map((movie) => (
                  <button
                    key={movie._id || movie.slug}
                    type="button"
                    onClick={() => handleSelectMovie(movie.slug)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-white/5 transition-colors"
                  >
                    <img
                      src={api.getImageUrl(movie.poster_url || movie.thumb_url)}
                      alt={movie.name}
                      className="w-10 h-14 object-cover rounded bg-gray-800 shrink-0"
                      loading="lazy"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{movie.name}</p>
                      <p className="text-xs text-gray-400 truncate">{movie.origin_name}</p>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-400">
                        {movie.year && <span>{movie.year}</span>}
                        {movie.quality && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-600/20 text-accent-cyan font-semibold">
                            {movie.quality}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full px-4 py-2.5 text-xs font-semibold text-accent-cyan bg-black/20 hover:bg-white/5 border-t border-white/10 transition-colors text-center"
              >
                {t('search.viewAllResults', { keyword: keyword.trim() })}
              </button>
            </>
          ) : (
            <div className="px-4 py-4 text-sm text-gray-400 text-center">
              {t('search.noResults')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchBar;
