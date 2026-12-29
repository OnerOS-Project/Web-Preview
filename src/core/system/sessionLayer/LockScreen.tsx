import React, { useEffect, useRef } from 'react';
import { useNow } from '../../../hooks/useNow';
import { Icon } from '../../../components/Icon';

/**
 * Login screen after the start, and lock screen later. The Web Preview has no
 * accounts, so there is no password to ask for: a key or a click is enough.
 */
const LockScreen: React.FC<{ isLogin?: boolean; onUnlock: () => void }> = ({ isLogin = false, onUnlock }) => {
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
      aria-label={isLogin ? 'Log in' : 'Screen locked'}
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
      <div className="de-lock-card">
        <span className="de-lock-avatar"><Icon name="user" size={36} /></span>
        <strong>OnerOS</strong>
        <button ref={ref} type="button" className="de-lock-button">
          <Icon name={isLogin ? 'forward' : 'lock'} size={18} />
          {isLogin ? 'Log in' : 'Unlock'}
        </button>
        <small>Click or press any key</small>
      </div>
    </div>
  );
};

export default LockScreen;
