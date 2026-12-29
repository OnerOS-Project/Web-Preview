import React from 'react';
import { ICON_PATHS } from './paths';
import type { IconName } from './paths';

export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

/** One line icon of OnerOS DE, in the current text colour. */
const Icon: React.FC<IconProps> = ({ name, size = 20, className = '' }) => (
  <svg
    className={`os-icon ${className}`}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d={ICON_PATHS[name]} />
  </svg>
);

export default Icon;
