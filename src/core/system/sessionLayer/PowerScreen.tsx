import React from 'react';
import { Icon } from '../../../components/Icon';
import { restart } from '../session';

/** What is left after powering off, with a way back. */
const PowerScreen: React.FC = () => (
  <div className="de-power-screen">
    <p>OnerOS is powered off</p>
    <button type="button" onClick={restart} autoFocus>
      <Icon name="power" size={20} />
      Turn on
    </button>
  </div>
);

export default PowerScreen;
