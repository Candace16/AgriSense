# Build AgriSense as a field notebook

Redesign the existing CropDet frontend, branded **AgriSense**, as a bilingual field notebook for a farmer holding a phone outdoors. Use the accompanying visual reference for composition, proportions, color and hierarchy. A farmer who opens Home should immediately see how to check a leaf. A farmer who finishes a scan should immediately understand what the model returned and what to do next.

Work in the existing React + TypeScript app in `agrisense/web`. Reuse its routes, prediction client, translations, camera, Demo fixtures and mode store. Use the following specification for the visual implementation. Interface copy below is proposed copy. Use the selected language throughout.

## Art direction

Make the leaf the most recognizable element on the page. On Home, frame a detailed botanical drawing like a specimen on squared field paper. Use a small printed caption, four crop marks and a short measurement rule without units. On Scan, that same frame holds the camera feed or the user's image. Reserve the illustration for Home and the pre-camera framing guide. Every submitted image should remain recognizable, with its aspect ratio intact.

| Element | Build specification |
|---|---|
| Day palette | Page `#F4EFE4`, card `#FAF6ED`, ink `#2B2118`, secondary ink `#62584B`, rule `#CBC3B3`, primary forest `#1F3A2B`, moss `#5C7A3E`, marigold `#E0A100`, terracotta `#C4582F`. Use marigold with dark ink. Use terracotta for an error icon or edge, with body text in ink. |
| Night palette | Page `#0F1813`, card `#15221B`, ink `#EDE7DA`, muted text `#B8C4B7`, rule `#46594C`. Primary button uses pale sage `#C3D7AC` with deep-green text. Keep actual leaf photos in their original colors. |
| Type | Fraunces 600 for titles, Instrument Sans 400/600 for prose and controls, JetBrains Mono 500 for scores, units and compact state labels. Use Noto Sans Devanagari for Hindi with a 1.65 line height and natural wrapping. Desktop hero 72/76 px, page title 48/54, section title 30/36, body 16/25, control 16/20, metadata 13/18. Mobile hero 42/46 and page title 34/40. Bundle fonts where feasible. |
| Grid | At 1280 px and wider, use a centered 1200 px content area, 12 columns and 24 px gutters. At 768–1279 px use 32 px side padding and 20 px gaps. Below 768 px use one column, 16 px side padding and 16 px gaps. Use 4, 8, 12, 16, 24, 32, 48 and 64 px spacing. |
| Surfaces | Use 1 px rules, 12 px panel corners and 8 px button corners. Give the Home specimen plate a subtle 3 px offset paper shadow. Use a faint 16 px paper grain on large backgrounds and contour lines on illustrations. Data tables, camera controls and reading surfaces stay visually quiet. |
| Controls | Primary is solid forest, secondary is outlined. Use one dominant action within a decision group. Standard buttons are 48 px tall with 20 px horizontal padding. All interactive targets are at least 44 × 44 px, or 56 × 56 px in Simple Mode. Selected choices have a checkmark or a filled radio circle. Use a 2 px marigold focus outline with a 2 px offset and a dark backing ring on pale surfaces. |

## Shared shell

Use a 72 px sticky header. Place the leaf mark and AgriSense wordmark on the left. Across the center place Home, Scan Leaf, Explore and About. Explore opens links to Dashboard, Regional Heatmap, Training Console, Model Health and Field History. Underline the current section in forest. Align the language switch and theme control to the right. On mobile use a 64 px header with brand, language and Menu. Put theme, navigation and Simple Farmer Portal in the menu. Keep a Simple Farmer Portal link visible on Home and in the shared footer. Include keyboard operation, Escape and focus return for menus and dialogs.

## Nine routes

| Route | Composition and interaction |
|---|---|
| **Home** `/` | A 6:6 split hero, left aligned. Headline “Check a crop leaf” on line one and “from the field.” on line two. Underline “field” with a single marigold stroke. Follow with “Photograph one leaf to see what the model finds and what to do next.” Place **Scan a leaf** and **Simple Farmer Portal** side by side. Place the specimen plate on the right, captioned “Leaf framing guide”. On phones show copy, actions, then plate. Below, explain the agricultural problem, then show the federated-learning diagram with illustrated nodes and labeled arrows, then privacy information. In Demo, append clearly labeled sample pilot results and farmer stories. |
| **Scan Leaf** `/scan` | Title left, Real/Demo segmented control right. Below, a narrow crop panel (4 columns) and broad capture panel (8). On phones show mode, crop, image and actions in that order. Show “Any supported crop” as the default. Real also offers Potato, Tomato and Apple. Demo adds the existing Wheat, Rice and Finger Millet options. Put **Open camera** and **Upload photo** immediately under the frame. Once active, show the shutter in the viewfinder. Support the existing native mobile capture path. Demo alone shows sample specimens. See states below. |
| **Dashboard** `/dashboard` | In Demo, a full-width provenance strip, title, then four summary cells divided by vertical rules. Below, a wide weekly trend with labeled axes and an adjacent outbreak alert. Follow with recent scans and participating nodes. Use the existing Demo values and units. Mobile uses a 2 × 2 summary grid then stacked panels. |
| **Regional Heatmap** `/heatmap` | In Demo, devote eight columns to the interactive map and four to details for the selected hotspot. Outline the selected marker and repeat its name in the detail heading. Keep a labeled severity legend inside the map frame. Put the timeline directly beneath the map with the selected date in text. On mobile place details beneath the slider. |
| **Training Console** `/fl-console` | In Demo, show the orchestration bar and current round above summary metrics. Give convergence curves the widest panel. Below it place the node matrix and the distribution of samples per node. Include legends, axis units and text labels for node states. Use the existing simulation controls. |
| **Model Health** `/model-health` | In Demo, start with dataset comparison cards, then latency benchmarks and the confidence-calibration chart. Put the confusion matrix and per-class table below. Right-align numeric cells. Expose full class names and preserve column headers on narrow screens. Identify these charts as sample metrics. Use the actual release and field reports for verified evidence links. |
| **Field History** `/history` | In Demo, plot selector beside the title, then summary cards. A dated vertical timeline occupies the left four columns. The selected entry opens the before/after image comparison on the right. Label both images, dates and the slider; make it keyboard adjustable. On phones stack the plot selector, summary, timeline and comparison. Use the existing example records. Real scans and local corrections stay outside this timeline. |
| **About** `/about` | Use a centered reading column, maximum 720 px wide. Lead with project purpose and an accessible explanation of privacy and data handling grounded in the actual implementation. In Demo append the claims table, evidence-integrity rules and linked citations. Let wider tables scroll within their own region. |
| **Simple Farmer Portal** `/simple` | Use a short header, language control and **Standard view** exit. Start with “What would you like to do?” In Real, place two large icon-and-text cards: **Check a leaf photo** and **Helpline information**. The first leads to capture; the second opens the existing contact information. In Demo, add **Listen to sample alerts** and place sample leaf guidance below. Cards are at least 144 px tall on desktop and 96 px on mobile, with 22 px labels. Arrange in one row when space permits, stacked on phones. Provide a stop control during speech. |

## Scan states and copy

Keep the page title and data mode visible through the scan. Replace the capture workspace with the current state. Translate status text, errors, accessible names and audio alongside headings.

| State | Visible content and next action |
|---|---|
| Capture | “Fit one whole leaf inside the frame.” Keep upload available when camera permission is denied or a camera is unavailable. An offline notice appears when the browser reports loss of connectivity. |
| Analyzing | Retain the submitted image. Overlay a gentle sweep and show “Checking your photo…” with a polite live announcement. Lock duplicate submission and mode switching. Under reduced motion show a static frame and text. |
| Confident success | Show the submitted photo, returned crop and disease or healthy label, then **Model confidence**, eligible ranked candidates and backend guidance. Use a number beside each confidence bar. Show measured backend latency only when supplied for a Real response. Offer **Scan another leaf** and read-aloud when supported. |
| Invalid or poor-quality image | Use the specific status. An unreadable file offers **Choose another photo**. A quality retake shows the returned guidance and **Retake photo**. Preserve upload as an alternative. |
| Uncertain prediction | Title “The model needs a clearer photo.” Show applicable guidance, labeled possible matches and **Retake photo**. |
| Unsupported crop or crop mismatch | For unsupported crops, explain the supported choices and show **Choose crop**. For mismatch, explain that the selection differs from the model's candidates, show the permitted candidates and let the user select again. |
| Insufficient validation support | Title “Too little validation data for this result.” Expose eligible candidates as possible matches. Make **Scan another leaf** the main action. |
| Model unavailable, offline or request failure | Name the actual condition, including timeout or unreadable response. Offer a retry or return to capture as appropriate. A failed Real request stays in Real. |
| Treatment and correction | Use Organic and Chemical tabs only when the existing eligibility function returns treatment for a confident, non-healthy result. Present supplied name, dosage, timing and precautions verbatim in the response language. Successful Real results may open a correction form. Label its confirmation “Correction saved on this device.” It is local feedback and has no training or expert-review effect. |

Place a short explanation beside scores: “Confidence is the model’s score for this class.” The public semantic leaf detector is offline. Avoid any verified-leaf badge or claim that the score proves the photo contains a leaf.

## Real and Demo behavior

Preserve mode persistence and cache clearing on switch. For the five analytics routes, Real mode shows the page title, “Live view unavailable”, one sentence explaining that an example is available, and a **View Demo** button. Only an explicit choice switches modes. Once in Demo, keep a visible **Demo data** strip above the contents with a way back to Real. The same distinction applies to Home stories, sample images, example metrics and spoken alerts. Keep page-loading and photo-analysis indicators distinct.

## Acceptance review

1. Compare Home and Scan with the visual reference at 1440 px and 390 px. Verify the 320 px layout and 200% zoom. Keep each primary action reachable and prevent whole-page horizontal scrolling.
2. Walk through Real capture, upload, success, each backend status, denied camera, offline, failed request and retry. Check Demo samples and the explicit mode gate on all five analytics routes.
3. Repeat capture and results in Hindi and night theme. Allow labels such as “पत्ती की फ़ोटो लें” and “फ़ोटो अपलोड करें” to wrap without clipping vowel marks. Check focus visibility, tab order, accessible chart summaries, read-aloud availability and reduced motion.
4. Build production CSS and inspect the rendered result. Confirm computed background, text color, font, padding and radius on the hero, selected crop, buttons and result card. If theme utilities are missing from the build, fix the project's CSS generation or apply the shared tokens in scoped CSS.
