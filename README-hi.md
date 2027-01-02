# dsh-doublecheck

[![npm](https://img.shields.io/npm/v/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-doublecheck/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-doublecheck/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-doublecheck?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-doublecheck?ref=badge)

**"यह हो गया" को साक्ष्य-आधारित निर्णय में बदलें: पहले आवश्यकताओं की जाँच करें, परीक्षण को लाल फिर हरा सिद्ध करें, और हैंडऑफ़ से पहले चार-चरणीय गेट से डिलीवरेबल या रीवर्क तय करें।**
*DeepSeek Harness के लिए डिलीवरी गुणवत्ता गेट: आवश्यकताओं की पड़ताल करें, कार्यान्वयन का परीक्षण करें, डिलीवरी सिद्ध करें, और डिलीवरेबल/रीवर्क निर्णय के साथ हैंडऑफ़ नियंत्रित करें।*

<!-- automd:compat -->
DSH `>=0.3.0-rc.4 <0.5.0-0` (सत्यापित `v0.3.0-rc.4`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं · [简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **हिन्दी** · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **27,714** (2026-08-14 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-08-14:2026-12-21/dsh-doublecheck); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-doublecheck
```

![Real DSH Web UI screenshot showing the expanded doublecheck_skills tool-result card](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## अवलोकन

`dsh-doublecheck` दो समन्वित प्लगइन पंक्तियाँ — `doublecheck-grill` और `doublecheck-guard` — प्रदान करता है जो एक ही रीप्ले करने योग्य स्थायी सेशन लॉग को पढ़ती हैं। यह `grill → design → red → green → review → verify` अनुशासन चक्र को बंडल किए गए कौशल, मॉडल टूल और चार-चरणीय डिलीवरी गेट में बदलता है जो PR-तैयार `gate-report.md` और CI-तैयार `gate-report.json` उत्सर्जित करता है।

## त्वरित शुरुआत

### 1. प्लगइन इंस्टॉल करें

```sh
dsh plugin --profile web add dsh-doublecheck
```

`doublecheck-grill` और `doublecheck-guard` दोनों प्रोफ़ाइल के साथ स्वतः सक्रिय हो जाते हैं।

### 2. लाइव स्थिति जाँचें और गेट चलाएँ

```text
> /doublecheck status
> /gate status
> /gate run
```

शून्य-कॉन्फ़िग सख्त मोड (हर गेट पर `block` तीव्रता और आवश्यक कवरेज) के लिए, बंडल किया गया ओवरले पैच लगाएँ:

```sh
dsh --profile web --patch ./node_modules/dsh-doublecheck/strict.patch.yml
```

## मुख्य क्षमताएँ

- **आवश्यकता पड़ताल (`doublecheck-grill`)**: कोडिंग से पहले छह-आयामी विनिर्देश लॉक करने के लिए चार अनुशासन कौशल (`grill-requirements`, `red-green-tdd`, `delivery-review`, `delivery-proof`) और तीन टूल (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) शामिल हैं।
- **अनुशासन गार्ड (`doublecheck-guard`)**: `remind`, `warn`, या `block` तीव्रता पर आवश्यकता सहमति, लाल/हरे परीक्षण साक्ष्य और वैकल्पिक फ़ॉर्क एडवर्सरियल समीक्षा लागू करता है।
- **चार-चरणीय डिलीवरी गेट (`/gate run`)**: आवश्यकता पूछताछ (0 मॉडल कॉल), परीक्षण साक्ष्य (0 मॉडल कॉल, एग्ज़िट कोड + कवरेज), कार्यान्वयन संगति (केवल-पठन फ़ॉर्क समीक्षक), और समीक्षा निष्कर्ष (`dsh-auto-review` या स्थानीय समीक्षक) को एक निश्चित `deliverable` या `rework` निर्णय में समेकित करता है।
- **120-वर्ण सीमित स्थिति प्रोजेक्शन**: `doublecheck` सेशन प्रोजेक्शन (`stateVersion: 3`) को एक सीमित पंक्ति के रूप में उजागर करता है जो चैट ब्रिज और कॉम्पैक्ट स्टेटस बार में पूरी तरह रेंडर होता है।
- **दोषरहित CI सीरीयलाइज़ेशन**: `gate-report.json` को JSON या SARIF 2.1.0 में बदलने के लिए `doublecheck-gate` CLI शामिल है (एग्ज़िट `0` deliverable, `1` rework, `2` त्रुटि)।

## यह कैसे काम करता है

![dsh-doublecheck architecture: persistent session log folding into four-phase checklist, verdict rail, and gate-report/SARIF output](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. सभी अनुशासन तथ्य (`doublecheck_spec`, `ask_user_question`, शेल परीक्षण एग्ज़िट कोड, `autoReview/verdict`) विशुद्ध रूप से स्थायी सेशन लॉग से समेकित होते हैं, इसलिए फिर से शुरू करने या फ़ॉर्क करने पर समान निर्णय मिलते हैं।
2. आवश्यकताओं और परीक्षण साक्ष्य के लिए शून्य मॉडल कॉल की आवश्यकता होती है; संगति और स्थानीय समीक्षा बंडल किए गए `dsh-doublecheck-readonly` प्रीसेट (केवल `read`, `glob`, `grep`) के माध्यम से केवल-पठन फ़ॉर्क सबएजेंट चलाती हैं।
3. निर्णय `gate-report.md` और `gate-report.json` लिखते हैं जिनमें केवल गिनती, ID, गंभीरता और निर्णय होते हैं — कभी कच्चा सेशन टेक्स्ट या स्रोत कोड अंश नहीं।

## कमांड, टूल और UI

| सतह | प्रकार | उद्देश्य |
|---|---|---|
| `doublecheck_skills` | मॉडल टूल | चार बंडल किए गए अनुशासन कौशल सूचीबद्ध और लोड करें |
| `doublecheck_spec` | मॉडल टूल | छह-आयामी विनिर्देश को सेशन लॉग और `doublecheck-spec.md` में सहेजें |
| `doublecheck_report` | मॉडल टूल | अनुशासन साक्ष्य को `doublecheck-report.md` में समेकित करें |
| `/doublecheck status\|report\|on\|off` | स्लैश कमांड | चरण/टॉगल जाँचें, समेकित रिपोर्ट दिखाएँ या प्रति-सेशन प्रवर्तन टॉगल करें |
| `/gate status\|run\|config` | स्लैश कमांड | लाइव चेकलिस्ट देखें, चार-चरणीय गेट चलाएँ या प्रभावी कॉन्फ़िग प्रिंट करें |
| `doublecheck-gate` | CLI | CI पाइपलाइनों के लिए `gate-report.json` को JSON या SARIF 2.1.0 में सीरीयलाइज़ करें |

## कॉन्फ़िगरेशन

नीचे दी गई तालिका 8 सबसे सामान्य सेटिंग्स सूचीबद्ध करती है। सभी 39 कुंजियों और डिफ़ॉल्ट के लिए [docs/configuration.md](docs/configuration.md) देखें।

| कुंजी | डिफ़ॉल्ट | विवरण |
|---|---|---|
| `specFile` | `'doublecheck-spec.md'` | सहेजे गए विनिर्देश के लिए वर्कस्पेस Markdown फ़ाइल नाम (grill पंक्ति) |
| `reportFile` | `'doublecheck-report.md'` | डिलीवरी सारांश के लिए वर्कस्पेस Markdown फ़ाइल नाम (grill पंक्ति) |
| `intensity` | `'remind'` | grill, लाल/हरे और समीक्षा गेट के लिए प्रवर्तन तीव्रता (`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | बिना स्पष्ट `/doublecheck on\|off` ओवरराइड वाले सेशन के लिए डिफ़ॉल्ट टॉगल |
| `language` | `'en'` | इंजेक्ट किए गए अनुस्मारक, अस्वीकृति और गेट संदेशों की भाषा (`en` / `zh`) |
| `modules.adversary` | `false` | हरे परीक्षणों के बाद फ़ॉर्क एडवर्सरियल समीक्षक लॉन्च करें |
| `gate.enabled` | `true` | गेट पैनल और टर्न-सीमा लाल-आइटम संकेतों के लिए मुख्य टॉगल |
| `gate.review.engine` | `'auto'` | `auto` मौजूद होने पर `dsh-auto-review` निर्णय उपयोग करता है, अन्यथा स्थानीय समीक्षक; `local` हमेशा स्थानीय उपयोग करता है |

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **शून्य नेटवर्क, ऑडिट-सुरक्षित रिपोर्ट**: शून्य आउटबाउंड नेटवर्क कॉल के साथ `filesystem:read` और `filesystem:write` घोषित करता है। `gate-report.md` और `gate-report.json` संग्रहण से पहले सीक्रेट रेडैक्शन के साथ केवल गिनती, ID, गंभीरता और निर्णय रिकॉर्ड करते हैं। [PRIVACY.md](PRIVACY.md) देखें।
- **केवल-पठन समीक्षक सैंडबॉक्स**: बंडल किया गया `dsh-doublecheck-readonly` प्रीसेट केवल `read`, `glob`, और `grep` उपलब्ध कराता है। यदि होस्ट पर कोई प्रीसेट उपलब्ध नहीं है, तो समीक्षक झूठा पास बनाने के बजाय `unavailable` तय करते हैं।
- **सख्त परीक्षण एग्ज़िट-कोड नियम**: केवल सीधे रनर एग्ज़िट कोड ही हरे गिने जाते हैं (`&&` और स्पष्ट `pipefail` पाइपलाइन स्वीकार्य हैं; असुरक्षित `|`, `;`, `||`, और `&` अनदेखे किए जाते हैं)।
- **वोलेटाइल सेटिंग्स रीलोड**: `gate.*` ब्लॉक सेटिंग्स कार्ड संपादन के लिए `.volatile()` चिह्नित है और लोड पर पढ़ा जाता है (बदलाव अगले लोड पर लागू होते हैं)।

## संगतता

- **DeepSeek Harness**: `>=0.3.0-rc.4 <0.5.0-0` (सत्यापित `dsh-doublecheck-readonly` प्रीसेट और `stateVersion: 3` प्रोजेक्शन)।
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`।
- **Cordis / Schemastery**: `@deepseek-ai/cordis ^4.0.5-alpha.1 || ^4.2.0-alpha.3`, `@deepseek-ai/schemastery ^3.18.5-alpha.1 || ^3.20.0-alpha.3`।
- **सबपाथ एक्सपोर्ट**: `./grill`, `./guard`, और `./invariant` का समर्थन करता है।

## एक्सटेंशन और उन्नत उपयोग

- **CI गेट एकीकरण**: GitHub Code Scanning पर SARIF 2.1.0 परिणाम अपलोड करने या एग्ज़िट कोड से पुल रिक्वेस्ट गेट करने के लिए `doublecheck-gate --format sarif < gate-report.json` चलाएँ।
- **कस्टम आवश्यकता चेकलिस्ट**: अपनी टीम के अनिवार्य साइन-ऑफ़ मानदंडों से मेल खाने के लिए `gate.requirements.checklist` और `gate.requirements.minConfirmed` ओवरराइड करें।
- **मूल्यांकन रिपोर्ट इन्जेस्ट**: `dsh-eval` से `.eval-reports/report.json` को परीक्षण-साक्ष्य चरण में समेकित करने के लिए `gate.tests.evalReports.enabled` सक्षम करें।

## अक्सर पूछे जाने वाले प्रश्न

**`gate-report.md` और `doublecheck-report.md` में क्या अंतर है?**
`gate-report.md` / `.json` एक ऑडिट-सुरक्षित आर्टिफ़ैक्ट है जिसमें केवल गिनती, ID, गंभीरता और निर्णय होते हैं — PR और CI में पेस्ट करने के लिए सुरक्षित। `doublecheck-report.md` सेशन-केंद्रित सारांश है जो आपके विनिर्देश और परीक्षण कमांड का हवाला देता है और इसे सेशन के भीतर ही रहना चाहिए।

**मेरे परीक्षण पास हो गए — परीक्षण-साक्ष्य चरण अभी भी लाल क्यों है?**
जाँचें कि आपका कमांड `testCommandPatterns` से मेल खाता है और बिना `pipefail` के असुरक्षित पाइप (`|`), `;`, या `||` के पीछे रनर के एग्ज़िट कोड को छिपाता नहीं है।

**क्या `/gate run` बिना `dsh-auto-review` इंस्टॉल किए काम करता है?**
हाँ। `gate.review.engine: 'auto'` के साथ, यह मौजूद होने पर `dsh-auto-review` के निर्णय उपयोग करता है और अन्यथा स्थानीय केवल-पठन फ़ॉर्क समीक्षक पर फ़ॉलबैक करता है।

## इकोसिस्टम और इंटरऑपरेबिलिटी

- सहेजे गए समीक्षा निर्णयों और `dsh-eval` रिपोर्ट को स्वतः ग्रहण करने के लिए **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** के साथ जोड़ें।
- जब `/gate run` `rework` लौटाए तो सुरक्षित रूप से रोलबैक करने के लिए **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** के साथ जोड़ें।
- सभी 99 PerryLink DSH प्लगइन के पूर्ण कैटलॉग के लिए [docs/family.md](docs/family.md) देखें।

## विकास और लाइसेंस

```sh
pnpm install
pnpm run check
pnpm run build
```

रिलीज़ इतिहास के लिए [CHANGELOG.md](CHANGELOG.md) देखें। [Apache-2.0](LICENSE) के तहत लाइसेंस प्राप्त।

<!-- automd:footer -->
<!-- /automd:footer -->

## DSH के साथ संगतता

- **DeepSeek Harness `0.4.0-rc.1`** के साथ संगतता सत्यापित (Cordis 4.x जीवनचक्र और प्लगइन अनुबंध, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`)।
