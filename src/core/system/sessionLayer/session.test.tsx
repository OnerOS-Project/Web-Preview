import React from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LockScreen from './LockScreen';
import { useIdleLock } from './useIdleLock';
import { setPreferences } from '../preferences/desktopPreferences';

afterEach(() => act(() => setPreferences({ askPassword: false })));

describe('login and lock screen', () => {
  test('a key is enough without a password, but not a modifier', () => {
    const onUnlock = jest.fn();
    render(<LockScreen isLogin onUnlock={onUnlock} />);
    const button = screen.getByRole('button', { name: 'Log in' });
    expect(button).toHaveFocus();
    fireEvent.keyDown(button, { key: 'Control' });
    expect(onUnlock).not.toHaveBeenCalled();
    fireEvent.keyDown(button, { key: 'a' });
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  test('the demo password is asked for, hinted at and checked', async () => {
    setPreferences({ askPassword: true });
    const onUnlock = jest.fn();
    render(<LockScreen onUnlock={onUnlock} />);
    const hint = screen.getByRole('status');
    expect(hint).toHaveTextContent('Demo password: oneros');
    await userEvent.click(screen.getByRole('dialog'));
    await userEvent.type(screen.getByLabelText('Password'), 'wrong{Enter}');
    expect(hint).toHaveTextContent('Wrong password');
    expect(onUnlock).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Password'), 'oneros{Enter}');
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });
});

describe('idle lock', () => {
  const onLock = jest.fn();
  beforeEach(() => {
    jest.useFakeTimers();
    window.addEventListener('os:lock', onLock);
  });
  afterEach(() => {
    window.removeEventListener('os:lock', onLock);
    jest.useRealTimers();
  });

  test('locks after the time, and input starts it again', () => {
    renderHook(() => useIdleLock(5, true));
    jest.advanceTimersByTime(4 * 60000);
    window.dispatchEvent(new Event('keydown'));
    jest.advanceTimersByTime(4 * 60000);
    expect(onLock).not.toHaveBeenCalled();
    jest.advanceTimersByTime(60000);
    expect(onLock).toHaveBeenCalledTimes(1);
  });

  test('zero minutes means never', () => {
    renderHook(() => useIdleLock(0, true));
    jest.advanceTimersByTime(24 * 3600000);
    expect(onLock).not.toHaveBeenCalled();
  });
});
