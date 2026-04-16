import { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';

interface AudioPlayerProps {
  audioUrl: string;
  replayLimit?: number;
  onReplayLimitReached?: () => void;
  autoPlay?: boolean;
}

export default function AudioPlayer({
  audioUrl,
  replayLimit,
  onReplayLimitReached,
  autoPlay = true,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playCount, setPlayCount] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const startTimeRef = useRef<number>(0);

  const replaysLeft = replayLimit !== undefined ? Math.max(0, replayLimit - playCount) : null;
  const isLimitReached = replayLimit !== undefined && playCount >= replayLimit;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    setIsLoading(true);
    setHasError(false);
    setCurrentTime(0);
    setDuration(0);
    setPlayCount(0);
    setIsPlaying(false);

    const onLoaded = () => {
      setDuration(audio.duration || 0);
      setIsLoading(false);
      if (autoPlay) {
        audio.play().catch(() => setHasError(false)); // Autoplay may be blocked
      }
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onEnded = () => setIsPlaying(false);
    const onError = () => { setHasError(true); setIsLoading(false); };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, [audioUrl, autoPlay]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || isLimitReached) {
      if (isLimitReached) onReplayLimitReached?.();
      return;
    }

    if (isPlaying) {
      audio.pause();
    } else {
      if (audio.ended || audio.currentTime === 0) {
        setPlayCount(c => c + 1);
      }
      audio.play().catch(console.error);
    }
  }, [isPlaying, isLimitReached, onReplayLimitReached]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const time = parseFloat(e.target.value);
    audio.currentTime = time;
    setCurrentTime(time);
  };

  const formatTime = (s: number) => {
    if (!isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Waveform bars (static SVG decorative)
  const barHeights = [40, 60, 80, 55, 90, 70, 45, 85, 65, 75, 50, 88, 62, 78, 55];

  return (
    <div
      className="card p-5 w-full"
      style={{ background: 'var(--color-surface)' }}
    >
      <audio ref={audioRef} src={audioUrl} preload="auto" />

      {hasError ? (
        <div className="text-center py-6" style={{ color: 'var(--color-text-secondary)' }}>
          <div className="text-3xl mb-2">🎵</div>
          <p className="text-sm font-body">
            Audio file not found.<br />
            <span className="opacity-60 text-xs">Add MP3 to <code className="font-mono">backend/uploads/audio/</code></span>
          </p>
        </div>
      ) : (
        <>
          {/* Waveform visualization */}
          <div className="flex items-center justify-center gap-0.5 mb-4 h-12">
            {barHeights.map((h, i) => (
              <motion.div
                key={i}
                className="rounded-full w-1.5"
                style={{
                  background: isPlaying
                    ? 'var(--color-primary)'
                    : 'var(--color-border)',
                  height: `${h}%`,
                }}
                animate={isPlaying ? {
                  scaleY: [1, 0.4 + Math.random() * 0.6, 1],
                } : { scaleY: 0.4 }}
                transition={{
                  repeat: isPlaying ? Infinity : 0,
                  duration: 0.4 + (i % 5) * 0.1,
                  delay: i * 0.03,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </div>

          {/* Time display */}
          <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--color-text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>
            <span>{formatTime(currentTime)}</span>
            <span>{isLoading ? '...' : formatTime(duration)}</span>
          </div>

          {/* Seek bar */}
          <div className="relative mb-4">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
              aria-label="Seek audio"
            />
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between">
            <div /> {/* spacer */}

            {/* Play/Pause button */}
            <motion.button
              onClick={togglePlay}
              disabled={isLoading || (isLimitReached && !isPlaying)}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.93 }}
              className="w-14 h-14 rounded-full flex items-center justify-center disabled:opacity-40"
              style={{
                background: 'var(--color-primary)',
                color: 'white',
                boxShadow: '0 4px 14px rgba(26,71,49,0.4)',
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isLoading ? (
                <svg className="animate-spin" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
              ) : isPlaying ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '2px' }}>
                  <polygon points="5,3 19,12 5,21" />
                </svg>
              )}
            </motion.button>

            {/* Replay counter */}
            <div className="text-right">
              {replaysLeft !== null && (
                <span
                  className="text-xs font-body px-2 py-1 rounded-pill"
                  style={{
                    background: replaysLeft === 0 ? 'rgba(239,68,68,0.12)' : 'rgba(26,71,49,0.10)',
                    color: replaysLeft === 0 ? 'var(--color-error)' : 'var(--color-primary)',
                    fontWeight: 600,
                  }}
                >
                  {replaysLeft === 0 ? 'No replays left' : `▶ ${replaysLeft} replay${replaysLeft !== 1 ? 's' : ''} left`}
                </span>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
