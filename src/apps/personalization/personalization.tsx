import React from 'react';
import Settings from '../settings/settings';
import type { SettingsProps } from '../settings/settings';

/** Personalization is the Appearance page of Settings, with its own launcher. */
const Personalization: React.FC<SettingsProps> = props => <Settings page="appearance" {...props} />;

export default Personalization;
