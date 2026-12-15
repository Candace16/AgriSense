import React from 'react';

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
  strokeWidth?: number;
}

const baseProps = (size: number | string = 24, strokeWidth = 1.75) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

/** Handcrafted Botanical & Agricultural Icons with Organic Line Ends */

export const LeafIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M11 20A7 7 0 0 1 4 13C4 7 11 3 20 3c0 9-4 16-9 17Z" />
    <path d="M11 20v-7" />
    <path d="m11 13 4-4" />
    <path d="m9 15-2-2" />
  </svg>
);

export const WheatIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M12 22V7" />
    <path d="M12 7c-1.5-2.5-1-4.5 0-6 1 1.5 1.5 3.5 0 6Z" />
    <path d="M9 10c-2.5-.5-3.5-2-3.5-3.5 1.5 0 3 1 3.5 3.5Z" />
    <path d="M15 10c2.5-.5 3.5-2 3.5-3.5-1.5 0-3 1-3.5 3.5Z" />
    <path d="M8.5 15c-2.5-.5-3.5-2-3.5-3.5 1.5 0 3 1 3.5 3.5Z" />
    <path d="M15.5 15c2.5-.5 3.5-2 3.5-3.5-1.5 0-3 1-3.5 3.5Z" />
  </svg>
);

export const AppleIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M12 5c.5-2 2-3 3.5-3 .2 1.8-.8 3-2 3.5" />
    <path d="M12 5c-1.8-1.5-4.5-1.5-6.5.5C3.5 7.5 3 11 4.5 14.5c1.8 4 5 6.5 7.5 6.5s5.7-2.5 7.5-6.5c1.5-3.5 1-7-1-9-2-2-4.7-2-6.5-.5Z" />
  </svg>
);

export const PotatoIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M7 6c4-3 10-2 13 2s2 8-1 11-9 3-13 1S3 9 7 6Z" />
    <path d="M8 9.5h.01" />
    <path d="M15 8h.01" />
    <path d="M11 15h.01" />
    <path d="M16 14h.01" />
  </svg>
);

export const TomatoIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 5V2" />
    <path d="m9 5 3 2 3-2" />
    <path d="M7 7c2-.5 4 .5 5 1" />
    <path d="M17 7c-2-.5-4 .5-5 1" />
  </svg>
);

export const TerraceHillIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M2 21h20" />
    <path d="M4 17h14c1.5 0 2-1 2-2" />
    <path d="M7 13h10c1.5 0 2-1 2-2" />
    <path d="M10 9h6c1.5 0 2-1 2-2" />
    <path d="M13 5h2c1 0 1.5-.5 1.5-1" />
  </svg>
);

export const NotebookIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <rect x="5" y="3" width="15" height="18" rx="2" />
    <line x1="9" y1="3" x2="9" y2="21" />
    <line x1="5" y1="7" x2="7" y2="7" />
    <line x1="5" y1="11" x2="7" y2="11" />
    <line x1="5" y1="15" x2="7" y2="15" />
    <line x1="12" y1="8" x2="16" y2="8" />
    <line x1="12" y1="12" x2="17" y2="12" />
  </svg>
);

export const MagnifierIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m15.5 15.5 5.5 5.5" />
    <path d="M8.5 10.5h4" />
    <path d="M10.5 8.5v4" />
  </svg>
);

export const LockPrivacyIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M7 10V7a5 5 0 0 1 10 0v3" />
    <circle cx="12" cy="15" r="1.5" />
  </svg>
);

export const WeightPacketIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <circle cx="12" cy="12" r="8" strokeDasharray="3 2" />
    <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.25" />
    <path d="M12 4v2" />
    <path d="M12 18v2" />
    <path d="M4 12h2" />
    <path d="M18 12h2" />
  </svg>
);

export const CameraShutterIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M3 8a2 2 0 0 1 2-2h3l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);

export const SpeakerVoiceIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

export const LanternOfflineIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M8 2h8" />
    <path d="M12 2v3" />
    <path d="M6 9h12l-2 10H8L6 9Z" />
    <path d="M10 19v3h4v-3" />
    <circle cx="12" cy="14" r="1.5" />
  </svg>
);

export const ShieldSafeIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const WarningAlertIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

export const CheckStampIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 5-5" />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export const RotateCcwIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const SunDayIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </svg>
);

export const MoonNightIcon: React.FC<IconProps> = ({ size = 24, className = '', strokeWidth = 1.75, ...props }) => (
  <svg {...baseProps(size, strokeWidth)} className={className} {...props}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);
