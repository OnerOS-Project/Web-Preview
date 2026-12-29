import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/**
 * Close a panel on Escape and on a press outside of `refs`.
 * Frames swallow presses, but take the focus away from the page.
 */
export function useDismiss(isOpen: boolean, onClose: () => void, ...refs: RefObject<HTMLElement>[]): void {
  const latest = useRef({ onClose, refs });
  latest.current = { onClose, refs };

  useEffect(() => {
    if (!isOpen) return;
    const isInside = (target: EventTarget | null) =>
      latest.current.refs.some(ref => ref.current?.contains(target as Node)) ||
      // Context menus belong to the panel that opened them.
      (target instanceof Element && target.closest('.os-context-menu') !== null);
    const handlePress = (e: PointerEvent) => {
      if (!isInside(e.target)) latest.current.onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      latest.current.onClose();
    };
    const handleBlur = () => {
      if (document.activeElement?.tagName === 'IFRAME') latest.current.onClose();
    };
    document.addEventListener('pointerdown', handlePress);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('pointerdown', handlePress);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isOpen]);
}
