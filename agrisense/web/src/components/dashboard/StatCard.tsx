import React from 'react';
import { Stamp, type StampVariant } from '../common/Stamp';

interface StatCardProps {
  value: string | number;
  label: string;
  stampText?: string;
  stampVariant?: StampVariant;
  footnote?: string;
  icon?: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({
  value,
  label,
  stampText,
  stampVariant = 'measured',
  footnote,
  icon,
}) => {
  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 shadow-2xs flex flex-col justify-between transition-all hover:border-forest/40 dark:hover:border-moss/40">
      <div className="flex items-start justify-between gap-3 mb-2">
        <span className="text-xs font-serif font-bold tracking-wider uppercase text-soil/70 dark:text-paper/70">
          {label}
        </span>
        {icon && <div className="text-forest dark:text-moss">{icon}</div>}
      </div>

      <div className="my-2 flex items-baseline justify-between gap-2 flex-wrap">
        <span className="font-serif text-3xl sm:text-4xl font-extrabold text-soil dark:text-paper tracking-tight">
          {value}
        </span>

        {stampText && (
          <Stamp variant={stampVariant} size="sm">
            {stampText}
          </Stamp>
        )}
      </div>

      {footnote && (
        <p className="text-[11px] font-mono text-clay border-t border-clay/15 pt-2 mt-1">
          {footnote}
        </p>
      )}
    </div>
  );
};
