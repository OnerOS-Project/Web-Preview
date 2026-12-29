import React, { useCallback, useRef, useState } from 'react';
import { Icon } from '../../../../components/Icon';
import { useDismiss } from '../../../../hooks/useDismiss';
import { markAllAsRead, useNotifications } from '../../notifications';
import NotificationPanel from './NotificationPanel';

const NotificationBell: React.FC = () => {
  const areaRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount } = useNotifications();

  // The panel shows what is new until it closes.
  const close = useCallback(() => {
    setIsOpen(false);
    markAllAsRead();
  }, []);
  useDismiss(isOpen, close, areaRef);

  return (
    <div className="fv-notif-area" ref={areaRef}>
      <button
        type="button"
        className="fv-notif-bell"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
        title="Notifications"
      >
        <Icon name="bell" size={20} />
        {unreadCount > 0 && (
          <span className="fv-notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>
      {isOpen && <NotificationPanel notifications={notifications} />}
    </div>
  );
};

export default NotificationBell;
