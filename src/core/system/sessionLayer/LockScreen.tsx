import React, { useEffect, useRef, useState } from 'react';
import { useNow } from '../../../hooks/useNow';
import { Icon } from '../../../components/Icon';
import { usePreferences } from '../preferences/desktopPreferences';

/** Only for show: the preview has no accounts, and the screen tells the password. */
const DEMO_PASSWORD = 'oneros';

const MODIFIERS = ['Tab', 'Shift', 'Control', 'Alt', 'Meta'];

/**
 * Login screen after the start, and lock screen later. A key or a click is
 * enough, unless the demo password is turned on in the settings.
 */
const LockScreen: React.FC<{ isLogin?: boolean; onUnlock: () => void }> = ({ isLogin = false, onUnlock }) => {
  const now = useNow();
  const { askPassword } = usePreferences();
  const screenRef = useRef<HTMLDivElement>(null);
  const [password, setPassword] = useState('');
  const [isWrong, setIsWrong] = useState(false);

  useEffect(() => {
    screenRef.current?.querySelector<HTMLElement>('input, button')?.focus();
  }, [askPassword]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (!askPassword) {
      // Keep the focus inside; every other key unlocks.
      e.preventDefault();
      if (!MODIFIERS.includes(e.key)) onUnlock();
      return;
    }
    if (e.key === 'Tab') {
      // Only two places can have the focus, so both directions go to the other one.
      e.preventDefault();
      const isInField = document.activeElement instanceof HTMLInputElement;
      screenRef.current?.querySelector<HTMLElement>(isInField ? 'button' : 'input')?.focus();
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === DEMO_PASSWORD) {
      onUnlock();
      return;
    }
    setIsWrong(true);
    setPassword('');
    screenRef.current?.querySelector('input')?.focus();
  };

  const action = isLogin ? 'Log in' : 'Unlock';

  return (
    <div
      ref={screenRef}
      className={`de-lock ${askPassword ? 'has-password' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={isLogin ? 'Log in' : 'Screen locked'}
      onClick={askPassword ? undefined : onUnlock}
      onKeyDown={handleKeyDown}
    >
      <div className="de-lock-time">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      <div className="de-lock-date">
        {now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
      </div>
      <div className="de-lock-card">
        <span className="de-lock-avatar"><Icon name="user" size={36} /></span>
        <strong>OnerOS</strong>
        {askPassword ? (
          <>
            <form className="de-lock-form" onSubmit={submit}>
              <input
                type="password"
                value={password}
                placeholder="Password"
                aria-label="Password"
                aria-describedby="de-lock-hint"
                aria-invalid={isWrong}
                autoComplete="off"
                autoCapitalize="none"
                onChange={e => {
                  setPassword(e.target.value);
                  setIsWrong(false);
                }}
              />
              <button type="submit" className="de-lock-button" aria-label={action} title={action}>
                <Icon name="forward" size={18} />
              </button>
            </form>
            <small id="de-lock-hint" role="status">
              {isWrong && 'Wrong password. '}Demo password: <b>{DEMO_PASSWORD}</b>
            </small>
          </>
        ) : (
          <>
            <button type="button" className="de-lock-button">
              <Icon name={isLogin ? 'forward' : 'lock'} size={18} />
              {action}
            </button>
            <small>No password in the demo: click or press any key</small>
          </>
        )}
      </div>
    </div>
  );
};

export default LockScreen;
