import React, { useEffect } from 'react';
import { usePreferences } from '../preferences/desktopPreferences';

/** Volume, brightness and night light. The last two are tints above the page. */
const SystemEffects: React.FC = () => {
  const { volume, muted, brightness, nightLight } = usePreferences();

  useEffect(() => {
    const apply = (media: HTMLMediaElement) => {
      // MPlayer has its own slider and takes the system volume into account.
      if (!('ownVolume' in media.dataset)) media.volume = volume / 100;
      media.muted = muted;
    };
    document.querySelectorAll<HTMLMediaElement>('audio, video').forEach(apply);
    // Media that starts later gets the same volume; `play` does not bubble.
    const handlePlay = (e: Event) => {
      if (e.target instanceof HTMLMediaElement) apply(e.target);
    };
    document.addEventListener('play', handlePlay, true);
    return () => document.removeEventListener('play', handlePlay, true);
  }, [volume, muted]);

  return (
    <>
      {nightLight && <div className="de-tint de-tint--night" />}
      {brightness < 100 && <div className="de-tint" style={{ opacity: ((100 - brightness) / 100) * 0.8 }} />}
    </>
  );
};

export default SystemEffects;
