import { forwardRef, useRef, useImperativeHandle, useState, useEffect } from 'react';
import { Play, Pause, Volume2, SkipBack, SkipForward } from 'lucide-react';
import { motion } from 'motion/react';

const AudioPlayer = forwardRef(({ src, isPlaying, onTogglePlay, className = '' }, ref) => {
  const audioRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [editingTime, setEditingTime] = useState(false);
  const [timeInput, setTimeInput] = useState('');
  const timeInputRef = useRef(null);

  useImperativeHandle(ref, () => ({
    play: () => audioRef.current?.play(),
    pause: () => audioRef.current?.pause(),
    seek: (time) => { if (audioRef.current) audioRef.current.currentTime = time; },
    skip: (seconds) => {
      if (audioRef.current) audioRef.current.currentTime = Math.max(0, Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + seconds));
    },
    get currentTime() { return audioRef.current?.currentTime || 0; },
    get duration() { return audioRef.current?.duration || 0; },
  }));

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration);
    const onEnded = () => onTogglePlay?.();
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, [onTogglePlay]);

  useEffect(() => {
    if (editingTime) timeInputRef.current?.focus();
  }, [editingTime]);

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    if (audioRef.current) {
      audioRef.current.currentTime = fraction * duration;
    }
  };

  const formatTime = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const parseTimeInput = (str) => {
    const parts = str.trim().split(':').map(Number);
    if (parts.some(isNaN)) return null;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    const n = Number(str);
    return isNaN(n) ? null : n;
  };

  const handleTimeClick = () => {
    setTimeInput(formatTime(currentTime));
    setEditingTime(true);
  };

  const handleTimeCommit = () => {
    const parsed = parseTimeInput(timeInput);
    if (parsed !== null && audioRef.current) {
      const clamped = Math.max(0, Math.min(duration || 0, parsed));
      audioRef.current.currentTime = clamped;
    }
    setEditingTime(false);
  };

  const handleTimeKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handleTimeCommit(); }
    if (e.key === 'Escape') { setEditingTime(false); }
  };

  return (
    <div data-tour="audio-player" className={`bg-bg-secondary rounded-2xl p-5 shadow-sm border border-border-secondary ${className}`}>
      <audio ref={audioRef} src={src} className="hidden" />

      {/* Main controls */}
      <div className="flex items-center gap-4 mb-4">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onTogglePlay}
          className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-white hover:bg-accent-hover transition-colors shadow-md"
          aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
        >
          {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
        </motion.button>

        <div className="flex-1">
          {/* Seek bar */}
          <div
            className="group relative h-2 bg-bg-tertiary rounded-full cursor-pointer"
            onClick={handleSeek}
            role="progressbar"
            aria-valuenow={(duration ? (currentTime / duration) * 100 : 0)}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              className="h-full bg-accent rounded-full relative transition-all duration-100"
              style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-accent rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md" />
            </div>
          </div>

          {/* Time display */}
          <div className="flex justify-between text-xs text-text-tertiary mt-1.5 font-mono tabular-nums">
            {/* Editable current time */}
            {editingTime ? (
              <input
                ref={timeInputRef}
                type="text"
                value={timeInput}
                onChange={e => setTimeInput(e.target.value)}
                onBlur={handleTimeCommit}
                onKeyDown={handleTimeKeyDown}
                className="w-20 bg-bg-tertiary border border-accent/50 rounded px-1.5 py-0.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="M:SS"
              />
            ) : (
              <button
                onClick={handleTimeClick}
                className="hover:text-accent transition-colors rounded px-0.5"
                title="Click to jump to time"
              >
                {formatTime(currentTime)}
              </button>
            )}
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Secondary controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => audioRef.current && (audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 5))}
            className="p-1.5 hover:bg-bg-tertiary rounded-lg transition-colors"
            aria-label="Перемотать назад на 5 секунд"
          >
            <SkipBack size={16} className="text-text-secondary" />
          </button>
          <button
            onClick={() => audioRef.current && (audioRef.current.currentTime = Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + 5))}
            className="p-1.5 hover:bg-bg-tertiary rounded-lg transition-colors"
            aria-label="Перемотать вперёд на 5 секунд"
          >
            <SkipForward size={16} className="text-text-secondary" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          {/* Volume */}
          <div className="flex items-center gap-2">
            <Volume2 size={16} className="text-text-tertiary" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => {
                const vol = parseFloat(e.target.value);
                setVolume(vol);
                if (audioRef.current) audioRef.current.volume = vol;
              }}
              className="w-20 h-1 accent-accent"
              aria-label="Громкость"
            />
          </div>

          {/* Speed */}
          <select
            value={playbackRate}
            onChange={(e) => {
              const rate = parseFloat(e.target.value);
              setPlaybackRate(rate);
              if (audioRef.current) audioRef.current.playbackRate = rate;
            }}
            className="text-xs bg-bg-tertiary border border-border-secondary rounded-lg px-2 py-1.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
            aria-label="Playback speed"
          >
            {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
              <option key={rate} value={rate}>{rate}x</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
});

AudioPlayer.displayName = 'AudioPlayer';
export default AudioPlayer;
