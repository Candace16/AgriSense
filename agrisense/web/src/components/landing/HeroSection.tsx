import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useDataMode } from '../../api/mode';
import { LeafIcon, MagnifierIcon, CameraShutterIcon } from '../common/Icons';
import { Stamp } from '../common/Stamp';
import { SAMPLE_SPECIMENS, type SampleLeafSpecimen } from '../../mocks/sampleLeaves';

export const HeroSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [mode] = useDataMode();
  const demo = mode === 'demo';
  const isHi = i18n.language === 'hi';

  const [selectedSpecimen, setSelectedSpecimen] = useState<SampleLeafSpecimen>(SAMPLE_SPECIMENS[0]);
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(true);

  const handleTestSpecimen = (specimen: SampleLeafSpecimen) => {
    setSelectedSpecimen(specimen);
    setIsScanning(true);
    setHasScanned(false);
    setTimeout(() => {
      setIsScanning(false);
      setHasScanned(true);
    }, 900);
  };

  return (
    <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden contour-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-start">
          
          {/* Left Narrative Column (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2">
              <Stamp variant="secure" size="sm" rotate="none">
                {t('landing.heroTag')}
              </Stamp>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-5xl font-bold tracking-tight text-forest dark:text-paper leading-tight">
              {t('landing.heroTitle')}
            </h1>

            <p className="text-lg md:text-xl text-soil-muted dark:text-soil-muted max-w-2xl font-sans leading-relaxed">
              {t('landing.heroNarrative')}
            </p>

            {/* Quick Action Buttons */}
            <div className="pt-4 flex flex-wrap items-center gap-4">
              <button
                onClick={() => navigate('/scan')}
                className="inline-flex items-center gap-3 px-6 py-4 rounded-md bg-forest text-paper hover:bg-forest-light dark:bg-marigold dark:text-soil font-semibold text-base transition-all duration-200 shadow-field active:scale-95"
              >
                <CameraShutterIcon size={20} />
                <span>{t('landing.ctaScan')}</span>
              </button>

              <a
                href="#how-fl-works"
                className="inline-flex items-center gap-2 px-5 py-4 rounded-md border border-clay/40 text-forest dark:text-paper hover:bg-paper-muted/50 font-medium text-base transition-all"
              >
                <MagnifierIcon size={18} />
                <span>{t('landing.ctaHowItWorks')}</span>
              </a>
            </div>

          </div>

          {demo && (
            <div className="lg:col-span-5 relative lg:-mb-16">
              <div className="bg-paper-warm dark:bg-paper-warm border-2 border-clay/40 rounded-lg p-6 shadow-fieldLg relative">
                
                {/* Header Badge */}
                <div className="flex items-center justify-between pb-4 border-b border-clay/30">
                  <div className="flex items-center gap-2">
                    <LeafIcon size={18} className="text-moss" />
                    <span className="font-mono text-xs uppercase tracking-wider font-semibold text-soil-muted">
                      Field Specimen Tester
                    </span>
                  </div>
                  <Stamp variant="measured" size="sm" rotate="right">
                    {t('scan.demoExample')}
                  </Stamp>
                </div>
  
                {/* Interactive Specimen Preview Box */}
                <div className="my-5 relative bg-paper dark:bg-paper rounded border border-clay/30 p-4 flex flex-col items-center justify-center min-h-[220px] overflow-hidden">
                  {/* Simulated Leaf Vector Rendering */}
                  <img
                    src={selectedSpecimen.svgDataUri}
                    alt={selectedSpecimen.diseaseEn}
                    className="w-40 h-40 object-contain drop-shadow"
                  />
  
                  {/* Scanning sweep beam overlay */}
                  {isScanning && (
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-marigold/30 to-transparent animate-pulse pointer-events-none" />
                  )}
  
                  {/* Instant Location Tag */}
                  <div className="mt-2 text-[0.72rem] font-mono text-soil-muted">
                    📍 {selectedSpecimen.location}
                  </div>
                </div>
  
                {/* Diagnosis Readout Box */}
                {hasScanned && (
                  <div className="bg-paper-muted/60 dark:bg-paper-muted/30 rounded p-4 border border-clay/40 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono uppercase tracking-wider text-soil-muted">
                          {isHi ? selectedSpecimen.cropHi : selectedSpecimen.cropEn}
                        </span>
                        <h4 className="font-serif font-bold text-lg text-forest dark:text-paper leading-tight">
                          {isHi ? selectedSpecimen.diseaseHi : selectedSpecimen.diseaseEn}
                        </h4>
                      </div>
                      <Stamp variant="confirmed" size="sm" rotate="none">
                        {(selectedSpecimen.confidence * 100).toFixed(1)}% CONF
                      </Stamp>
                    </div>
  
  
                  </div>
                )}
  
                {/* Specimen Picker Buttons */}
                <div className="mt-5 pt-4 border-t border-clay/30">
                  <span className="block text-xs font-mono text-soil-muted mb-2">
                    {t('landing.trySample')}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {SAMPLE_SPECIMENS.map((specimen) => (
                      <button
                        key={specimen.id}
                        onClick={() => handleTestSpecimen(specimen)}
                        className={`px-2.5 py-2 rounded text-xs font-sans font-medium transition-all text-center border ${
                          selectedSpecimen.id === specimen.id
                            ? 'border-forest bg-forest text-paper dark:border-marigold dark:bg-marigold dark:text-soil shadow-sm'
                            : 'border-clay/40 hover:bg-paper-muted text-soil-muted'
                        }`}
                      >
                        <span className="block font-semibold">{isHi ? specimen.cropHi : specimen.cropEn}</span>
                        <span className="block text-[0.68rem] truncate opacity-85">
                          {isHi ? specimen.diseaseHi.split(' ')[0] : specimen.diseaseEn.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
  
              </div>
            </div>
          )}

        </div>
      </div>
    </section>
  );
};
