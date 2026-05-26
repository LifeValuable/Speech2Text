import { useState, useEffect, useCallback } from 'react';

const useAudioSync = (playerRef) => {
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    let rafId;
    const tick = () => {
      if (playerRef.current) setCurrentTime(playerRef.current.currentTime);
      rafId = requestAnimationFrame(tick);
    };
    if (isPlaying) rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playerRef]);

  const handleTogglePlay = useCallback(() => {
    if (!playerRef.current) return;
    if (isPlaying) { playerRef.current.pause(); setIsPlaying(false); }
    else { playerRef.current.play(); setIsPlaying(true); }
  }, [isPlaying, playerRef]);

  return { currentTime, isPlaying, setIsPlaying, handleTogglePlay };
};

export default useAudioSync;
