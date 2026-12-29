import React, { useEffect, useRef } from 'react';
import { useNow } from '../../../hooks/useNow';
import { Icon } from '../../../components/Icon';

/**
 * Lock screen. The Web Preview has no accounts, so there is no password to
 * ask for: it hides the desktop until a key or a click.
 */
const LockScreen: React.FC<{ onUnlock: () => void }> = ({ onUnlock }) => {
  const now = useNow();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div
      className="de-lock"
      role="dialog"
      aria-modal="true"
      aria-label="Screen locked"
      onClick={onUnlock}
      onKeyDown={e => {
        e.stopPropagation();
        // Keep the focus inside; every other key unlocks.
        e.preventDefault();
        if (!['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) onUnlock();
      }}
    >
      <div className="de-lock-time">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      <div className="de-lock-date">
        {now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
      </div>
      <button ref={ref} type="button" className="de-lock-button">
        <Icon name="lock" size={18} />
        Click or press any key to unlock
      </button>
    </div>
  );
};

export default LockScreen;
