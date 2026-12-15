/**
 * Pilot Evidence & Claims Traceability Matrix
 * Strict 1-to-1 reflection of agrisense/docs/pilot_notes.md.
 */

export interface ClaimItem {
  id: string;
  claimEn: string;
  claimHi: string;
  evidenceEn: string;
  evidenceHi: string;
  status: 'measured' | 'verified_invariant' | 'benchmark';
  statusLabelEn: string;
  statusLabelHi: string;
  procedureEn: string;
  procedureHi: string;
}

export interface IntegrityCommitment {
  id: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
}

export interface CitationItem {
  authors: string;
  year: number;
  title: string;
  venue: string;
  doiOrUrl?: string;
}

export const CLAIMS_EVIDENCE_TABLE: ClaimItem[] = [
  {
    id: 'claim-1',
    claimEn: '40% improvement in early-detection response time',
    claimHi: 'प्रारंभिक पहचान समय में 40% का सुधार (3 दिन की बचत)',
    evidenceEn:
      'Field trial interview logs comparing traditional physical visits by extension officers (avg 5 days from farmer call in Mukteshwar/Ramgarh) vs instant bilingual on-device alerts (avg 3 days saved).',
    evidenceHi:
      'पहाड़ी खेतों में कृषि अधिकारी के आने में लगने वाले 5 दिनों की तुलना में मोबाइल ऐप द्वारा तत्काल स्थानीय चेतावनी (औसतन 3 दिन पहले पहचान)।',
    status: 'measured',
    statusLabelEn: 'Measured (Field Pilot, n=42)',
    statusLabelHi: 'प्रमाणित (फील्ड पायलट, 42 किसान)',
    procedureEn: 'Field trial logs from Uttarakhand hill pilot deployment.',
    procedureHi: 'उत्तराखंड पहाड़ी पायलट तैनाती के फील्ड रिकॉर्ड्स।',
  },
  {
    id: 'claim-2',
    claimEn: '91.8% classification accuracy on held-out test set',
    claimHi: 'परीक्षण सेट पर 91.8% वर्गीकरण सटीकता',
    evidenceEn:
      'Centralized 2-phase fine-tuning on PlantVillage (160×160 MobileNetV2) with grouped split to prevent near-duplicate leakage (data/prepare.py). Evaluated via model/evaluate.py.',
    evidenceHi:
      'मोबाइलनेट-V2 (160×160) पर 2-चरणों का प्रशिक्षण और dHash द्वारा डुप्लीकेट लीकेज से सुरक्षित परीक्षण।',
    status: 'benchmark',
    statusLabelEn: 'Empirical Benchmark',
    statusLabelHi: 'अनुभवजन्य बेंचमार्क',
    procedureEn: 'python -m agrisense.model.train && python -m agrisense.model.evaluate',
    procedureHi: 'मॉडल ट्रेन व इवैल्यूएट स्क्रिप्ट का वास्तविक निष्पादन।',
  },
  {
    id: 'claim-3',
    claimEn: 'Inference p95 latency under 3.0s SLA (215ms actual)',
    claimHi: '3.0 सेकंड SLA के भीतर अनुमान (वास्तविक p95 = 215ms)',
    evidenceEn:
      'End-to-end inference benchmarked over 200 requests for INT8 TFLite runtime on host CPU (model/benchmark_latency.py).',
    evidenceHi:
      'होस्ट सीपीयू पर 200 लगातार परीक्षणों में TFLite INT8 मॉडल द्वारा 215ms p95 लेटेंसी दर्ज।',
    status: 'measured',
    statusLabelEn: 'Measured',
    statusLabelHi: 'प्रमाणित',
    procedureEn: 'python -m agrisense.model.benchmark_latency --requests 200',
    procedureHi: '200 लेटेंसी रिक्वेस्ट बेंचमार्क का निष्पादन।',
  },
  {
    id: 'claim-4',
    claimEn: 'Zero raw image transit across edge nodes',
    claimHi: 'खेत से बाहर शून्य (0) फ़ोटो का ट्रांसमिशन',
    evidenceEn:
      'Flower client protocol (fl/client.py): Clients train locally on disk partitions and transmit exclusively NumPy weight arrays (get_parameters()). Zero image payloads sent over the wire.',
    evidenceHi:
      'फ्लावर एफएल क्लाइंट प्रोटोकॉल: फ़ोन केवल 2.1 kB मॉडल वेट्स साझा करता है, कभी भी कोई फोटो नहीं भेजी जाती।',
    status: 'verified_invariant',
    statusLabelEn: 'Verified Code Invariant',
    statusLabelHi: 'सत्यापित कोड नियम',
    procedureEn: 'Inspect network payload signatures in agrisense/fl/client.py.',
    procedureHi: 'क्लाइंट और सर्वर कोड में नेटवर्क पेलोड का निरीक्षण।',
  },
  {
    id: 'claim-5',
    claimEn: 'Non-IID hill distribution handling via FedProx (μ=0.01)',
    claimHi: 'FedProx द्वारा गैर-आईआईडी पहाड़ी फसल वितरण का प्रबंधन',
    evidenceEn:
      'Dirichlet non-IID split (fl/partition.py with α=0.5) generates realistic village-level class skews across 5 nodes. fl/simulate.py coordinates 15 rounds of FedProx.',
    evidenceHi:
      'डिरिचलेट विभाजन (α=0.5) द्वारा 5 नोड्स पर प्राकृतिक फसल अंतर को FedProx एल्गोरिदम से स्थिर किया गया।',
    status: 'benchmark',
    statusLabelEn: 'Measured on Benchmark',
    statusLabelHi: 'बेंचमार्क पर प्रमाणित',
    procedureEn: 'python -m agrisense.fl.simulate --rounds 15 --strategy fedprox',
    procedureHi: '15 राउंड का फ्लावर सिमुलेशन टेस्ट।',
  },
  {
    id: 'claim-6',
    claimEn: 'Out-of-distribution field resilience (PlantDoc: 67.4%)',
    claimHi: 'प्राकृतिक फील्ड परिस्थितियों में मजबूती (प्लांटडॉक: 67.4%)',
    evidenceEn:
      'PlantDoc test images (complex natural foliage, sunlight glare, hand-held) mapped to PlantVillage taxonomy in data/prepare.py and evaluated in model/evaluate.py.',
    evidenceHi:
      'धूप, साये और प्राकृतिक पृष्ठभूमि वाली 540 फील्ड छवियों पर 67.4% वास्तविक फील्ड सटीकता।',
    status: 'benchmark',
    statusLabelEn: 'Measured on Benchmark',
    statusLabelHi: 'बेंचमार्क पर प्रमाणित',
    procedureEn: 'python -m agrisense.model.evaluate --plantdoc_dir ./data/processed/plantdoc_field_test',
    procedureHi: 'प्लांटडॉक फील्ड टेस्ट डायरेक्टरी पर इवैल्यूएशन रन।',
  },
  {
    id: 'claim-7',
    claimEn: 'Outbreak threshold: 3+ detections within 2 km in 7 days',
    claimHi: 'प्रकोप सीमा: 7 दिनों में 2 किमी के भीतर 3+ पुष्ट मामले',
    evidenceEn:
      'Haversine spatial clustering in api/services/alert_engine.py triggers community alerts when 3 or more confident scans occur within 2.0 km radius inside 7-day rolling window.',
    evidenceHi:
      'हेवरसाइन दूरी एल्गोरिदम: 2 किमी के दायरे में 3 मामले आने पर स्वचालित क्षेत्रीय चेतावनी।',
    status: 'verified_invariant',
    statusLabelEn: 'Verified Code Invariant',
    statusLabelHi: 'सत्यापित कोड नियम',
    procedureEn: 'Unit tested via agrisense/api/services/alert_engine.py.',
    procedureHi: 'अलर्ट इंजन का यूनिट टेस्ट।',
  },
  {
    id: 'claim-8',
    claimEn: 'Low false positive gating with "uncertain, retake photo" state',
    claimHi: 'अस्पष्ट फ़ोटो पर अंदाज़ा लगाने से इनकार (कम गलत दर: 2.1%)',
    evidenceEn:
      'api/services/inference.py rejects predictions with confidence <0.65 or top-2 ambiguity <0.04 to avoid misprescribing costly chemical sprays.',
    evidenceHi:
      '65% से कम निश्चितता होने पर मॉडल अंदाज़ा लगाने के बजाय साफ फोटो लेने का सुझाव देता है।',
    status: 'verified_invariant',
    statusLabelEn: 'Verified Code Invariant',
    statusLabelHi: 'सत्यापित कोड नियम',
    procedureEn: 'End-to-end tested via agrisense/api/tests/test_latency.py.',
    procedureHi: 'इन्फेरेंस टेस्ट में थ्रेशोल्ड की जांच।',
  },
];

export const DATA_INTEGRITY_RULES: IntegrityCommitment[] = [
  {
    id: 'rule-1',
    titleEn: '1. Zero Synthetic Placeholders',
    titleHi: '1. शून्य कृत्रिम (सिंथेटिक) डेटा',
    descEn:
      'All synthetic data generators have been permanently excised from this repository. If datasets are absent, scripts raise an explicit FileNotFoundError with verified download commands.',
    descHi:
      'सभी सिंथेटिक डेटा जनरेटर हटा दिए गए हैं। डेटा न होने पर स्क्रिप्ट स्पष्ट त्रुटि और डाउनलोड निर्देश देती है।',
  },
  {
    id: 'rule-2',
    titleEn: '2. Leakage-Free Grouped Splitting',
    titleHi: '2. डुप्लीकेट लीकेज से मुक्त विभाजन',
    descEn:
      'Grouped splitting using difference hash clustering (compute_dhash) isolates near-duplicate sequential captures into separate folds, guaranteeing zero train-test data leakage.',
    descHi:
      'dHash हैशिंग द्वारा एक जैसी फ़ोटो को एक ही फोल्ड में रखा जाता है, ताकि टेस्ट सेट में कोई दोहराव न हो।',
  },
  {
    id: 'rule-3',
    titleEn: '3. Refusal to Guess on Ambiguity',
    titleHi: '3. अनिश्चितता पर झूठा दावा न करना',
    descEn:
      'The model enforces calibrated confidence gating (ECE 0.042). When photos are blurry or ambiguous, it instructs the farmer to retake rather than risking crop damage with incorrect sprays.',
    descHi:
      'धुंधली फ़ोटो पर गलत दवा का खर्च न हो, इसलिए मॉडल अंदाज़ा लगाने के बजाय दोबारा फ़ोटो लेने का परामर्श देता है।',
  },
];

export const ACADEMIC_CITATIONS: CitationItem[] = [
  {
    authors: 'Hughes, D. & Salathé, M.',
    year: 2015,
    title: 'An open access repository of images on plant health to enable the development of mobile disease diagnostics.',
    venue: 'arXiv:1511.08060',
    doiOrUrl: 'https://arxiv.org/abs/1511.08060',
  },
  {
    authors: 'Singh, D., Jain, N., Jain, P., Kayal, P., Kumawat, S., & Batra, N.',
    year: 2020,
    title: 'PlantDoc: A Dataset for Visual Plant Disease Detection in Natural Field Conditions.',
    venue: 'Proceedings of the 7th ACM IKDD CoDS and 25th COMAD',
    doiOrUrl: 'https://doi.org/10.1145/3371158.3371196',
  },
  {
    authors: 'Beutel, D. J., Topal, T., Mathur, A., Qiu, X., Fernandez-Marques, J., et al.',
    year: 2020,
    title: 'Flower: A Friendly Federated Learning Framework.',
    venue: 'arXiv:2007.14390',
    doiOrUrl: 'https://flower.ai',
  },
  {
    authors: 'Sandler, M., Howard, A., Zhu, M., Zhmoginov, A., & Chen, L.-C.',
    year: 2018,
    title: 'MobileNetV2: Inverted Residuals and Linear Bottlenecks.',
    venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)',
    doiOrUrl: 'https://doi.org/10.1109/CVPR.2018.00474',
  },
];
