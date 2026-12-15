import React from 'react';

export type StampVariant = 'measured' | 'simulated' | 'planned' | 'confirmed' | 'uncertain' | 'secure';

interface StampProps {
  children: React.ReactNode;
  variant?: StampVariant;
  rotate?: 'left' | 'right' | 'none';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const variantStyles: Record<StampVariant, { border: string; text: string; bg: string }> = {
  measured: {
    border: 'border-moss border-dashed',
    text: 'text-moss',
    bg: 'bg-moss/5',
  },
  simulated: {
    border: 'border-clay border-dashed',
    text: 'text-clay',
    bg: 'bg-clay/5',
  },
  planned: {
    border: 'border-marigold border-dashed',
    text: 'text-marigold',
    bg: 'bg-marigold/5',
  },
  confirmed: {
    border: 'border-moss border-solid',
    text: 'text-moss',
    bg: 'bg-moss/10',
  },
  uncertain: {
    border: 'border-terracotta border-dashed',
    text: 'text-terracotta',
    bg: 'bg-terracotta/10',
  },
  secure: {
    border: 'border-forest border-dashed',
    text: 'text-forest dark:text-paper',
    bg: 'bg-forest/5 dark:bg-paper/5',
  },
};

const rotations = {
  left: '-rotate-1',
  right: 'rotate-1',
  none: 'rotate-0',
};

const sizeStyles = {
  sm: 'text-[0.68rem] px-1.5 py-0.5 tracking-wider',
  md: 'text-xs px-2.5 py-1 tracking-widest',
  lg: 'text-sm px-3.5 py-1.5 tracking-widest font-bold',
};

export const Stamp: React.FC<StampProps> = ({
  children,
  variant = 'measured',
  rotate = 'right',
  className = '',
  size = 'md',
}) => {
  const v = variantStyles[variant];

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono uppercase font-semibold border-2 rounded-stamp select-none ${v.border} ${v.text} ${v.bg} ${rotations[rotate]} ${sizeStyles[size]} ${className}`}
      style={{
        boxShadow: '0 1px 2px rgba(43, 33, 24, 0.06), inset 0 0 0 1px rgba(255, 255, 255, 0.1)',
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {children}
    </span>
  );
};
