import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { resolveAppIcon, resolveLineIcon } from '../../core/apps/iconResolver';
import { useTheme } from '../../core/system/appearance/useTheme';
import Icon from './Icon';

export interface AppIconProps {
  icon?: string | null;
  size?: number;
  className?: string;
}

/** Icon of an application: line icons in OnerOS 2026, FontAwesome in the other themes. */
const AppIcon: React.FC<AppIconProps> = ({ icon, size = 20, className = '' }) => {
  const theme = useTheme();
  if (theme.showTopBar) return <Icon name={resolveLineIcon(icon)} size={size} className={className} />;
  return <FontAwesomeIcon icon={resolveAppIcon(icon)} className={className} />;
};

export default AppIcon;
