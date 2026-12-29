import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../Icon';
import type { IconName } from '../Icon';
import './ContextMenu.css';

export interface ContextMenuItem {
  label: string;
  icon?: IconName;
  onSelect?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export type ContextMenuEntry = ContextMenuItem | 'separator' | false | null | undefined;

export interface ContextMenuProps {
  x: number;
  y: number;
  /** `y` is the lower edge of the menu, for menus of the dock. */
  above?: boolean;
  title?: string;
  entries: ContextMenuEntry[];
  onClose: () => void;
}

const EDGE = 8;

const menuItems = (menu: HTMLElement | null): HTMLElement[] =>
  (menu ? Array.from(menu.querySelectorAll<HTMLElement>('button:not(:disabled)')) : []);

/** Menu at the pointer that stays on the screen and works with the keyboard. */
const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, above = false, title, entries, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const top = above ? y - menu.offsetHeight : y;
    setPosition({
      left: Math.max(EDGE, Math.min(x, window.innerWidth - menu.offsetWidth - EDGE)),
      top: Math.max(EDGE, Math.min(top, window.innerHeight - menu.offsetHeight - EDGE)),
    });
    menu.focus({ preventScroll: true });
  }, [x, y, above]);

  useEffect(() => {
    const close = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', close, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('blur', onClose);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('blur', onClose);
    };
  }, [onClose]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = menuItems(ref.current);
    const at = items.indexOf(document.activeElement as HTMLElement);
    const step = e.key === 'ArrowDown' ? 1 : -1;
    items[(at < 0 && step < 0 ? items.length - 1 : at + step + items.length) % items.length]?.focus();
  };

  return createPortal(
    <div
      ref={ref}
      className="os-context-menu"
      style={position}
      role="menu"
      aria-label={title || 'Context menu'}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onContextMenu={e => e.preventDefault()}
    >
      {title && <div className="context-menu-title">{title}</div>}
      {entries.map((entry, index) => {
        if (!entry) return null;
        if (entry === 'separator') return <div key={index} className="context-menu-separator" role="separator" />;
        return (
          <button
            key={index}
            type="button"
            role="menuitem"
            className={`context-menu-item ${entry.danger ? 'context-menu-danger' : ''}`}
            disabled={entry.disabled}
            onClick={() => {
              onClose();
              entry.onSelect?.();
            }}
          >
            {entry.icon && <Icon name={entry.icon} size={17} />}
            <span>{entry.label}</span>
          </button>
        );
      })}
    </div>,
    document.body
  );
};

export default ContextMenu;
