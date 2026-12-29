import React, { useEffect, useRef, useState } from 'react';
import type { DesktopRuntimeProps } from './desktop.types';
import { BackgroundLayer, SystemSurfaceLayer } from './layers';
import { WindowManager } from '../windowManager';
import { Taskbar } from '../system/surfaces';
import TopBar from '../system/topbar/TopBar';
import Toasts from '../system/surfaces/Notifications/Toasts';
import LockScreen from '../system/sessionLayer/LockScreen';
import PowerScreen from '../system/sessionLayer/PowerScreen';
import SystemEffects from '../system/sessionLayer/SystemEffects';
import { useIdleLock } from '../system/sessionLayer/useIdleLock';
import { openApp } from '../system/session';
import { restoreAppearance, useTheme } from '../system/appearance';
import { getPreferences, usePreferences } from '../system/preferences/desktopPreferences';

const DesktopRuntime: React.FC<DesktopRuntimeProps> = ({ children, isBooted = true }) => {
  const { showTopBar } = useTheme();
  const { lockAfter, loginAtStart } = usePreferences();
  const [isLocked, setIsLocked] = useState(loginAtStart);
  const [hasLoggedIn, setHasLoggedIn] = useState(!loginAtStart);
  const [isOff, setIsOff] = useState(false);

  useEffect(() => {
    restoreAppearance();
  }, []);

  useEffect(() => {
    const handleLock = () => setIsLocked(true);
    const handlePowerOff = () => {
      setIsOff(true);
      // Only works for a tab that a script opened; the others show the power screen.
      window.close();
    };
    window.addEventListener('os:lock', handleLock);
    window.addEventListener('os:power_off', handlePowerOff);
    return () => {
      window.removeEventListener('os:lock', handleLock);
      window.removeEventListener('os:power_off', handlePowerOff);
    };
  }, []);

  const isWelcomed = useRef(false);
  useEffect(() => {
    if (!isBooted || !hasLoggedIn || isWelcomed.current) return;
    isWelcomed.current = true;
    if (getPreferences().welcomeAtStart) openApp('welcome');
  }, [isBooted, hasLoggedIn]);

  useIdleLock(lockAfter, isBooted && !isLocked && !isOff);

  if (!isBooted) return null;
  if (isOff) return <PowerScreen />;

  return (
    <div className="os-desktop-runtime">
      <WindowManager>
        {wm => (
          <>
            <BackgroundLayer />

            <SystemSurfaceLayer>
              {showTopBar && <TopBar {...wm} />}
              <Taskbar {...wm} position="bottom" showTopBar={showTopBar} />
              <Toasts />
            </SystemSurfaceLayer>

            {children}
          </>
        )}
      </WindowManager>

      {isLocked && (
        <LockScreen
          isLogin={!hasLoggedIn}
          onUnlock={() => {
            setIsLocked(false);
            setHasLoggedIn(true);
          }}
        />
      )}
      <SystemEffects />
    </div>
  );
};

export default DesktopRuntime;
