// Format image URL using direct CDN domain
export const formatImageUrl = (imageUrl) => {
  if (!imageUrl) return '';
  const trimmed = String(imageUrl).trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://phimimg.com/${trimmed.replace(/^\/+/, '')}`;
};

// Strip HTML tags and decode HTML entities safely for movie descriptions
export const stripHtml = (html) => {
  if (!html) return '';
  const normalized = String(html)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*p\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = normalized;
    return textarea.value.replace(/\n{3,}/g, '\n\n').trim();
  }

  return normalized
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

// Get quality label from movie data
export const getQualityLabel = (movie) => {
  return movie.quality || movie.lang || 'HD';
};

// Save to localStorage
export const saveToLocalStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Error saving to localStorage:', error);
  }
};

// Get from localStorage
export const getFromLocalStorage = (key, defaultValue = null) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return defaultValue;
  }
};

// Save watch progress
export const saveWatchProgress = (movieSlug, episodeIndex, currentTime) => {
  const progress = getFromLocalStorage('watchProgress', {});
  progress[movieSlug] = {
    episodeIndex,
    currentTime,
    timestamp: Date.now()
  };
  saveToLocalStorage('watchProgress', progress);
};

// Get watch progress
export const getWatchProgress = (movieSlug) => {
  const progress = getFromLocalStorage('watchProgress', {});
  return progress[movieSlug] || null;
};

// Format duration (seconds to HH:MM:SS)
export const formatDuration = (seconds) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Debounce function
export const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};
