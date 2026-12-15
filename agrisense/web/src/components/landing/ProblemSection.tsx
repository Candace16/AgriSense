import React from 'react';
import { useTranslation } from 'react-i18next';
import { NotebookIcon } from '../common/Icons';

export const ProblemSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <section className="py-20 bg-paper-warm dark:bg-paper-warm border-y border-clay/30 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-2xl mb-16">
          <div className="inline-flex items-center gap-2 mb-3">
            <NotebookIcon size={18} className="text-forest dark:text-marigold" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold text-soil-muted">
              {t('landing.problemSectionTag')}
            </span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-paper leading-tight">
            {t('landing.problemTitle')}
          </h2>
        </div>

        {/* Editorial Narrative with Margin Notes (Asymmetric 12-column layout) */}
        <div className="space-y-16">

          {/* Narrative Block 1: Scarcity of agronomists */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-l-2 border-clay/40 pl-6 lg:pl-10">
            <div className="lg:col-span-8 space-y-3">
              <span className="font-mono text-xs font-semibold uppercase text-terracotta tracking-wider">
                Fact 01 • Geography vs Speed
              </span>
              <h3 className="font-serif text-2xl font-bold text-forest dark:text-paper">
                {isHi
                  ? 'दूरदराज की पहाड़ी घाटियों में कृषि विशेषज्ञ तक पहुँचना कठिन हो सकता है।'
                  : 'Remote farms can be difficult for agronomists to reach.'}
              </h3>
              <p className="text-base text-soil-muted leading-relaxed font-sans">
                {isHi
                  ? 'जब तक विशेषज्ञ रामगढ़ या मुक्तेश्वर की ढलानों पर पहुंचते हैं, तब तक आलू का पछेती झुलसा या सेब का स्कैब पूरी घाटी के बागानों में फैल चुका होता है। किसान तब तक महंगे रासायनिक छिड़काव पर निर्भर हो जाते हैं जो अक्सर बेअसर साबित होते हैं।'
                  : 'By the time a district scientist rides out to the terraces of Ramgarh or Mukteshwar, fungal spores of Late Blight or Apple Scab have already drifted into adjacent orchards. Farmers are forced to gamble on expensive, generic chemical sprays that often fail.'}
              </p>
            </div>

          </div>

          {/* Narrative Block 2: Patchy connectivity & Cloud failure */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-l-2 border-clay/40 pl-6 lg:pl-10">
            <div className="lg:col-span-8 space-y-3">
              <span className="font-mono text-xs font-semibold uppercase text-marigold tracking-wider">
                Fact 02 • The 2G Signal Barrier
              </span>
              <h3 className="font-serif text-2xl font-bold text-forest dark:text-paper">
                {isHi
                  ? 'खेत में 4G नहीं होता। क्लाउड-आधारित ऐप्स सर्वर से कनेक्ट होने में दम तोड़ देते हैं।'
                  : 'Cloud-first apps die in the valley shade where mobile signals drop to 2G or zero.'}
              </h3>
              <p className="text-base text-soil-muted leading-relaxed font-sans">
                {t('scan.subtitle')}
              </p>
            </div>

          </div>

          {/* Narrative Block 3: Language and dignity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-l-2 border-clay/40 pl-6 lg:pl-10">
            <div className="lg:col-span-8 space-y-3">
              <span className="font-mono text-xs font-semibold uppercase text-moss tracking-wider">
                Fact 03 • Language & Dignity
              </span>
              <h3 className="font-serif text-2xl font-bold text-forest dark:text-paper">
                {isHi
                  ? 'अंग्रेजी के तकनीकी शब्द और जटिल चार्ट किसान को असहाय बना देते हैं।'
                  : 'English jargon and dense dashboards alienate the farmers who bear all the risk.'}
              </h3>
              <p className="text-base text-soil-muted leading-relaxed font-sans">
                {isHi
                  ? 'फसलों के रोगों के वैज्ञानिक लैटिन नाम या सरकारी फॉर्म जैसी कठिन भाषा किसी काम की नहीं होती। किसान को अपनी भाषा (हिंदी) में साफ़-साफ़ चाहिए: बीमारी क्या है, तुरंत क्या करें, और जैविक घोल कितना मिलाना है।'
                  : 'Scientific Latin binomials and complex analytical graphs are useless to an elder farmer reading a cracked screen in midday glare. Advice must speak directly: what is wrong, what organic preparation to brew, and when to step back and call the extension desk.'}
              </p>
            </div>
            {/* Margin Note */}
            <div className="lg:col-span-4 bg-paper dark:bg-paper p-4 rounded border border-clay/30 text-xs font-mono space-y-1 text-soil-muted shadow-sm">
              <span className="text-forest dark:text-marigold font-bold block uppercase tracking-wider">
                [Low-Literacy Mode]
              </span>
              <p>
                "One-tap voice read-out in conversational Hindi with large physical-style buttons ensures equal dignity for non-reading growers."
              </p>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
