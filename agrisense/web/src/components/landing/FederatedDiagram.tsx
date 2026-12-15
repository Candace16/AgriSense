import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LockPrivacyIcon, CheckStampIcon, RotateCcwIcon } from '../common/Icons';
import { Stamp } from '../common/Stamp';

interface StepDetail {
  number: number;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  activePacketState: 'idle' | 'local_train' | 'send_weights' | 'aggregate' | 'broadcast';
}

const STEPS: StepDetail[] = [
  {
    number: 1,
    titleEn: 'Train Locally on the Farm',
    titleHi: 'खेत पर स्थानीय प्रशिक्षण',
    descEn: 'In this training example, each node uses its local image dataset to update the model.',
    descHi: 'इस प्रशिक्षण उदाहरण में हर नोड अपने स्थानीय चित्रों से मॉडल को अपडेट करता है।',
    activePacketState: 'local_train',
  },
  {
    number: 2,
    titleEn: 'Send Only Model Weights',
    titleHi: 'केवल मॉडल वेट्स (संख्याएं) भेजना',
    descEn: 'Each training node sends model updates and training metrics to the coordinator.',
    descHi: 'हर प्रशिक्षण नोड मॉडल अपडेट और प्रशिक्षण के आँकड़े समन्वयक को भेजता है।',
    activePacketState: 'send_weights',
  },
  {
    number: 3,
    titleEn: 'Aggregate with FedAvg / FedProx',
    titleHi: 'केंद्रीय सर्वर पर संयुक्त संतुलन',
    descEn: 'The Flower coordinator combines model updates, weighted by each node’s sample count.',
    descHi: 'Flower समन्वयक हर नोड की नमूना संख्या के आधार पर मॉडल अपडेट को मिलाता है।',
    activePacketState: 'aggregate',
  },
  {
    number: 4,
    titleEn: 'Everyone Gets Smarter',
    titleHi: 'सबके पास सुधरा हुआ मॉडल',
    descEn: 'After validation, the updated model can be packaged for distribution.',
    descHi: 'सत्यापन के बाद अपडेट किए गए मॉडल को वितरण के लिए तैयार किया जा सकता है।',
    activePacketState: 'broadcast',
  },
];

export const FederatedDiagram: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [activeStep, setActiveStep] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Auto-advance step if playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev >= 4 ? 1 : prev + 1));
    }, 4500);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const step = STEPS[activeStep - 1];

  // 5 Simulated Regional Farm Nodes
  const nodes = [
    { id: 1, name: 'Almora', x: 120, y: 90, crop: 'Apple & Potato' },
    { id: 2, name: 'Tehri', x: 280, y: 70, crop: 'Tomato & Maize' },
    { id: 3, name: 'Chamoli', x: 440, y: 90, crop: 'Wheat & Rice' },
    { id: 4, name: 'Pauri', x: 180, y: 250, crop: 'Potato & Pea' },
    { id: 5, name: 'Nainital', x: 380, y: 250, crop: 'Apple & Peach' },
  ];

  return (
    <section id="how-fl-works" className="py-20 bg-paper dark:bg-paper relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 mb-3">
            <LockPrivacyIcon size={18} className="text-moss" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold text-soil-muted">
              {t('landing.howFlTag')}
            </span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-paper leading-tight">
            {t('landing.howFlTitle')}
          </h2>
        </div>

        {/* Step-through Controller Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {STEPS.map((s) => (
            <button
              key={s.number}
              onClick={() => {
                setActiveStep(s.number);
                setIsPlaying(false);
              }}
              className={`p-4 rounded-md text-left transition-all border ${
                activeStep === s.number
                  ? 'border-forest bg-forest text-paper dark:border-marigold dark:bg-marigold dark:text-soil shadow-field'
                  : 'border-clay/30 bg-paper-warm hover:bg-paper-muted text-soil-muted'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs font-bold uppercase tracking-wider">
                  Step 0{s.number}
                </span>
                {activeStep === s.number && <CheckStampIcon size={16} />}
              </div>
              <h4 className="font-serif font-bold text-sm leading-snug">
                {isHi ? s.titleHi : s.titleEn}
              </h4>
            </button>
          ))}
        </div>

        {/* Main Interactive Diagram Canvas & Explainer Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-paper-warm dark:bg-paper-warm border-2 border-clay/40 rounded-lg p-6 lg:p-8 shadow-fieldLg">
          
          {/* Left Canvas: Custom Animated SVG (7 cols) */}
          <div className="lg:col-span-7 relative flex items-center justify-center bg-paper dark:bg-paper rounded border border-clay/30 p-4 min-h-[380px] overflow-hidden">
            
            <svg
              viewBox="0 0 560 340"
              className="w-full h-auto max-h-[360px] select-none"
              aria-label="Federated Learning Diagram showing 5 Uttarakhand nodes and central aggregator"
            >
              {/* Himalayan Mountain Ridge silhouette in background */}
              <path
                d="M10 210 Q 90 140 180 180 T 360 160 T 550 200 L 550 330 L 10 330 Z"
                fill="none"
                stroke="#8E7E70"
                strokeWidth="0.75"
                strokeDasharray="4 3"
                opacity="0.3"
              />

              {/* Connecting Flight Lines from Nodes to Aggregator (280, 160) */}
              {nodes.map((node) => (
                <g key={`line-${node.id}`}>
                  <line
                    x1={node.x}
                    y1={node.y}
                    x2={280}
                    y2={160}
                    stroke="#8E7E70"
                    strokeWidth="1.5"
                    strokeDasharray={activeStep === 2 || activeStep === 4 ? '5 5' : 'none'}
                    opacity="0.4"
                  />

                  {/* Flowing Weight Packets (Visible during step 2 and step 4) */}
                  {(activeStep === 2 || activeStep === 4) && (
                    <circle
                      cx={activeStep === 2 ? (node.x + 280) / 2 : 280}
                      cy={activeStep === 2 ? (node.y + 160) / 2 : 160}
                      r="5"
                      fill="#E0A100"
                      className="animate-pulse"
                    />
                  )}
                </g>
              ))}

              {/* Central Flower Aggregator Node */}
              <g transform="translate(280, 160)">
                <circle
                  r="36"
                  fill="#1F3A2B"
                  stroke="#E0A100"
                  strokeWidth="2.5"
                  className={activeStep === 3 ? 'animate-pulse' : ''}
                />
                <text
                  textAnchor="middle"
                  dy="-4"
                  fill="#F4EFE4"
                  fontFamily="Fraunces, serif"
                  fontSize="11"
                  fontWeight="bold"
                >
                  Flower Server
                </text>
                <text
                  textAnchor="middle"
                  dy="12"
                  fill="#FAF6ED"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8.5"
                  letterSpacing="0.05em"
                >
                  FedAvg / FedProx
                </text>
              </g>

              {/* 5 Edge Farm Nodes */}
              {nodes.map((node) => (
                <g key={`node-${node.id}`} transform={`translate(${node.x}, ${node.y})`}>
                  {/* Farm Cottage Base */}
                  <rect
                    x="-28"
                    y="-22"
                    width="56"
                    height="44"
                    rx="3"
                    fill="#FAF6ED"
                    stroke="#1F3A2B"
                    strokeWidth="1.8"
                  />
                  {/* Roof */}
                  <polygon
                    points="-32,-22 0,-40 32,-22"
                    fill="#C4582F"
                    stroke="#1F3A2B"
                    strokeWidth="1.5"
                  />
                  {/* Node Name */}
                  <text
                    textAnchor="middle"
                    dy="-3"
                    fill="#1F3A2B"
                    fontFamily="Instrument Sans, sans-serif"
                    fontSize="9.5"
                    fontWeight="bold"
                  >
                    {node.name}
                  </text>
                  {/* Status Indicator */}
                  <circle
                    cx="0"
                    cy="12"
                    r="3.5"
                    fill={activeStep === 1 ? '#5C7A3E' : '#8E7E70'}
                  />

                  {/* Photo Stack with Lock (Visible Guarantee) */}
                  <g transform="translate(18, -26)">
                    <rect x="0" y="0" width="14" height="12" rx="1.5" fill="#1F3A2B" />
                    <circle cx="7" cy="5" r="2" fill="#FAF6ED" />
                  </g>
                </g>
              ))}
            </svg>

            {/* Permanent Privacy Invariant Label */}
            <div className="absolute bottom-3 left-4 bg-paper-warm/95 dark:bg-paper-warm/95 border border-moss/50 px-3 py-1 rounded text-[0.72rem] font-mono text-moss font-semibold flex items-center gap-1.5 shadow-sm">
              <LockPrivacyIcon size={13} />
              <span>{t('landing.trainingExample')}</span>
            </div>
          </div>

          {/* Right Explainer Box (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2">
              <Stamp variant="secure" size="sm" rotate="none">
                PROTOCOL PHASE 0{step.number}
              </Stamp>
              <span className="text-xs font-mono text-soil-muted">
                {isPlaying ? 'Auto-Advancing' : 'Manual Stepped'}
              </span>
            </div>

            <h3 className="font-serif text-2xl font-bold text-forest dark:text-paper leading-tight">
              {isHi ? step.titleHi : step.titleEn}
            </h3>

            <p className="text-sm md:text-base text-soil-muted leading-relaxed font-sans">
              {isHi ? step.descHi : step.descEn}
            </p>

            {/* Play / Pause Toggle Button */}
            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-3.5 py-1.5 rounded border border-clay/40 text-xs font-mono text-soil-muted hover:bg-paper-muted flex items-center gap-1.5 transition-all"
              >
                <RotateCcwIcon size={14} />
                <span>{isPlaying ? 'Pause Animation' : 'Auto Play'}</span>
              </button>

              <span className="text-xs font-mono text-soil-muted">
                Pre-calibrated for Uttarakhand hill terrain
              </span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
