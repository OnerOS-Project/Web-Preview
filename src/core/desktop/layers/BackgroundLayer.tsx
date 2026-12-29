import React, { useCallback, useState } from "react";
import { APP_VERSION } from '../../../constants';
import { ContextMenu } from '../../../components/ContextMenu';
import { lockScreen, openApp, reloadDesktop } from '../../system/session';

export interface BackgroundLayerProps {
  children?: React.ReactNode;
}

const openStartMenu = () => window.dispatchEvent(new CustomEvent('os:open_menu'));

/** Wallpaper, version and the context menu of the desktop. */
const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ children }) => {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  return (
    <div>
      <div
        id="os-background"
        tabIndex={-1}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY });
        }}
      >
        <p className="os-version">
          OnerOS Web (Preview) {APP_VERSION}
        </p>
      </div>

      {menu && (
        <ContextMenu
          {...menu}
          onClose={closeMenu}
          entries={[
            { label: 'Open terminal', icon: 'terminal', onSelect: () => openApp('linuxmode') },
            { label: 'Start Menu', icon: 'apps', onSelect: openStartMenu },
            'separator',
            { label: 'Change wallpaper', icon: 'picture', onSelect: () => openApp('settings', { page: 'wallpaper' }) },
            { label: 'Personalization', icon: 'palette', onSelect: () => openApp('personalization') },
            { label: 'Settings', icon: 'settings', onSelect: () => openApp('settings') },
            'separator',
            { label: 'Lock screen', icon: 'lock', onSelect: lockScreen },
            { label: 'Reload UI', icon: 'restart', onSelect: reloadDesktop },
            'separator',
            { label: 'OnerOS - Web Preview', icon: 'info', disabled: true },
          ]}
        />
      )}

      {children}
    </div>
  );
};

export default BackgroundLayer;
