import React, { useState } from 'react';
import { Icon } from '../../../../components/Icon';
import { useNow } from '../../../../hooks/useNow';
import Calendar from '../ActionCenter/Calendar';

/** Clock with seconds; opens the calendar of the month. */
const ClockPanel: React.FC = () => {
  const now = useNow('second');
  const [isOpen, setIsOpen] = useState(false);
  const digits = (value: number) => value.toString().padStart(2, '0');

  return (
    <div className={`de-clock-card ${isOpen ? 'is-open' : ''}`}>
      <button type="button" onClick={() => setIsOpen(open => !open)} aria-expanded={isOpen} aria-label="Calendar">
        <span>
          <strong>
            {digits(now.getHours())}:{digits(now.getMinutes())}
            <small>:{digits(now.getSeconds())}</small>
          </strong>
          {now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </span>
        <Icon name={isOpen ? 'up' : 'down'} size={18} />
      </button>
      {isOpen && <Calendar today={now} />}
    </div>
  );
};

export default ClockPanel;
