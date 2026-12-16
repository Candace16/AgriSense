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
    <div className="cd-stat">
      <div className="cd-stat-label">{icon}{label}</div>
      <div className="cd-stat-value">{value}</div>
      {stampText && <Stamp variant={stampVariant} size="sm">{stampText}</Stamp>}
      {footnote && <small className="block mt-2">{footnote}</small>}
    </div>
  );
};
