import React, { useState } from 'react';
import { Icon } from '../../../../components/Icon';

const DAY_COUNT = 42;

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** Month with weeks from Monday, as in OnerOS DE. */
const Calendar: React.FC<{ today: Date }> = ({ today }) => {
  const [offset, setOffset] = useState(0);
  const month = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const lead = (month.getDay() + 6) % 7;
  const days = Array.from({ length: DAY_COUNT }, (_, i) =>
    new Date(month.getFullYear(), month.getMonth(), 1 - lead + i));

  return (
    <div className="de-calendar">
      <div className="de-calendar-head">
        <button type="button" onClick={() => setOffset(o => o - 1)} aria-label="Previous month">
          <Icon name="left" size={16} />
        </button>
        <button type="button" onClick={() => setOffset(0)} title="Back to today">
          {month.toLocaleDateString([], { month: 'long', year: 'numeric' })}
        </button>
        <button type="button" onClick={() => setOffset(o => o + 1)} aria-label="Next month">
          <Icon name="right" size={16} />
        </button>
      </div>
      <div className="de-calendar-grid">
        {days.slice(0, 7).map((day, i) => (
          <span key={`w${i}`} className={i > 4 ? 'is-weekend' : ''}>
            {day.toLocaleDateString([], { weekday: 'short' })}
          </span>
        ))}
        {days.map((day, i) => (
          <span
            key={day.getTime()}
            className={[
              'de-calendar-day',
              i % 7 > 4 && 'is-weekend',
              day.getMonth() !== month.getMonth() && 'is-other',
              isSameDay(day, today) && 'is-today',
            ].filter(Boolean).join(' ')}
            aria-current={isSameDay(day, today) ? 'date' : undefined}
          >
            {day.getDate()}
          </span>
        ))}
      </div>
    </div>
  );
};

export default Calendar;
