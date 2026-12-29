import React from 'react';
import { Icon } from '../../../components/Icon';
import type { WindowHeaderProps } from './window.types';
import { WINDOW_CLASSES } from './window.constants';

const WindowHeader: React.FC<WindowHeaderProps> = ({
  title,
  isMaximized,
  externalUrl,
  onDoubleClick,
  onMinimize,
  onMaximize,
  onClose,
}) => {
  const action = (className: string, label: string, run: () => void, icon: React.ReactNode) => (
    <div
      className={className}
      onClick={run}
      onDoubleClick={e => e.stopPropagation()}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          run();
        }
      }}
      role="button"
      tabIndex={0}
      title={label}
      aria-label={label}
    >
      {icon}
    </div>
  );

  return (
    <div className={WINDOW_CLASSES.DRAGGABLE} onDoubleClick={onDoubleClick}>
      <span>{title}</span>
      <div className={WINDOW_CLASSES.ACTIONS}>
        {externalUrl && action('window-action-external', 'Open in browser',
          () => { window.open(externalUrl, '_blank', 'noopener'); }, <Icon name="web" size={15} />)}
        {action(WINDOW_CLASSES.ACTION_MINIMIZE, 'Minimize', onMinimize, <Icon name="minus" size={16} />)}
        {action(WINDOW_CLASSES.ACTION_MAXIMIZE, isMaximized ? 'Restore' : 'Maximize', onMaximize,
          <Icon name={isMaximized ? 'restore' : 'maximize'} size={14} />)}
        {action(WINDOW_CLASSES.ACTION_CLOSE, 'Close', onClose, <Icon name="close" size={16} />)}
      </div>
    </div>
  );
};

export default WindowHeader;
