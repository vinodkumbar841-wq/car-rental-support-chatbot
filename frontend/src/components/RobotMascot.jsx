import React from 'react';

export default function RobotMascot({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="32" cy="34" r="24" fill="url(#botBg)" />
      {/* Headphones / Antenna */}
      <rect x="6" y="25" width="7" height="14" rx="3.5" fill="#1D63FF" />
      <rect x="51" y="25" width="7" height="14" rx="3.5" fill="#1D63FF" />
      <path d="M10 27C10 15 20 8 32 8C44 8 54 15 54 27" stroke="#3898FF" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="32" cy="7" r="3.5" fill="#60A5FA" />
      {/* White Robot Head */}
      <rect x="13" y="16" width="38" height="32" rx="14" fill="#FFFFFF" />
      {/* Visor */}
      <rect x="18" y="23" width="28" height="16" rx="8" fill="#0B1F4D" />
      {/* Glowing Cyan Eyes */}
      <circle cx="26.5" cy="31" r="3.2" fill="#38BDF8" />
      <circle cx="37.5" cy="31" r="3.2" fill="#38BDF8" />
      <path d="M28.5 35.5C30 37 34 37 35.5 35.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
      <defs>
        <linearGradient id="botBg" x1="8" y1="10" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2575FC" />
          <stop offset="1" stopColor="#0D3AA9" />
        </linearGradient>
      </defs>
    </svg>
  );
}
