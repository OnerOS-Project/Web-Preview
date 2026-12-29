import React, { useCallback, useEffect, useState } from 'react';
import { Icon } from '../../../../components/Icon';

export interface ScrollArrowsProps {
  /** The scrolled element, which lies between the two arrows. */
  listRef: React.RefObject<HTMLElement>;
  children: React.ReactNode;
}

/**
 * Arrows at the ends of the taskbar apps, for narrow screens (responsive.css).
 * Each one shows only while there is something to scroll to on its side.
 */
const ScrollArrows: React.FC<ScrollArrowsProps> = ({ listRef, children }) => {
  const [{ left, right }, setHidden] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const next = {
      left: list.scrollLeft > 2,
      right: list.scrollLeft + list.clientWidth < list.scrollWidth - 2,
    };
    setHidden(now => (now.left === next.left && now.right === next.right ? now : next));
  }, [listRef]);

  // Apps are added and removed by the parent, so this has to look after each render.
  useEffect(update);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      list.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [listRef, update]);

  const scroll = (direction: 1 | -1) => {
    const list = listRef.current;
    list?.scrollBy({ left: direction * Math.max(44, list.clientWidth - 44), behavior: 'smooth' });
  };

  const arrow = (side: 'left' | 'right', isShown: boolean) => isShown && (
    <button
      type="button"
      className={`fv-taskbar-arrow fv-taskbar-arrow--${side}`}
      aria-label={side === 'left' ? 'Scroll apps left' : 'Scroll apps right'}
      onClick={() => scroll(side === 'left' ? -1 : 1)}
    >
      <Icon name={side} size={16} />
    </button>
  );

  return <>{arrow('left', left)}{children}{arrow('right', right)}</>;
};

export default ScrollArrows;
