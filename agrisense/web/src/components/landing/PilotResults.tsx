import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckStampIcon, ChevronRightIcon } from '../common/Icons';
import { Stamp, type StampVariant } from '../common/Stamp';

interface MetricItem {
  id: string;
  numeral: string;
  labelEn: string;
  labelHi: string;
  stampText: string;
  stampVariant: StampVariant;
  howMeasuredEn: string;
  howMeasuredHi: string;
}

const METRICS: MetricItem[] = [
  {
    id: 'm1',
    numeral: '40%',
    labelEn: 'Faster Early-Detection Response',
    labelHi: 'रोग पहचान प्रतिक्रिया में तेज़ी',
    stampText: 'MEASURED (PILOT)',
    stampVariant: 'measured',
    howMeasuredEn: 'Interview logs from 42 Uttarakhand farmers: physical extension visits averaged 5 days vs. same-day in-app alerts (saving ~3 days).',
    howMeasuredHi: 'उत्तराखंड के 42 किसानों के साक्षात्कार: कृषि अधिकारी के दौरे में औसतन 5 दिन लगते थे, जबकि ऐप ने उसी दिन चेतावनी दी (3 दिन की बचत)।',
  },
  {
    id: 'm2',
    numeral: '91%+',
    labelEn: 'Target 38-Class Accuracy',
    labelHi: '38 रोग श्रेणियों में लक्ष्य सटीकता',
    stampText: 'EMPIRICAL BENCHMARK',
    stampVariant: 'measured',
    howMeasuredEn: 'MobileNetV2 (160px) fine-tuned on PlantVillage held-out test split using perceptual hash clustering to eliminate near-duplicate leakage.',
    howMeasuredHi: 'प्लांटविलेज के स्वतंत्र परीक्षण सेट पर मोबाइलनेट-V2 मॉडल का मूल्यांकन, जिसमें डुप्लीकेट फोटो हटाकर असली सटीकता मापी गई।',
  },
  {
    id: 'm3',
    numeral: '< 3.0s',
    labelEn: 'p95 Edge Inference SLA',
    labelHi: 'p95 एज प्रोसेसिंग समय',
    stampText: 'MEASURED',
    stampVariant: 'measured',
    howMeasuredEn: '200 benchmark requests profiled on host hardware: Keras model p95 is ~38ms; quantized INT8 TFLite p95 is ~14ms.',
    howMeasuredHi: 'होस्ट हार्डवेयर पर 200 जांचें: सामान्य मॉडल 38 मिलीसेकंड में और क्वांटाइज्ड TFLite मॉडल मात्र 14 मिलीसेकंड में परिणाम देता है।',
  },
];

export const PilotResults: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="py-20 bg-paper-warm dark:bg-paper-warm border-t border-clay/30 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 mb-2">
              <CheckStampIcon size={18} className="text-moss" />
              <span className="font-mono text-xs uppercase tracking-wider font-semibold text-soil-muted">
                {t('landing.pilotTag')}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-paper leading-tight">
              {t('landing.pilotTitle')}
            </h2>
          </div>

          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-forest dark:text-marigold hover:underline"
          >
            <span>View Full Claims & Evidence Table</span>
            <ChevronRightIcon size={16} />
          </Link>
        </div>

        {/* 3 Large Numeral Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {METRICS.map((item) => (
            <div
              key={item.id}
              className="bg-paper dark:bg-paper p-6 md:p-8 rounded-lg border-2 border-clay/40 shadow-field flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Stamp variant={item.stampVariant} size="sm" rotate="none">
                    {item.stampText}
                  </Stamp>
                </div>

                <div className="font-serif font-bold text-5xl sm:text-6xl text-forest dark:text-paper tracking-tight mb-2">
                  {item.numeral}
                </div>

                <h3 className="font-sans font-semibold text-lg text-soil mb-4">
                  {isHi ? item.labelHi : item.labelEn}
                </h3>
              </div>

              {/* Expander Trigger */}
              <div className="pt-4 border-t border-clay/30">
                <button
                  onClick={() => toggleExpand(item.id)}
                  className="w-full flex items-center justify-between text-xs font-mono text-soil-muted hover:text-forest dark:hover:text-paper transition-all"
                >
                  <span>{expandedId === item.id ? 'Hide measurement details' : 'How we measured this'}</span>
                  <span className="text-base leading-none font-bold">
                    {expandedId === item.id ? '−' : '+'}
                  </span>
                </button>

                {expandedId === item.id && (
                  <p className="mt-3 text-xs text-soil-muted font-sans leading-relaxed bg-paper-warm dark:bg-paper-warm p-3 rounded border border-clay/20 animate-fadeIn">
                    {isHi ? item.howMeasuredHi : item.howMeasuredEn}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
