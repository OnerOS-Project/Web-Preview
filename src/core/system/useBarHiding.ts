import { useEffect, useState } from 'react';

export interface HidingRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const HIDE_DELAY = 300;

/**
 * Hide a bar while a window needs its place, and show it while the pointer is
 * on it or on the edge of the screen. Returns handlers for the bar and its edge.
 */
export function useBarHiding(enabled: boolean, isCovered: boolean, keepOpen: boolean) {
  const [isHovered, setIsHovered] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    if (isHovered) {
      setIsRevealed(true);
      return;
    }
    const timer = setTimeout(() => setIsRevealed(false), HIDE_DELAY);
    return () => clearTimeout(timer);
  }, [isHovered]);

  return {
    isHidden: enabled && isCovered && !isRevealed && !keepOpen,
    hoverProps: {
      onPointerEnter: () => setIsHovered(true),
      onPointerLeave: () => setIsHovered(false),
      onFocus: () => setIsHovered(true),
      onBlur: () => setIsHovered(false),
    },
  };
}
