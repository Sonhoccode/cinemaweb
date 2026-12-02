import React, { useRef, useEffect, forwardRef, useImperativeHandle, useState } from 'react';
import { createPortal } from 'react-dom';
import Hls from 'hls.js';
import Plyr from 'plyr';
import 'plyr/dist/plyr.css';
import { useI18n } from '../../i18n';

const readStorage = (key, fallback) => {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

const VideoPlayer = forwardRef(
  ({ src, onStateChange, onReady, onError, syncAutoPlay = true, initialTime = 0 }, ref) => {
    const { t } = useI18n();
    const mountRef = useRef(null);
    const playerRef = useRef(null);
    const hlsRef = useRef(null);

    const onStateChangeRef = useRef(onStateChange);
    useEffect(() => {
      onStateChangeRef.current = onStateChange;
    }, [onStateChange]);

    const onReadyRef = useRef(onReady);
    useEffect(() => {
      onReadyRef.current = onReady;
    }, [onReady]);

    const onErrorRef = useRef(onError);
    useEffect(() => {
      onErrorRef.current = onError;
    }, [onError]);

    const syncAutoPlayRef = useRef(syncAutoPlay);
    useEffect(() => {
      syncAutoPlayRef.current = syncAutoPlay;
    }, [syncAutoPlay]);

    const initialTimeRef = useRef(initialTime);
    useEffect(() => {
      initialTimeRef.current = initialTime;
    }, [initialTime]);

    const [showSettings, setShowSettings] = useState(false);
    const [seekTime, setSeekTime] = useState(() => parseInt(readStorage('player_seek_time', '10'), 10) || 10);
    const [autoPlay, setAutoPlay] = useState(() => readStorage('player_auto_play', 'false') === 'true');
    const [plyrContainer, setPlyrContainer] = useState(null);
    const [isLoadingStream, setIsLoadingStream] = useState(true);
    const [hasStreamError, setHasStreamError] = useState(false);
    const [retryTick, setRetryTick] = useState(0);

    const seekTimeRef = useRef(seekTime);
    useEffect(() => {
      seekTimeRef.current = seekTime;
      if (playerRef.current) {
        playerRef.current.config.seekTime = seekTime;
      }
    }, [seekTime]);

    useImperativeHandle(ref, () => ({
      play: async () => {
        const player = playerRef.current;
        if (!player) return false;
        try {
          const playPromise = player.play();
          if (playPromise && playPromise.then) await playPromise;
          return true;
        } catch {
          try {
            player.muted = true;
            const retryPromise = player.play();
            if (retryPromise && retryPromise.then) await retryPromise;
            return true;
          } catch (retryError) {
            console.error('VideoPlayer: Play blocked', retryError);
            return false;
          }
        }
      },
      pause: () => {
        playerRef.current?.pause();
      },
      seek: (time) => {
        if (playerRef.current && Number.isFinite(time)) {
          playerRef.current.currentTime = time;
        }
      },
      get currentTime() {
        return playerRef.current?.currentTime ?? 0;
      },
      set currentTime(time) {
        if (playerRef.current && Number.isFinite(time)) {
          playerRef.current.currentTime = time;
        }
      },
      getCurrentTime: () => playerRef.current?.currentTime ?? 0,
      getDuration: () => playerRef.current?.duration ?? 0,
      isPlaying: () => Boolean(playerRef.current?.playing),
      isPaused: () => Boolean(playerRef.current?.paused ?? true),
    }));

    const handleSeekTimeChange = (time) => {
      setSeekTime(time);
      writeStorage('player_seek_time', time);
    };

    const handleAutoPlayChange = () => {
      const newValue = !autoPlay;
      setAutoPlay(newValue);
      writeStorage('player_auto_play', newValue);
    };

    useEffect(() => {
      if (initialTime > 0 && playerRef.current) {
        const current = playerRef.current.currentTime || 0;
        if (current < 5 || Math.abs(current - initialTime) > 1) {
          playerRef.current.currentTime = initialTime;
          if (syncAutoPlay) {
            try {
              const p = playerRef.current.play();
              if (p && p.catch) p.catch(() => {});
            } catch {
              // Ignore autoplay block
            }
          }
        }
      }
    }, [initialTime, syncAutoPlay]);

    useEffect(() => {
      const host = mountRef.current;
      if (!src || !host) return;

      let isCancelled = false;
      let loadTimer = null;

      setIsLoadingStream(true);
      setHasStreamError(false);

      const clearLoadTimer = () => {
        if (loadTimer) {
          clearTimeout(loadTimer);
          loadTimer = null;
        }
      };

      const teardownActiveInstances = () => {
        clearLoadTimer();
        if (hlsRef.current) {
          try {
            hlsRef.current.destroy();
          } catch {
            // ignore
          }
          hlsRef.current = null;
        }
        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            // ignore
          }
          playerRef.current = null;
        }
        setPlyrContainer(null);
        host.innerHTML = '';
      };

      const createVideoElement = () => {
        host.innerHTML = '';
        const el = document.createElement('video');
        el.className = 'w-full h-full';
        el.playsInline = true;
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', 'true');
        el.preload = 'auto';
        host.appendChild(el);
        return el;
      };

      const failStream = () => {
        if (isCancelled) return;
        clearLoadTimer();
        setIsLoadingStream(false);
        setHasStreamError(true);
        onErrorRef.current?.();
      };

      const initPlyrInstance = (videoEl, qualities = [], onQualityChange = null) => {
        if (isCancelled || playerRef.current) return playerRef.current;

        const hasQualityMenu = qualities.length > 1 && typeof onQualityChange === 'function';
        const plyrOptions = {
          iconUrl: '/plyr.svg',
          loadSprite: true,
          seekTime: seekTimeRef.current,
          controls: [
            'play-large',
            'restart',
            'rewind',
            'play',
            'fast-forward',
            'progress',
            'current-time',
            'duration',
            'mute',
            'volume',
            'captions',
            'settings',
            'fullscreen',
          ],
          fullscreen: { enabled: true, fallback: true, iosNative: true },
          settings: hasQualityMenu ? ['quality', 'speed'] : ['speed'],
          speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 2] },
          keyboard: { focused: true, global: true },
          autoplay: false,
          clickToPlay: false,
          hideControls: true,
          resetOnEnd: true,
        };

        if (hasQualityMenu) {
          plyrOptions.quality = {
            default: 0,
            options: qualities,
            forced: true,
            onChange: onQualityChange,
          };
          plyrOptions.i18n = {
            qualityLabel: { 0: 'Auto' },
          };
        }

        const player = new Plyr(videoEl, plyrOptions);
        playerRef.current = player;

        player.once('ready', () => {
          if (isCancelled) return;
          if (initialTimeRef.current > 0) {
            player.currentTime = initialTimeRef.current;
          }
          onReadyRef.current?.();
        });

        player.on('play', () => onStateChangeRef.current?.('play', player.currentTime));
        player.on('pause', () => onStateChangeRef.current?.('pause', player.currentTime));
        player.on('seeked', () => onStateChangeRef.current?.('seek', player.currentTime));
        player.on('timeupdate', () => onStateChangeRef.current?.('timeupdate', player.currentTime));

        setPlyrContainer(player.elements.container);
        return player;
      };

      const tryAutoStart = (videoEl) => {
        if (!syncAutoPlayRef.current || isCancelled) return;
        try {
          const playPromise = videoEl.play();
          if (playPromise && playPromise.catch) {
            playPromise.catch(() => {
              // Autoplay blocked by browser policy; user can click the big Play button with sound enabled
            });
          }
        } catch {
          // Ignore synchronous play errors
        }
      };

      const probeVideo = document.createElement('video');
      const canPlayNativeHls = Boolean(
        probeVideo.canPlayType('application/vnd.apple.mpegurl') ||
          probeVideo.canPlayType('audio/mpegurl')
      );
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const isAppleSafari =
        canPlayNativeHls &&
        /Safari/i.test(ua) &&
        !/Chrome|CriOS|Chromium|Edg|OPR|FxiOS|Firefox/i.test(ua);

      const startNativeHls = (allowHlsFallback) => {
        if (isCancelled) return;
        teardownActiveInstances();
        const videoEl = createVideoElement();
        let metadataLoaded = false;

        initPlyrInstance(videoEl);

        const handleReadyData = () => {
          if (isCancelled || metadataLoaded) return;
          metadataLoaded = true;
          clearLoadTimer();
          setIsLoadingStream(false);
          if (initialTimeRef.current > 0) {
            videoEl.currentTime = initialTimeRef.current;
          }
          tryAutoStart(videoEl);
        };

        const handleNativeError = () => {
          if (isCancelled) return;
          clearLoadTimer();
          if (allowHlsFallback && Hls.isSupported()) {
            startHlsJs(false);
          } else {
            failStream();
          }
        };

        videoEl.addEventListener('loadedmetadata', handleReadyData);
        videoEl.addEventListener('canplay', handleReadyData);
        videoEl.addEventListener('error', handleNativeError);

        loadTimer = setTimeout(() => {
          if (!metadataLoaded && videoEl.readyState < 1) {
            handleNativeError();
          }
        }, 12000);

        videoEl.src = src;
        videoEl.load();
      };

      const startHlsJs = (allowNativeFallback) => {
        if (isCancelled) return;
        teardownActiveInstances();
        const videoEl = createVideoElement();

        let manifestReady = false;
        let networkRetries = 0;
        let mediaRetries = 0;

        let hls;
        const hlsConfig = {
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 90,
          maxBufferLength: 30,
          manifestLoadingTimeOut: 6000,
          manifestLoadingMaxRetry: 1,
          levelLoadingTimeOut: 6000,
          levelLoadingMaxRetry: 1,
          fragLoadingTimeOut: 10000,
          fragLoadingMaxRetry: 2,
        };
        try {
          hls = new Hls(hlsConfig);
        } catch {
          hls = new Hls({ ...hlsConfig, enableWorker: false });
        }
        hlsRef.current = hls;

        const updateQuality = (newQuality) => {
          if (!hlsRef.current) return;
          if (newQuality === 0) {
            hlsRef.current.currentLevel = -1;
          } else {
            hlsRef.current.levels.forEach((level, levelIndex) => {
              if (level.height === newQuality) {
                hlsRef.current.currentLevel = levelIndex;
              }
            });
          }
        };

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (isCancelled) return;
          manifestReady = true;
          clearLoadTimer();

          const heights = [
            ...new Set((hls.levels || []).map((l) => l.height).filter(Boolean)),
          ].sort((a, b) => b - a);
          const availableQualities = heights.length > 0 ? [0, ...heights] : [];

          try {
            initPlyrInstance(videoEl, availableQualities, updateQuality);
          } catch (err) {
            console.error('VideoPlayer: Plyr init failed, using native controls', err);
            videoEl.controls = true;
          }
          setIsLoadingStream(false);
          tryAutoStart(videoEl);
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (isCancelled || !data?.fatal) return;

          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            if (manifestReady && networkRetries < 1) {
              networkRetries += 1;
              hls.startLoad();
              return;
            }
            if (allowNativeFallback && canPlayNativeHls) {
              startNativeHls(false);
            } else {
              failStream();
            }
            return;
          }

          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            if (mediaRetries === 0) {
              mediaRetries += 1;
              hls.recoverMediaError();
              return;
            }
            if (mediaRetries === 1) {
              mediaRetries += 1;
              hls.swapAudioCodec();
              hls.recoverMediaError();
              return;
            }
            failStream();
            return;
          }

          if (allowNativeFallback && canPlayNativeHls) {
            startNativeHls(false);
          } else {
            failStream();
          }
        });

        loadTimer = setTimeout(() => {
          if (!manifestReady) {
            if (allowNativeFallback && canPlayNativeHls) {
              startNativeHls(false);
            } else {
              failStream();
            }
          }
        }, 7000);

        hls.loadSource(src);
        hls.attachMedia(videoEl);
      };

      if (isAppleSafari) {
        startNativeHls(true);
      } else if (Hls.isSupported()) {
        startHlsJs(true);
      } else if (canPlayNativeHls) {
        startNativeHls(false);
      } else {
        failStream();
      }

      return () => {
        isCancelled = true;
        teardownActiveInstances();
      };
    }, [src, retryTick]);

    useEffect(() => {
      if (!plyrContainer) return;
      if (showSettings) {
        plyrContainer.classList.add('plyr-settings-open');
      } else {
        plyrContainer.classList.remove('plyr-settings-open');
      }
    }, [showSettings, plyrContainer]);

    const renderCustomControls = () => {
      const settingsOverlay = showSettings ? (
        <div
          className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 animate-fadeIn"
          onClick={(e) => {
            e.stopPropagation();
            setShowSettings(false);
          }}
          style={{ touchAction: 'none' }}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 w-full max-w-sm border border-gray-700 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowSettings(false);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                />
              </svg>
              {t('video.settingsTitle')}
            </h3>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">{t('video.seekLabel')}</label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 15, 30].map((time) => (
                    <button
                      key={time}
                      onClick={() => handleSeekTimeChange(time)}
                      className={`py-2 px-1 rounded text-sm font-medium transition-colors ${
                        seekTime === time
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      {time}s
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-gray-700 pt-4">
                <div>
                  <span className="block text-sm font-medium text-gray-300">{t('video.autoNext')}</span>
                  <span className="text-xs text-gray-500">{t('video.autoNextHint')}</span>
                </div>
                <button
                  onClick={handleAutoPlayChange}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    autoPlay ? 'bg-blue-600' : 'bg-gray-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      autoPlay ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null;

      const settingsButton = (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowSettings(!showSettings);
          }}
          className="custom-settings-btn absolute top-4 right-4 z-[90] p-2 bg-black/50 hover:bg-black/80 text-white rounded-full transition-all"
          title={t('video.settingsButtonTitle')}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </button>
      );

      return (
        <>
          {plyrContainer?.isConnected ? createPortal(settingsButton, plyrContainer) : null}
          {settingsOverlay && createPortal(settingsOverlay, document.body)}
        </>
      );
    };

    const handleWrapperClick = (e) => {
      if (
        e.target.tagName === 'BUTTON' ||
        e.target.tagName === 'INPUT' ||
        e.target.closest('button') ||
        e.target.closest('.plyr__controls') ||
        e.target.closest('.custom-settings-btn') ||
        e.target.closest('.custom-center-btn')
      ) {
        return;
      }

      if (showSettings) {
        setShowSettings(false);
      }
    };

    return (
      <div
        className="w-full aspect-video bg-black rounded-xl overflow-hidden shadow relative z-20 group cursor-pointer"
        onClickCapture={handleWrapperClick}
      >
        <style>{`
          .plyr {
            --plyr-color-main: #3b82f6;
            --plyr-video-background: #000;
            --plyr-menu-background: #1f2937;
            --plyr-menu-color: #fff;
            --plyr-menu-border-color: #374151;
            font-family: inherit;
            width: 100%;
            height: 100%;
          }
          .plyr__video-wrapper {
            height: 100%;
          }
          .plyr__control--overlaid {
            background: rgba(59, 130, 246, 0.85) !important;
            color: #fff !important;
            z-index: 30 !important;
          }
          .plyr--paused .plyr__control--overlaid {
            display: block !important;
            opacity: 1 !important;
            visibility: visible !important;
          }
          .plyr__control:hover {
            background: #3b82f6 !important;
            color: #fff !important;
          }
          .plyr--fullscreen-active {
            z-index: 9999 !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
          }
          .custom-settings-btn {
            opacity: 1;
            visibility: visible;
            transition: opacity 0.3s ease;
          }
          .plyr--hide-controls .custom-settings-btn {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
          }
          .plyr-settings-open .plyr__controls,
          .plyr-settings-open .custom-settings-btn {
            opacity: 1 !important;
            visibility: visible !important;
            pointer-events: auto !important;
          }
          @media (orientation: portrait) and (max-width: 768px) {
            .plyr .plyr__controls,
            .plyr--hide-controls .plyr__controls,
            .custom-settings-btn,
            .plyr--hide-controls .custom-settings-btn {
              opacity: 1 !important;
              visibility: visible !important;
              pointer-events: auto !important;
              display: flex !important;
              transform: translateY(0) !important;
            }
          }
        `}</style>

        <div ref={mountRef} className="w-full h-full" />

        {isLoadingStream && !hasStreamError && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/70 pointer-events-none">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-gray-300 font-medium">{t('video.loadingStream')}</span>
          </div>
        )}

        {hasStreamError && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-black/90 px-6 text-center">
            <p className="text-sm sm:text-base text-gray-300 max-w-md">{t('video.streamError')}</p>
            <button
              type="button"
              onClick={() => setRetryTick((prev) => prev + 1)}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              {t('video.retry')}
            </button>
          </div>
        )}

        {renderCustomControls()}
      </div>
    );
  }
);

export default VideoPlayer;
