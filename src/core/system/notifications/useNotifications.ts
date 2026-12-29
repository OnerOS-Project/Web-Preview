import { useEffect, useState } from 'react';
import { getNotifications, subscribeNotifications } from './notificationStore';

export function useNotifications() {
  const [notifications, setNotifications] = useState(getNotifications);
  useEffect(() => {
    setNotifications(getNotifications());
    return subscribeNotifications(setNotifications);
  }, []);
  return { notifications, unreadCount: notifications.filter(n => !n.read).length };
}
