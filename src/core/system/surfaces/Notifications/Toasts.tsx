import React, { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../../components/Icon';
import { dismissNotification, markAsRead, useNotifications } from '../../notifications';
import type { SystemNotification } from '../../notifications';
import { usePreferences } from '../../preferences/desktopPreferences';
import { TYPE_ICONS } from './NotificationPanel';

const MAX_TOASTS = 3;

const Toast: React.FC<{ notice: SystemNotification; seconds: number; onExpire: (id: string) => void }> = ({
  notice, seconds, onExpire,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  // The time starts again after the pointer was on it, so it can be read.
  useEffect(() => {
    if (isHovered) return;
    const timer = setTimeout(() => onExpire(notice.id), seconds * 1000);
    return () => clearTimeout(timer);
  }, [isHovered, seconds, notice.id, onExpire]);

  return (
    <div
      className="de-toast"
      role="status"
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onClick={() => {
        markAsRead(notice.id);
        onExpire(notice.id);
      }}
    >
      <span className={`fv-notif-icon fv-notif-icon--${notice.type}`}>
        <Icon name={TYPE_ICONS[notice.type]} size={20} />
      </span>
      <span className="de-toast-text">
        <strong>{notice.title}</strong>
        {notice.message}
      </span>
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          dismissNotification(notice.id);
        }}
        aria-label="Dismiss"
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
};

/** New notifications under the search field; do not disturb keeps them in the list only. */
const Toasts: React.FC = () => {
  const { notifications } = useNotifications();
  const { doNotDisturb, noticeTime } = usePreferences();
  // Everything that is there at the start was shown before.
  const seen = useRef(new Set(notifications.map(n => n.id)));
  const [visible, setVisible] = useState<string[]>([]);

  useEffect(() => {
    const fresh = notifications.filter(n => !seen.current.has(n.id)).map(n => n.id);
    if (fresh.length === 0) return;
    fresh.forEach(id => seen.current.add(id));
    if (!doNotDisturb) setVisible(ids => [...fresh, ...ids].slice(0, MAX_TOASTS));
  }, [notifications, doNotDisturb]);

  const expire = React.useCallback((id: string) => setVisible(ids => ids.filter(other => other !== id)), []);

  return (
    <div className="de-toasts">
      {notifications.filter(n => visible.includes(n.id)).map(n => (
        <Toast key={n.id} notice={n} seconds={noticeTime} onExpire={expire} />
      ))}
    </div>
  );
};

export default Toasts;
