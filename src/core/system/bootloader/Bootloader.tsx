import React, { useEffect } from 'react';

export interface BootloaderProps {}

const Bootloader: React.FC<BootloaderProps> = () => {
  useEffect(() => {
    document.body.style.backgroundColor = "black";
    document.body.style.margin = "0";
  });

  return (
    <div id="os-loader">
      <p>OnerOS</p>
      <div className="os-loader-squares" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
};

export default Bootloader;
