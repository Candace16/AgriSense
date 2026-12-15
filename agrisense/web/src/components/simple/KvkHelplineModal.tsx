import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TerraceHillIcon } from '../common/Icons';

interface KvkHelplineModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface KvkCenter {
  district: string;
  name: string;
  details: string;
  phone: string;
  isVerifiedNational: boolean;
}

const DISTRICT_KVK_LIST: KvkCenter[] = [
  {
    district: 'Nainital',
    name: 'KVK Mukteshwar (Nainital)',
    details: 'ICAR-IVRI Complex • 2,170m altitude desk',
    phone: '05942-286200',
    isVerifiedNational: false,
  },
  {
    district: 'Chamoli',
    name: 'KVK Chamoli (Gopeshwar)',
    details: 'Terraced Horticulture & High Altitude Extension',
    phone: '01372-252244',
    isVerifiedNational: false,
  },
  {
    district: 'Almora',
    name: 'KVK Almora (Matela)',
    details: 'ICAR-VPKAS (Vivekananda Parvatiya Krishi Anusandhan Sansthan)',
    phone: '05962-241031',
    isVerifiedNational: false,
  },
  {
    district: 'Tehri',
    name: 'KVK Tehri Garhwal (Ranichauri)',
    details: 'VCSG Uttarakhand University of Horticulture & Forestry',
    phone: '01376-252138',
    isVerifiedNational: false,
  },
  {
    district: 'Pauri',
    name: 'KVK Pauri Garhwal (Srinagar)',
    details: 'Garhwal Valley Field Advisory Desk',
    phone: '01346-250080',
    isVerifiedNational: false,
  },
];

export const KvkHelplineModal: React.FC<KvkHelplineModalProps> = ({ isOpen, onClose }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');

  if (!isOpen) return null;

  const filteredKvk =
    selectedDistrict === 'all'
      ? DISTRICT_KVK_LIST
      : DISTRICT_KVK_LIST.filter((k) => k.district === selectedDistrict);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-soil/75 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-lg bg-paper dark:bg-soil border-4 border-forest dark:border-moss rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl text-soil dark:text-paper max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-clay/30 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-forest/15 dark:bg-moss/20 text-forest dark:text-moss">
              <TerraceHillIcon size={32} />
            </div>
            <div>
              <span className="text-xs font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-forest text-paper">
                {isHi ? 'कृषि विज्ञान केंद्र' : 'KVK HELPLINE'}
              </span>
              <h3 className="font-serif text-2xl font-bold mt-1">
                {isHi ? 'कृषि विशेषज्ञ सहायता' : 'Agronomist Assistance'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full border border-clay/40 flex items-center justify-center text-lg hover:bg-forest/10 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Toll-Free National Card - Verified official government helpline */}
        <div className="bg-forest/10 border-2 border-forest/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-forest animate-pulse" />
              <span className="text-xs font-mono text-forest uppercase font-bold tracking-wide">
                {isHi ? 'आधिकारिक टोल-फ्री किसान कॉल सेंटर' : 'Official Kisan Call Centre'}
              </span>
            </div>
            <span className="font-serif text-2xl font-bold text-forest dark:text-moss">
              1800-180-1551
            </span>
            <p className="text-[11px] text-soil/75 dark:text-paper/75 mt-0.5">
              {isHi
                ? 'भारत सरकार द्वारा 24x7 प्रमाणित व सभी भाषाओं में निःशुल्क उपलब्ध।'
                : 'Govt. of India 24x7 verified helpline available toll-free in regional languages.'}
            </p>
          </div>

          <a
            href="tel:18001801551"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-forest text-paper font-serif font-bold text-sm text-center shadow-md hover:bg-forest/90 shrink-0"
          >
            📞 {isHi ? 'मुफ्त कॉल करें' : 'Call Free'}
          </a>
        </div>

        {/* Local District Filter */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase font-bold text-clay block">
              {isHi ? 'जिला चुनें (उत्तराखंड क्लस्टर):' : 'Select District Desk:'}
            </span>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="px-2.5 py-1 text-xs rounded-lg border border-clay/40 bg-paper dark:bg-soil text-soil dark:text-paper font-sans cursor-pointer"
            >
              <option value="all">{isHi ? 'सभी 5 जिले' : 'All 5 Districts'}</option>
              <option value="Nainital">Nainital (नैनीताल)</option>
              <option value="Chamoli">Chamoli (चमोली)</option>
              <option value="Almora">Almora (अल्मोड़ा)</option>
              <option value="Tehri">Tehri Garhwal (टिहरी)</option>
              <option value="Pauri">Pauri Garhwal (पौड़ी)</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {filteredKvk.map((kvk) => (
              <div
                key={kvk.district}
                className="p-3.5 rounded-xl border border-clay/30 bg-paper dark:bg-soil/50 flex justify-between items-center gap-2 hover:border-forest/50 transition-colors"
              >
                <div>
                  <h4 className="font-serif font-bold text-sm text-soil dark:text-paper">
                    {kvk.name}
                  </h4>
                  <p className="text-xs font-sans text-clay mt-0.5">{kvk.details}</p>
                </div>
                <a
                  href={`tel:${kvk.phone.replace(/[^0-9]/g, '')}`}
                  className="px-3.5 py-1.5 rounded-lg bg-soil/10 hover:bg-forest text-soil hover:text-paper font-mono text-xs font-bold border border-clay/40 shrink-0 transition-colors"
                >
                  {kvk.phone}
                </a>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-2xl border border-clay/40 font-serif text-sm font-bold hover:bg-forest/5 cursor-pointer text-soil dark:text-paper"
        >
          {isHi ? 'बंद करें' : 'Close'}
        </button>
      </div>
    </div>
  );
};
