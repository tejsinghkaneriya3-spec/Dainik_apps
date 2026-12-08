export function getPrivacyPolicyHtml(): string {
  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>गोपनीयता नीति (Privacy Policy) - Dainik हिसाब किताब</title>
  <style>
    :root {
      --primary: #3B26CC;
      --text: #0F172A;
      --subtext: #475569;
      --bg: #F8FAFC;
      --card-bg: #FFFFFF;
      --border: #E2E8F0;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --text: #F8FAFC;
        --subtext: #94A3B8;
        --bg: #0F172A;
        --card-bg: #1E293B;
        --border: #334155;
      }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif;
      line-height: 1.6;
      color: var(--text);
      background-color: var(--bg);
      margin: 0;
      padding: 24px 16px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: var(--card-bg);
      padding: 32px;
      border-radius: 20px;
      border: 1px solid var(--border);
      box-shadow: 0 4px 20px rgba(0,0,0,0.05);
    }
    h1 { color: var(--primary); font-size: 26px; margin-top: 0; margin-bottom: 8px; }
    h2 { font-size: 19px; border-bottom: 2px solid var(--border); padding-bottom: 8px; margin-top: 28px; }
    h3 { font-size: 16px; margin-top: 18px; margin-bottom: 6px; }
    p, li { color: var(--subtext); font-size: 14.5px; }
    ul { padding-left: 20px; }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: #EEF2FF;
      color: #3B26CC;
      font-weight: 700;
      font-size: 12px;
      margin-bottom: 16px;
    }
    .contact-box {
      background: var(--bg);
      padding: 16px;
      border-radius: 12px;
      border: 1px solid var(--border);
      margin-top: 20px;
    }
    a { color: var(--primary); text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div class="badge">Google Play Developer Policy Compliant</div>
    <h1>Dainik हिसाब किताब - गोपनीयता नीति (Privacy Policy)</h1>
    <p><strong>प्रभावी तिथि (Effective Date):</strong> 26 नवंबर 2026 | <strong>अंतिम अद्यतन (Last Updated):</strong> 26 नवंबर 2026</p>
    <p>Dainik हिसाब किताब ("हम", "ऐप", या "हमारा") आपके व्यक्तिगत डेटा और गोपनीयता का सम्मान करता है। यह गोपनीयता नीति बताती है कि जब आप हमारे एंड्रॉइड एप्लिकेशन (पैकेज: <code>com.dainik.app</code>) और संबंधित वेब सेवाओं का उपयोग करते हैं, तो आपकी जानकारी कैसे सुरक्षित रखी जाती है।</p>

    <h2>1. डेटा संग्रहण और उपयोग (Data Collection & Usage)</h2>
    <p>Dainik हिसाब किताब मुख्य रूप से <strong>ऑफ़लाइन-फर्स्ट (Offline-First)</strong> आर्किटेक्चर पर काम करता है। आपका डेटा आपके नियंत्रण में है:</p>
    <ul>
      <li><strong>स्थानीय डेटा (Local Data):</strong> आपके नोट्स, कार्य (Tasks), दैनिक रिमाइंडर, खाता बुक के लेन-देन, खर्च और सेटिंग्स आपके डिवाइस के सुरक्षित स्टोरेज (IndexedDB / LocalStorage) में स्थानीय रूप से सहेजे जाते हैं। बिना आपकी अनुमति के यह डेटा डिवाइस से बाहर नहीं जाता।</li>
      <li><strong>खाता और प्रोफ़ाइल (Account Information):</strong> यदि आप Google से साइन-इन करते हैं, तो हम केवल आपका नाम, ईमेल पता और प्रोफ़ाइल चित्र प्राप्त करते हैं ताकि आपकी प्रोफ़ाइल और वैकल्पिक क्लाउड बैकअप को सुरक्षित रूप से सिंक किया जा सके।</li>
      <li><strong>बायोमेट्रिक डेटा (Biometric Authentication):</strong> ऐप अनलॉक करने के लिए प्रयुक्त फ़िंगरप्रिंट या फेस डेटा डिवाइस के हार्डवेयर एन्क्लेव (WebAuthn / Credential Manager) द्वारा प्रोसेस होता है। बायोमेट्रिक डेटा कभी भी ऐप या डेवलपर तक नहीं पहुँचता।</li>
    </ul>

    <h2>2. एंड्रॉइड डिवाइस अनुमतियाँ (Device Permissions)</h2>
    <p>Dainik हिसाब किताब केवल आवश्यक सुविधाओं के लिए ही अनुमतियाँ मांगता है:</p>
    <ul>
      <li><strong>कैमरा (CAMERA):</strong> केवल ऐप के भीतर QR कोड को लाइव स्कैन करने के लिए उपयोग किया जाता है। कोई भी फ़ोटो या वीडियो रिकॉर्ड या स्टोर नहीं किया जाता।</li>
      <li><strong>माइक्रोफ़ोन (RECORD_AUDIO):</strong> केवल तभी उपयोग किया जाता है जब आप वॉयस नोट बनाने या बोलकर टेक्स्ट टाइप (Speech-to-Text) करने के लिए माइक बटन दबाते हैं।</li>
      <li><strong>सूचनाएँ (POST_NOTIFICATIONS):</strong> आपके द्वारा निर्धारित दवा, पानी या दैनिक कार्यों के समय पर रिमाइंडर अलर्ट और अलार्म बजने के लिए उपयोग किया जाता है।</li>
      <li><strong>इंटरनेट (INTERNET):</strong> Google साइन-इन, वैकल्पिक क्लाउड सिंक, मुद्रा विनिमय दरें और AI उत्तर प्राप्त करने के लिए आवश्यक है।</li>
    </ul>

    <h2>3. तृतीय-पक्ष सेवाएँ और विज्ञापन नीति (Third-Party Services &amp; Google AdMob)</h2>
    <p>ऐप की स्थिरता, वैकल्पिक सिंक और निःशुल्क संचालन के लिए निम्नलिखित Google सेवाओं का उपयोग किया जाता है:</p>
    <ul>
      <li><strong>Google Firebase Auth &amp; Firestore:</strong> सुरक्षित लॉगिन और वैकल्पिक क्लाउड प्रोफ़ाइल सिंक।</li>
      <li><strong>Google AdMob विज्ञापन (Google Mobile Ads SDK):</strong> ऐप के कुछ अनुभागों में बैनर या वैकल्पिक रिवॉर्ड विज्ञापन दिखाने के लिए Google AdMob का उपयोग होता है। Google और उसके विज्ञापन भागीदार Android Advertising ID (<code>AD_ID</code>) या डिवाइस पहचानकर्ताओं का उपयोग व्यक्तिगत (Personalized) या गैर-व्यक्तिगत (Non-Personalized) विज्ञापन दिखाने के लिए कर सकते हैं। आप ऐप की <em>प्रोफ़ाइल ➔ Legal &amp; Compliance ➔ Ad Privacy &amp; Consent</em> सेटिंग या डिवाइस की <em>Settings ➔ Google ➔ Ads</em> से विज्ञापन वैयक्तिकरण (Ad Personalization) कभी भी बंद कर सकते हैं। अधिक जानकारी: <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">Google Advertising Privacy Policy</a>।</li>
      <li><strong>डेटा गोपनीयता सीमा:</strong> आपके व्यक्तिगत नोट्स, खाता बुक लेन-देन, खर्च, पासवर्ड या दस्तावेज़ वॉल्ट की कोई भी सामग्री कभी भी विज्ञापन नेटवर्क या तृतीय-पक्ष के साथ साझा नहीं की जाती। कैलकुलेटर, QR स्कैनर और डॉक्यूमेंट वॉल्ट में कोई विज्ञापन नहीं दिखाया जाता।</li>
      <li><strong>Google Gemini AI API:</strong> स्मार्ट नोट्स और वॉयस ट्रांसक्रिप्शन सहायता के लिए (केवल जब आप स्वयं AI फीचर का उपयोग करते हैं)।</li>
    </ul>

    <h2>4. डेटा मिटाने और नियंत्रण का अधिकार (Data Deletion Rights)</h2>
    <p>Google Play Store की नीतियों के अनुसार, उपयोगकर्ताओं को अपने डेटा पर पूर्ण नियंत्रण का अधिकार है:</p>
    <ul>
      <li><strong>स्थानीय डेटा साफ़ करना:</strong> आप ऐप में <em>प्रोफ़ाइल ➔ सभी डेटा मिटाएं</em> पर क्लिक करके कभी भी अपने फ़ोन से सारा डेटा एक साथ हटा सकते हैं।</li>
      <li><strong>खाता और क्लाउड डेटा मिटाना:</strong> यदि आपने Google लॉगिन किया है, तो आप <em>प्रोफ़ाइल ➔ खाता और क्लाउड डेटा मिटाएं</em> पर क्लिक करके अपना क्लाउड खाता और Firestore में संग्रहीत सभी डेटा तुरंत स्थायी रूप से हटा सकते हैं।</li>
      <li><strong>वेब द्वारा डेटा हटाने का अनुरोध:</strong> आप <a href="/data-deletion">डेटा हटाने के पेज</a> पर जाकर या सीधे डेवलपर को ईमेल भेजकर भी डेटा हटाने का अनुरोध कर सकते हैं।</li>
    </ul>

    <h2>5. बच्चों की गोपनीयता (Children's Privacy)</h2>
    <p>Dainik हिसाब किताब 13 वर्ष से कम आयु के बच्चों से जानबूझकर कोई व्यक्तिगत जानकारी एकत्र नहीं करता है। यदि कोई माता-पिता या अभिभावक पाते हैं कि उनके बच्चे ने बिना सहमति के जानकारी दी है, तो कृपया हमसे संपर्क करें, हम तुरंत डेटा हटा देंगे।</p>

    <h2>6. डेवलपर संपर्क (Developer Contact)</h2>
    <div class="contact-box">
      <p>यदि इस गोपनीयता नीति या आपके डेटा के संबंध में कोई प्रश्न या सुझाव हैं, तो आप सीधे डेवलपर से संपर्क कर सकते हैं:</p>
      <p><strong>डेवलपर:</strong> Dainik हिसाब किताब Team</p>
      <p><strong>ईमेल:</strong> <a href="mailto:tejsinghkaneriya3@gmail.com">tejsinghkaneriya3@gmail.com</a></p>
      <p><strong>वेबसाइट / सपोर्ट:</strong> <a href="https://github.com/tejsinghkaneriya3-spec/Dainik_apps">GitHub Project Repository</a></p>
    </div>
  </div>
</body>
</html>`;
}

export function getTermsHtml(): string {
  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>नियम और अस्वीकरण (Terms & Disclaimer) - Dainik हिसाब किताब</title>
  <style>
    :root {
      --primary: #3B26CC;
      --text: #0F172A;
      --subtext: #475569;
      --bg: #F8FAFC;
      --card-bg: #FFFFFF;
      --border: #E2E8F0;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --text: #F8FAFC;
        --subtext: #94A3B8;
        --bg: #0F172A;
        --card-bg: #1E293B;
        --border: #334155;
      }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif;
      line-height: 1.6;
      color: var(--text);
      background-color: var(--bg);
      margin: 0;
      padding: 24px 16px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: var(--card-bg);
      padding: 32px;
      border-radius: 20px;
      border: 1px solid var(--border);
    }
    h1 { color: var(--primary); font-size: 26px; margin-top: 0; }
    h2 { font-size: 19px; border-bottom: 2px solid var(--border); padding-bottom: 8px; margin-top: 28px; }
    p, li { color: var(--subtext); font-size: 14.5px; }
    .box { background: var(--bg); padding: 16px; border-radius: 12px; border: 1px solid var(--border); margin: 16px 0; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Dainik हिसाब किताब - नियम और कानूनी अस्वीकरण (Terms & Disclaimer)</h1>
    <p><strong>अंतिम अद्यतन:</strong> 26 नवंबर 2026</p>

    <h2>1. वित्तीय अस्वीकरण (Financial Bookkeeping Disclaimer)</h2>
    <div class="box">
      <p>Dainik हिसाब किताब का खाता बुक (Khata Book), दैनिक खर्च ट्रैकर और ऋण/ब्याज कैलकुलेटर विशुद्ध रूप से व्यक्तिगत और व्यावसायिक <strong>रिकॉर्ड-कीपिंग (Record Keeping)</strong> उपकरण हैं।</p>
      <ul>
        <li>Dainik हिसाब किताब कोई बैंक, गैर-बैंकिंग वित्तीय कंपनी (NBFC), या SEBI-पंजीकृत वित्तीय सलाहकार नहीं है।</li>
        <li>ऐप किसी भी प्रकार का वास्तविक धन हस्तांतरण, जमा या ऋण स्वीकृति नहीं करता है।</li>
        <li>लेन-देन की सत्यता और प्रविष्टियों के लिए उपयोगकर्ता स्वयं जिम्मेदार हैं। महत्वपूर्ण वित्तीय निर्णयों के लिए प्रमाणित वित्तीय विशेषज्ञ से सलाह लें।</li>
      </ul>
    </div>

    <h2>2. स्वास्थ्य और दवाई रिमाइंडर अस्वीकरण (Health & Medication Disclaimer)</h2>
    <div class="box">
      <p>ऐप में उपलब्ध दवाई, पानी पीने और दैनिक दिनचर्या के रिमाइंडर केवल एक <strong>सहायक डिजिटल सूचना (Assistive Alert)</strong> उपकरण हैं।</p>
      <ul>
        <li>फोन की बैटरी ऑप्टिमाइज़ेशन या साइलेंट मोड के कारण यदि सूचना छूट जाती है, तो ऐप किसी चिकित्सीय आपातकाल के लिए उत्तरदायी नहीं होगा।</li>
        <li>गंभीर जीवन-रक्षक दवाओं के लिए केवल डिजिटल रिमाइंडर पर निर्भर न रहें।</li>
      </ul>
    </div>

    <h2>3. AI सहायक अस्वीकरण (AI Assistant Disclaimer)</h2>
    <div class="box">
      <p>Dainik हिसाब किताब में उपलब्ध AI सहायक Google Gemini भाषा मॉडल द्वारा संचालित है। AI द्वारा दिए गए सुझाव, विचार या प्रारूप सामान्य उत्पादकता और जानकारी के उद्देश्य से हैं। यह किसी कानूनी, कर या आधिकारिक विशेषज्ञ सलाह का विकल्प नहीं है।</p>
    </div>

    <h2>4. बौद्धिक संपदा और उचित उपयोग</h2>
    <p>Dainik हिसाब किताब ऐप के सभी अधिकार, डिज़ाइन, लोगो और कोड कॉपीराइट द्वारा संरक्षित हैं। उपयोगकर्ता व्यक्तिगत या व्यावसायिक दैनिक कार्यों के प्रबंधन के लिए इसका निःशुल्क उपयोग कर सकते हैं।</p>
  </div>
</body>
</html>`;
}

export function getDataDeletionHtml(): string {
  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>डेटा और खाता मिटाने का अनुरोध (Data Deletion Request) - Dainik हिसाब किताब</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif;
      line-height: 1.6;
      background: #F8FAFC;
      color: #0F172A;
      margin: 0;
      padding: 32px 16px;
    }
    .card {
      max-width: 680px;
      margin: 0 auto;
      background: #FFFFFF;
      padding: 32px;
      border-radius: 20px;
      border: 1px solid #E2E8F0;
      box-shadow: 0 4px 20px rgba(0,0,0,0.06);
    }
    h1 { color: #3B26CC; font-size: 24px; margin-top: 0; }
    .step { background: #F1F5F9; padding: 14px 18px; border-radius: 12px; margin-bottom: 12px; }
    .btn {
      display: inline-block;
      background: #E11D48;
      color: white;
      padding: 10px 20px;
      border-radius: 10px;
      text-decoration: none;
      font-weight: bold;
      margin-top: 10px;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>Dainik हिसाब किताब - उपयोगकर्ता खाता और डेटा विलोपन (Account & Data Deletion)</h1>
    <p>Google Play Store नीति के अनुसार, उपयोगकर्ता अपने खाते और उससे जुड़े सभी डेटा को स्थायी रूप से हटाने का अनुरोध करने के लिए स्वतंत्र हैं।</p>

    <h3>विधि 1: ऐप के भीतर से तुरंत हटाएं (अनुशंसित)</h3>
    <div class="step">
      <strong>कदम:</strong>
      <ol>
        <li>अपने फोन में Dainik हिसाब किताब ऐप खोलें।</li>
        <li>नीचे दिए गए <strong>प्रोफ़ाइल (Profile)</strong> टैब पर जाएं।</li>
        <li>नीचे स्क्रॉल करें और <strong>"खाता और क्लाउड डेटा मिटाएं"</strong> या <strong>"सभी डेटा मिटाएं"</strong> बटन पर टैप करें।</li>
        <li>पुष्टि करें। आपका खाता, प्रोफ़ाइल और डेटाबेस से रिकॉर्ड तुरंत और स्थायी रूप से मिटा दिया जाएगा।</li>
      </ol>
    </div>

    <h3>विधि 2: ईमेल द्वारा विलोपन अनुरोध</h3>
    <div class="step">
      <p>यदि आपने ऐप अनइंस्टॉल कर दिया है, तो आप अपने पंजीकृत ईमेल से सीधे हमें ईमेल कर सकते हैं:</p>
      <p><strong>ईमेल:</strong> <a href="mailto:tejsinghkaneriya3@gmail.com?subject=DAINIK Account Deletion Request">tejsinghkaneriya3@gmail.com</a></p>
      <p>विषय लिखें: <em>DAINIK Account Deletion Request</em>। हम 48 घंटों के भीतर आपके खाते और उससे जुड़े सभी डेटा को सर्वर से स्थायी रूप से हटा देंगे।</p>
    </div>
  </div>
</body>
</html>`;
}
