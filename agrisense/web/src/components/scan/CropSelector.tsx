import React from 'react';
import { useTranslation } from 'react-i18next';
import { WheatIcon, PotatoIcon, TomatoIcon, AppleIcon, LeafIcon } from '../common/Icons';

export interface CropOption {
  id: string;
  nameEn: string;
  nameHi: string;
  IconComponent: React.FC<{ size?: number; className?: string; strokeWidth?: number }>;
}

const CROPS: CropOption[] = [
  { id: 'all', nameEn: 'Any supported crop', nameHi: 'कोई भी समर्थित फसल', IconComponent: LeafIcon },
  { id: 'wheat', nameEn: 'Wheat', nameHi: 'गेहूं', IconComponent: WheatIcon },
  { id: 'potato', nameEn: 'Potato', nameHi: 'आलू', IconComponent: PotatoIcon },
  { id: 'tomato', nameEn: 'Tomato', nameHi: 'टमाटर', IconComponent: TomatoIcon },
  { id: 'apple', nameEn: 'Apple', nameHi: 'सेब', IconComponent: AppleIcon },
  { id: 'rice', nameEn: 'Rice', nameHi: 'धान / चावल', IconComponent: LeafIcon },
  { id: 'millet', nameEn: 'Finger Millet (Mandua)', nameHi: 'मंडुआ / कोदा', IconComponent: LeafIcon },
];

interface CropSelectorProps {
  selectedCropId: string;
  onSelectCrop: (cropId: string) => void;
  demo?: boolean;
  disabled?: boolean;
}

export const CropSelector: React.FC<CropSelectorProps> = ({
  selectedCropId,
  onSelectCrop,
  demo = false,
  disabled = false,
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="cd-crops">
      {CROPS.filter(crop => demo || !['wheat', 'rice', 'millet'].includes(crop.id)).map(({ id, nameEn, nameHi, IconComponent }) => (
        <button key={id} type="button" disabled={disabled} aria-pressed={id === selectedCropId} onClick={() => onSelectCrop(id)}>
          <IconComponent size={25} />{isHi ? nameHi : nameEn}
        </button>
      ))}
    </div>
  );
};
