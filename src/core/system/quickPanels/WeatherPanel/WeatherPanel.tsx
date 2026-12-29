import React, { useEffect, useState } from 'react';
import { WeatherService } from '../../weather';
import type { WeatherData } from '../../weather';

/** There is no weather provider yet, so this shows an example by time of day. */
function getExampleWeather(): WeatherData {
  const hour = new Date().getHours();
  const isNight = hour < 6 || hour >= 20;
  return {
    temperature: isNight ? 18 : 24,
    condition: isNight ? 'Clear' : 'Sunny',
    icon: isNight ? '\u263D' : '\u2600',
    location: 'OnerOS',
  };
}

const WeatherPanel: React.FC = () => {
  const [weather, setWeather] = useState<{ data: WeatherData; isExample: boolean } | null>(null);

  useEffect(() => {
    let isCurrent = true;
    new WeatherService(null).getWeather().then(result => {
      if (isCurrent) setWeather({ data: result ?? getExampleWeather(), isExample: !result });
    });
    return () => { isCurrent = false; };
  }, []);

  const { data, isExample } = weather ?? {};

  return (
    <div className="de-weather" aria-label="Weather">
      <span className="de-weather-icon">{data?.icon || '\u2600'}</span>
      <strong>{data ? `${data.temperature}\u00B0C` : '--'}</strong>
      <span className="de-weather-text">
        {data?.condition ?? 'Loading weather...'}
        <small>
          {[
            data?.location,
            data?.humidity !== undefined && `humidity ${data.humidity}%`,
            data?.wind !== undefined && `wind ${data.wind} km/h`,
            isExample && 'example data',
          ].filter(Boolean).join(' · ')}
        </small>
      </span>
    </div>
  );
};

export default WeatherPanel;
