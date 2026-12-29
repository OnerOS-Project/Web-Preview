import React from 'react';
import { useNow } from '../../../../hooks/useNow';
import type { ScreenEdge } from '../../layout';

export interface ClockProps {
  className?: string;
  position?: ScreenEdge;
}

const Clock: React.FC<ClockProps> = ({ className = '', position = 'bottom' }) => {
  const date = useNow();
  const options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
  const currentTime = date.toLocaleTimeString([], options);

  return (
    <div id="clock" className={className} data-position={position}>
      <h3>{currentTime}</h3>
    </div>
  );
};

export default Clock;
