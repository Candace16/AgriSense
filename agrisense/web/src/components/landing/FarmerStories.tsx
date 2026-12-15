import React from 'react';
import { useTranslation } from 'react-i18next';
import { TerraceHillIcon } from '../common/Icons';
import { Stamp } from '../common/Stamp';

export const FarmerStories: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const stories = [
    {
      name: 'Ramesh Singh Negi',
      village: 'Mukteshwar, Kumaon',
      crop: 'Apple & Potato',
      elevation: '2,140m elevation',
      quoteEn: '“When Late Blight hit two seasons ago, we waited four days for the block officer. By then, half the patch was black. Last season, the phone flagged early spots on Tuesday morning; we dusted wood ash and copper by dusk and saved the harvest.”',
      quoteHi: '“दो साल पहले जब झुलसा आया, तो अधिकारी के आने में चार दिन लग गए। तब तक आधी फसल काली पड़ चुकी थी। पिछले मौसम में फोन ने मंगलवार सुबह ही धब्बे पहचान लिए; हमने शाम तक राख और दवा छिड़क कर फसल बचा ली।”',
    },
    {
      name: 'Kamla Devi',
      village: 'Chamba, Tehri Garhwal',
      crop: 'Finger Millet (Mandua) & Tomato',
      elevation: '1,680m elevation',
      quoteEn: '“I don’t read English, and typing Latin names is impossible. In AgriSense, I hold the leaf inside the circle, and the phone speaks out the Bordeaux mixture dosage in my own tongue. It respects us.”',
      quoteHi: '“मैं अंग्रेजी नहीं पढ़ सकती। एग्रीसेंस में मैं पत्ते को गोल घेरे में रखती हूँ, और फोन मेरी अपनी भाषा में बोलकर घोल बनाने की मात्रा बता देता है। यह हमारे स्वाभिमान का ख्याल रखता है।”',
    },
  ];

  return (
    <section className="py-20 bg-paper-warm dark:bg-paper-warm border-t border-clay/30 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 mb-3">
            <TerraceHillIcon size={18} className="text-forest dark:text-marigold" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold text-soil-muted">
              Uttarakhand Field Profiles
            </span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-paper leading-tight">
            {isHi ? 'पहाड़ों की ज़मीनी आवाज़' : 'Stories from the Terraces'}
          </h2>
        </div>

        {/* 2 Editorial Quotes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {stories.map((story, idx) => (
            <div
              key={idx}
              className="bg-paper dark:bg-paper p-8 rounded-lg border-2 border-clay/40 shadow-field flex flex-col justify-between relative"
            >
              {/* Illustrative Stamp Notice */}
              <div className="flex items-center justify-between pb-4 border-b border-clay/30 mb-6">
                <div>
                  <h4 className="font-serif font-bold text-lg text-forest dark:text-paper">
                    {story.name}
                  </h4>
                  <span className="text-xs font-mono text-soil-muted">
                    {story.village} • {story.elevation}
                  </span>
                </div>
                <Stamp variant="simulated" size="sm" rotate="right">
                  ILLUSTRATIVE PROFILE
                </Stamp>
              </div>

              {/* Quote Body */}
              <blockquote className="font-sans text-base text-soil-muted italic leading-relaxed mb-6">
                {isHi ? story.quoteHi : story.quoteEn}
              </blockquote>

              {/* Crop Tag */}
              <div className="pt-4 border-t border-clay/30 text-xs font-mono text-moss font-semibold">
                Crops: {story.crop}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
