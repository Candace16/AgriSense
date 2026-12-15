/**
 * Realistic Agronomic Disease Knowledge Base
 * Sourced directly from ICAR / Uttarakhand Krishi Vigyan Kendra agronomic protocols.
 * Used for offline on-device client inference and demonstration.
 */

export interface TreatmentDetails {
  nameEn: string;
  nameHi: string;
  dosageEn: string;
  dosageHi: string;
  timingEn: string;
  timingHi: string;
  precautionsEn: string;
  precautionsHi: string;
}

export interface DiseaseRecord {
  id: string;
  cropId: 'tomato' | 'potato' | 'wheat' | 'apple' | 'rice' | 'millet';
  cropEn: string;
  cropHi: string;
  nameEn: string;
  nameHi: string;
  pathogen: string;
  severity: 'low' | 'moderate' | 'high';
  symptomsEn: string;
  symptomsHi: string;
  organic: TreatmentDetails;
  chemical: TreatmentDetails;
  preventionEn: string;
  preventionHi: string;
}

export const DISEASE_DATABASE: Record<string, DiseaseRecord> = {
  'wheat-rust': {
    id: 'wheat-rust',
    cropId: 'wheat',
    cropEn: 'Wheat',
    cropHi: 'गेहूं',
    nameEn: 'Common Stripe Rust',
    nameHi: 'गेहूं का पीला रतुआ (गेरुआ)',
    pathogen: 'Puccinia striiformis f. sp. tritici',
    severity: 'high',
    symptomsEn: 'Linear yellow-orange pustules arranged in stripes along leaf veins; powder rubs off on fingers.',
    symptomsHi: 'पत्तियों की नसों पर लंबी पीली धारियों में फफोले; उंगलियों पर छूने से पीला चूर्ण लगता है।',
    organic: {
      nameEn: 'Neem-Cow Urine Bio-Extract (10%) + Wood Ash',
      nameHi: 'नीम-गोमूत्र काढ़ा (10%) + लकड़ी की राख',
      dosageEn: '1 liter fresh bio-extract + 100g ash dissolved in 10 liters water',
      dosageHi: '1 लीटर काढ़ा + 100 ग्राम राख 10 लीटर पानी में घोलकर',
      timingEn: 'Spray immediately upon first appearance of yellow stripes, repeat at 7-day intervals',
      timingHi: 'पीली धारियां दिखते ही तुरंत छिड़कें, 7 दिनों बाद दोहराएं',
      precautionsEn: 'Spray during sunny mornings; ensure full spray coverage on upper leaf surface.',
      precautionsHi: 'धूप वाले दिन सुबह छिड़कें; पत्ती की ऊपरी सतह पर पूरा छिड़काव करें।'
    },
    chemical: {
      nameEn: 'Propiconazole 25% EC (Tilt)',
      nameHi: 'प्रोपिकोनाज़ोल 25% ईसी (टिल्ट)',
      dosageEn: '1.0 ml per liter of water (200 ml per acre)',
      dosageHi: '1 मिली प्रति लीटर पानी (200 मिली प्रति एकड़)',
      timingEn: 'At initiation of pustules; second spray after 15 days if mountain fog persists',
      timingHi: 'फफोले दिखते ही छिड़काव करें; लगातार कोहरा रहने पर 15 दिन बाद दोहराएं',
      precautionsEn: 'Wear protective mask and gloves; respect 20-day pre-harvest interval.',
      precautionsHi: 'मास्क और दस्ताने पहनें; फसल कटाई से 20 दिन पहले छिड़काव रोक दें।'
    },
    preventionEn: 'Sow rust-resistant varieties suited for hill regions (e.g. HS-507, VL-892, VL-907).',
    preventionHi: 'पहाड़ी क्षेत्रों के लिए अनुशंसित रतुआ-रोधी किस्में (जैसे एचएस-507, वीएल-892) बोएं।'
  },
  'potato-late-blight': {
    id: 'potato-late-blight',
    cropId: 'potato',
    cropEn: 'Potato',
    cropHi: 'आलू',
    nameEn: 'Late Blight',
    nameHi: 'आलू का पछेती झुलसा',
    pathogen: 'Phytophthora infestans',
    severity: 'high',
    symptomsEn: 'Water-soaked irregular brown-black lesions, pale halo, delicate white mold underside in high humidity.',
    symptomsHi: 'पत्तियों पर गीले काले-भूरे धब्बे, किनारों पर पीला घेरा और नमी में पत्ती के नीचे सफेद फफूंद।',
    organic: {
      nameEn: 'Bordeaux Mixture (1:1:100) or Copper Oxychloride 50 WP',
      nameHi: 'बोर्डो मिश्रण (1%) या कॉपर ऑक्सीक्लोराइड 50 WP',
      dosageEn: '10g copper sulfate + 10g slaked lime per liter water (or 3g COC/L)',
      dosageHi: '10 ग्राम नीला थोथा + 10 ग्राम बुझा चूना प्रति लीटर पानी',
      timingEn: 'Preventative spray in cool, cloudy monsoon weather before rain peaks',
      timingHi: 'पहाड़ी मानसून के दौरान ठंडे और बादलों वाले मौसम में रोग से पहले',
      precautionsEn: 'Do not mix in galvanized/metal buckets; apply before heavy rainfall.',
      precautionsHi: 'लोहे या जस्ती बाल्टी में न बनाएं; तेज बारिश से पहले छिड़कें।'
    },
    chemical: {
      nameEn: 'Cymoxanil 8% + Mancozeb 64% WP (Curzate M8)',
      nameHi: 'साइमोक्सानिल 8% + मैंकोजेब 64% WP',
      dosageEn: '2.5 g per liter of water',
      dosageHi: '2.5 ग्राम प्रति लीटर पानी',
      timingEn: 'Immediately when dark lesions appear, repeat after 8-10 days',
      timingHi: 'काले धब्बे दिखते ही छिड़कें, 8-10 दिन बाद दोबारा करें',
      precautionsEn: 'Rotate with non-systemic protectant fungicide to avoid fungal resistance.',
      precautionsHi: 'फफूंद प्रतिरोध से बचने के लिए इसे अन्य कवकनाशी के साथ बदलें।'
    },
    preventionEn: 'Maintain terrace ridge drainage; remove and burn infected haulms before tuber harvest.',
    preventionHi: 'सीढ़ीदार खेतों में जल निकासी रखें; खुदाई से पहले प्रभावित पौधों को जला दें।'
  },
  'apple-scab': {
    id: 'apple-scab',
    cropId: 'apple',
    cropEn: 'Apple',
    cropHi: 'सेब',
    nameEn: 'Apple Scab',
    nameHi: 'सेब का स्कैब (पपड़ी रोग)',
    pathogen: 'Venturia inaequalis',
    severity: 'moderate',
    symptomsEn: 'Olive-green to velvety dark spots on leaves, puckered distorted margins, corky lesions on fruit.',
    symptomsHi: 'पत्तियों पर मखमली जैतूनी-काले गोल धब्बे, पत्तियां मुड़ना और फलों पर पपड़ीदार खुरदुरे धब्बे।',
    organic: {
      nameEn: 'Liquid Lime Sulfur (30° Baume) or Bio-Fungicide (Bacillus subtilis)',
      nameHi: 'तरल चूना-सल्फर घोल या बेसिलस सबटिलिस जैव कवकनाशी',
      dosageEn: '20 ml lime sulfur per 10 liters water',
      dosageHi: '20 मिली चूना-सल्फर प्रति 10 लीटर पानी',
      timingEn: 'At green-tip stage through pink bud and petal fall',
      timingHi: 'कलियों के फूटने के समय से लेकर पंखुड़ी गिरने तक',
      precautionsEn: 'Do not spray when ambient temperature exceeds 28°C to prevent phytotoxicity.',
      precautionsHi: '28°C से अधिक तापमान में न छिड़कें ताकि पत्तियां न झुलसें।'
    },
    chemical: {
      nameEn: 'Difenoconazole 25% EC (Score) or Captan 50% WP',
      nameHi: 'डाइफेनोकोनाज़ोल 25% ईसी (स्कोर)',
      dosageEn: '0.3 ml per liter of water (Score) or 2.5 g/L (Captan)',
      dosageHi: '0.3 मिली प्रति लीटर पानी (स्कोर) या 2.5 ग्राम/लीटर (कैप्टान)',
      timingEn: 'Within 48 hours of primary infection rain event',
      timingHi: 'संक्रमणकारी बारिश के 48 घंटों के भीतर',
      precautionsEn: 'Ensure high-pressure orchard sprayer reaches top canopy leaves.',
      precautionsHi: 'ऊंचे पेड़ों की ऊपरी शाखाओं तक दवा की बौछार पहुंचाएं।'
    },
    preventionEn: 'Rake and compost or destroy fallen orchard leaves in autumn to eliminate overwintering spores.',
    preventionHi: 'पतझड़ में गिरी हुई पत्तियों को इकट्ठा कर नष्ट करें ताकि फफूंद के बीजाणु समाप्त हों।'
  },
  'tomato-early-blight': {
    id: 'tomato-early-blight',
    cropId: 'tomato',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    nameEn: 'Early Blight',
    nameHi: 'अगेती झुलसा',
    pathogen: 'Alternaria solani',
    severity: 'moderate',
    symptomsEn: 'Dark brown concentric target rings on older bottom leaves; leaves turn yellow and drop prematurely.',
    symptomsHi: 'निचली पुरानी पत्तियों पर गहरे भूरे गोल छल्ले (टारगेट बोर्ड); पत्ती पीली पड़कर गिरती है।',
    organic: {
      nameEn: 'Trichoderma viride 1% WP + Neem Seed Kernel Extract (5%)',
      nameHi: 'ट्राइकोडर्मा विरिडी 1% WP + नीम बीज गिरी का अर्क (5%)',
      dosageEn: '5g Trichoderma + 50ml NSKE per liter of water',
      dosageHi: '5 ग्राम ट्राइकोडर्मा + 50 मिली नीम अर्क प्रति लीटर पानी',
      timingEn: 'Spray every 10 days starting when lowest terrace rows flower',
      timingHi: 'फूल आने के समय से हर 10 दिन में छिड़कें',
      precautionsEn: 'Spray during morning or late afternoon; avoid chemical mixers.',
      precautionsHi: 'सुबह या देर शाम छिड़कें; किसी रासायनिक दवा के साथ न मिलाएं।'
    },
    chemical: {
      nameEn: 'Chlorothalonil 75% WP or Azoxystrobin 23% SC',
      nameHi: 'क्लोरोथैलोनिल 75% WP या एजोक्सीस्ट्रोबिन 23% SC',
      dosageEn: '2.0 g per liter of water (Chlorothalonil)',
      dosageHi: '2.0 ग्राम प्रति लीटर पानी',
      timingEn: 'At first appearance of target spots on lower foliage',
      timingHi: 'निचली पत्तियों पर धब्बे दिखते ही',
      precautionsEn: 'Observe 5-day safe withholding period before picking ripe fruit.',
      precautionsHi: 'पके टमाटर तोड़ने से 5 दिन पहले छिड़काव बंद करें।'
    },
    preventionEn: 'Mulch soil surface with dry mountain pine needles to stop rain-splash spore transmission.',
    preventionHi: 'चीड़ की सूखी पत्तियों से पलवार (मल्चिंग) करें ताकि मिट्टी से छींटों द्वारा फफूंद न फैले।'
  },
  'healthy': {
    id: 'healthy',
    cropId: 'tomato',
    cropEn: 'Crop Leaf',
    cropHi: 'फसल पत्ती',
    nameEn: 'Healthy Leaf Tissue',
    nameHi: 'स्वस्थ पत्ती ऊतक',
    pathogen: 'None (Healthy Specimen)',
    severity: 'low',
    symptomsEn: 'Vibrant chlorophyll pigmentation, intact vascular veins, zero lesion spots or fungal mycelia.',
    symptomsHi: 'स्वस्थ हरा रंग, मजबूत नसें, किसी भी प्रकार के रोग के धब्बे या फफूंद नहीं।',
    organic: {
      nameEn: 'Jeevamrit Soil Tonic & Micronutrient Foliar Spray',
      nameHi: 'जीवामृत व सूक्ष्म पोषक तत्व छिड़काव',
      dosageEn: '1 liter filtered Jeevamrit per 10 liters irrigation water',
      dosageHi: '1 लीटर छना हुआ जीवामृत 10 लीटर पानी में',
      timingEn: 'Apply fortnightly during active vegetative shoot growth',
      timingHi: 'पौधों की बढ़वार के दौरान हर 15 दिन में',
      precautionsEn: 'Keep soil adequately moist; store natural inoculants in shade.',
      precautionsHi: 'मिट्टी में नमी बनाए रखें; जीवामृत को छाया में रखें।'
    },
    chemical: {
      nameEn: 'Balanced NPK Foliar Supplement (19:19:19)',
      nameHi: 'संतुलित एनपीके पोषक तत्व (19:19:19)',
      dosageEn: '3.0 g per liter of clean water',
      dosageHi: '3.0 ग्राम प्रति लीटर पानी',
      timingEn: 'Early morning spray every 20 days during pre-flowering',
      timingHi: 'फूल आने से पहले सुबह के समय हर 20 दिन में',
      precautionsEn: 'Avoid excessive nitrogen which promotes soft foliage vulnerable to blight.',
      precautionsHi: 'अधिक नाइट्रोजन से बचें जिससे पत्तियों में झुलसा रोग का खतरा न बढ़े।'
    },
    preventionEn: 'Continue regular crop rotation with mountain legumes (rajma, gahat/kulthi) to maintain soil vigor.',
    preventionHi: 'मिट्टी की उर्वरता बनाए रखने के लिए राजमा व गहत जैसी दालों के साथ फसल चक्र अपनाएं।'
  }
};
