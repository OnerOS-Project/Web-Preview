import React, { useState } from 'react';
import { Icon } from '../../../../components/Icon';
import type { IconName } from '../../../../components/Icon';
import { Slider } from '../../../../components/controls';
import { useOnline } from '../../../../hooks/useOnline';
import { setPreferences, usePreferences } from '../../preferences/desktopPreferences';
import ClockPanel from '../ClockPanel/ClockPanel';
import WeatherPanel from '../WeatherPanel/WeatherPanel';

interface ActionCenterProps {
  openWindow: (appId: string, args?: Record<string, unknown>) => void;
  onClose: () => void;
}

interface Tile {
  label: string;
  icon: IconName;
  isOn?: boolean;
  onClick?: () => void;
  /** Why a browser cannot do this. */
  unavailable?: string;
}

/** Quick settings of OnerOS DE. What a web page may not control is shown as unavailable. */
const ActionCenter = React.forwardRef<HTMLDivElement, ActionCenterProps>(({ openWindow, onClose }, ref) => {
  const prefs = usePreferences();
  const isOnline = useOnline();
  const [isFullscreen, setIsFullscreen] = useState(document.fullscreenElement !== null);

  const openSettings = (page: string) => {
    onClose();
    openWindow('settings', { page });
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* the browser may refuse; the tile then stays off */ }
    setIsFullscreen(document.fullscreenElement !== null);
  };

  const noDevice = 'A browser cannot control this device';
  const tiles: Tile[] = [
    { label: 'Wi-Fi', icon: 'wifi', isOn: isOnline, unavailable: `${isOnline ? 'Online' : 'Offline'}. ${noDevice}` },
    { label: 'Bluetooth', icon: 'bluetooth', unavailable: noDevice },
    { label: 'Airplane mode', icon: 'airplane', unavailable: noDevice },
    { label: 'Night light', icon: 'moon', isOn: prefs.nightLight, onClick: () => setPreferences({ nightLight: !prefs.nightLight }) },
    { label: 'Power saving', icon: 'leaf', isOn: prefs.powerSaving, onClick: () => setPreferences({ powerSaving: !prefs.powerSaving }) },
    { label: 'Cast', icon: 'cast', unavailable: noDevice },
    { label: 'Full screen', icon: 'maximize', isOn: isFullscreen, onClick: toggleFullscreen },
    { label: 'Hotspot', icon: 'hotspot', unavailable: noDevice },
    { label: 'Do not disturb', icon: 'quiet', isOn: prefs.doNotDisturb, onClick: () => setPreferences({ doNotDisturb: !prefs.doNotDisturb }) },
    { label: 'Settings', icon: 'settings', onClick: () => openSettings('appearance') },
  ];

  const isSilent = prefs.muted || prefs.volume === 0;

  return (
    <div className="de-center" ref={ref} role="dialog" aria-label="Action center">
      <div className="de-center-head">
        <div>
          <h2>Action center</h2>
          <p>{isOnline ? 'Connected to the network' : 'No network connection'}</p>
        </div>
        <button type="button" onClick={() => openSettings('wallpaper')} aria-label="Change wallpaper" title="Change wallpaper">
          <Icon name="picture" size={18} />
        </button>
      </div>

      <div className="de-tiles">
        {tiles.map(({ label, icon, isOn, onClick, unavailable }) => (
          <button
            key={label}
            type="button"
            className={isOn ? 'is-on' : ''}
            onClick={onClick}
            aria-pressed={isOn}
            aria-disabled={unavailable ? true : undefined}
            aria-label={unavailable ? `${label}. ${unavailable}` : label}
            title={unavailable ? `${label}: ${unavailable}` : label}
          >
            <Icon name={icon} size={20} />
          </button>
        ))}
      </div>

      <div className="de-center-slider">
        <button
          type="button"
          onClick={() => setPreferences({ muted: !prefs.muted })}
          aria-label={isSilent ? 'Unmute' : 'Mute'}
          title={isSilent ? 'Unmute' : 'Mute'}
        >
          <Icon name={isSilent ? 'volume-off' : prefs.volume > 50 ? 'volume-high' : 'volume'} size={18} />
        </button>
        <Slider
          label="Volume"
          value={prefs.muted ? 0 : prefs.volume}
          onChange={volume => setPreferences({ volume, muted: false })}
        />
      </div>
      <div className="de-center-slider">
        <Icon name="sun" size={18} />
        <Slider label="Brightness" min={20} value={prefs.brightness} onChange={brightness => setPreferences({ brightness })} />
      </div>

      <WeatherPanel />
      <ClockPanel />
    </div>
  );
});

ActionCenter.displayName = 'ActionCenter';

export default ActionCenter;
