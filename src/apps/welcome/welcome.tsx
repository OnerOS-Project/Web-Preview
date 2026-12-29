import React from 'react';
import '../shared/os-theme.css';
import './welcome.css';
import { APP_VERSION, DE_REPOSITORY_URL, PREVIEW_REPOSITORY_URL } from '../../constants';
import { Icon } from '../../components/Icon';
import { setPreferences, usePreferences } from '../../core/system/preferences/desktopPreferences';

/** The most important changes, newest first. */
const CHANGES: { version: string; items: string[] }[] = [
  {
    version: '4.1',
    items: [
      'Login screen after startup, with an optional demo password',
      'This welcome window',
      'Arrows to scroll the taskbar on phones',
    ],
  },
  {
    version: '4.0',
    items: [
      'OnerOS 2026 theme with the layout and window frames of OnerOS DE',
      'Workspaces, search, action center and notifications',
      'New Settings, a macOS dock and repaired classic themes',
      'Steadier window dragging and a better layout on phones',
    ],
  },
];

export interface WelcomeProps {
  onClose?: () => void;
}

/** Shown after startup: what this preview is and where to get the real desktop. */
const Welcome: React.FC<WelcomeProps> = ({ onClose }) => {
  const { welcomeAtStart } = usePreferences();

  return (
    <div className="os-app welcome-app">
      <div className="os-app-content">
        <h2>Welcome to OnerOS <span>(Web Preview)</span></h2>
        <p>
          This is a demo version. Use it to see how the desktop environment looks and works,
          right in your browser and without installing anything.
        </p>
        <p className="welcome-notice" role="note">
          <Icon name="info" size={20} />
          <span>
            This preview may be out of date compared to the development version of OnerOS DE.
            Some features are missing here or work differently.
          </span>
        </p>

        <section className="os-app-panel">
          <h3>Get the real OnerOS DE</h3>
          <p>
            The desktop for Linux is written in Rust and is in early development.
            Installation and build steps are on GitHub.
          </p>
          <div className="welcome-links">
            <a className="os-app-btn os-app-btn-primary" href={`${DE_REPOSITORY_URL}#installation`} target="_blank" rel="noreferrer">
              <Icon name="download" size={16} /> Download or build
            </a>
            <a className="os-app-btn" href={PREVIEW_REPOSITORY_URL} target="_blank" rel="noreferrer">
              <Icon name="github" size={16} /> Web Preview source
            </a>
          </div>
        </section>

        <section className="os-app-panel">
          <h3>What's new</h3>
          {CHANGES.map(({ version, items }) => (
            <React.Fragment key={version}>
              <h4>Version {version}</h4>
              <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
            </React.Fragment>
          ))}
        </section>
      </div>

      <footer className="welcome-foot">
        <label>
          <input
            type="checkbox"
            checked={welcomeAtStart}
            onChange={e => setPreferences({ welcomeAtStart: e.target.checked })}
          />
          Show at startup
        </label>
        <small>{APP_VERSION}</small>
        <button type="button" className="os-app-btn os-app-btn-primary" onClick={() => onClose?.()}>Get started</button>
      </footer>
    </div>
  );
};

export default Welcome;
