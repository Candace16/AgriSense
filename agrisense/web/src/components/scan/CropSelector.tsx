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
    <div className="w-full">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CROPS.filter((crop) => demo || !['wheat', 'rice', 'millet'].includes(crop.id)).map((crop) => {
          const isSelected = selectedCropId === crop.id;
          const Icon = crop.IconComponent;

          return (
            <button
              key={crop.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectCrop(crop.id)}
              className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all min-h-[72px] text-center ${
                isSelected
                  ? 'border-forest dark:border-moss bg-forest/5 dark:bg-moss/15 text-forest dark:text-paper shadow-sm'
                  : 'border-clay/30 hover:border-clay/60 bg-paper dark:bg-soil/40 text-soil dark:text-paper/80'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-[1.02]'}`}
              aria-pressed={isSelected}
            >
              <div
                className={`p-1.5 rounded-full mb-1 transition-colors ${
                  isSelected ? 'text-forest dark:text-moss' : 'text-soil/60 dark:text-paper/60'
                }`}
              >
                <Icon size={26} strokeWidth={isSelected ? 2.2 : 1.75} />
              </div>
              <span className="font-serif text-sm font-semibold leading-tight">
                {isHi ? crop.nameHi : crop.nameEn}
              </span>
              <span className="text-[11px] font-sans opacity-60">
                {isHi ? crop.nameEn : crop.nameHi}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
