import React from 'react';
import './controls.css';

interface SliderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export const Slider: React.FC<SliderProps> = ({
  label, value, min = 0, max = 100, step = 1, unit = '%', disabled, onChange,
}) => (
  <span className="de-slider">
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      onChange={e => onChange(Number(e.target.value))}
    />
    <output>{value}{unit}</output>
  </span>
);

interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const Switch: React.FC<SwitchProps> = ({ label, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    className="de-switch"
    aria-label={label}
    aria-checked={checked}
    onClick={() => onChange(!checked)}
  />
);
