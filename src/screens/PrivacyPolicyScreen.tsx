import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Card, Button } from '../components/UI';
import { AccountDeletionModal } from '../components/AccountDeletionModal';
import {
  ShieldCheck,
  Lock,
  Trash2,
  Mail,
  ArrowLeft,
  Camera,
  Mic,
  Bell,
  Scale,
} from 'lucide-react';

interface PrivacyPolicyScreenProps {
  onBack: () => void;
  onOpenAccountDeletion?: () => void;
  initialTab?: 'privacy' | 'terms' | 'deletion';
  currentUser?: User | null;
}

export const PrivacyPolicyScreen: React.FC<PrivacyPolicyScreenProps> = ({
  onBack,
  onOpenAccountDeletion,
  initialTab = 'privacy',
  currentUser = null,
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'deletion'>(initialTab);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  return (
    <div className="space-y-5 max-w-3xl mx-auto pb-24 md:pb-8 animate-fade-in">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <Button
          size="sm"
          variant="outline"
          icon={<ArrowLeft size={16} />}
          onClick={onBack}
        >
          वापस (Back)
        </Button>
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
          <ShieldCheck size={14} />
          <span>Google Play Policy Compliant</span>
        </div>
      </div>

      {/* Title Card */}
      <Card className="p-6 bg-gradient-to-br from-[#3B26CC] to-[#241780] text-white space-y-2">
        <h1 className="text-xl sm:text-2xl font-extrabold">Dainik हिसाब किताब - कानूनी और गोपनीयता केंद्र</h1>
        <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
          Google Play Store दिशानिर्देशों के अनुरूप आपकी डेटा सुरक्षा, गोपनीयता नीति और उपयोग की शर्तों की पूरी जानकारी।
        </p>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1.5 bg-slate-200 dark:bg-slate-800 p-1.5 rounded-2xl">
        {[
          { id: 'privacy', label: 'गोपनीयता नीति (Privacy Policy)', icon: <ShieldCheck size={15} /> },
          { id: 'terms', label: 'नियम और शर्तें (Terms)', icon: <Scale size={15} /> },
          { id: 'deletion', label: 'डेटा विलोपन (Data Deletion)', icon: <Trash2 size={15} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: PRIVACY POLICY */}
      {activeTab === 'privacy' && (
        <Card className="p-6 space-y-6 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck size={20} className="text-[#3B26CC]" />
              गोपनीयता नीति (Privacy Policy)
            </h2>
            <p className="text-[11px] text-slate-500 mt-1">प्रभावी तिथि: 26 नवंबर 2026 | पैकेज: com.dainik.app</p>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5">1. परिचय और ऑफ़लाइन-फर्स्ट सिद्धांत</h3>
              <p>
                Dainik हिसाब किताब ("हम", "ऐप") आपके व्यक्तिगत डेटा की गोपनीयता को सर्वोपरि मानता है। यह ऐप <strong>ऑफ़लाइन-फर्स्ट (Offline-First)</strong> आर्किटेक्चर पर आधारित है। आपके सभी नोट्स, टास्क (कार्य), दैनिक खर्च, खाता बुक के लेन-देन और दस्तावेज़ आपके डिवाइस के स्थानीय एन्क्रिप्टेड स्टोरेज (IndexedDB) में सुरक्षित रहते हैं।
              </p>
            </div>

            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5">2. हम कौन सा डेटा एकत्र करते हैं?</h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>नोट्स और कार्य (Notes & Tasks):</strong> आपके द्वारा दर्ज किए गए नोट्स और कार्य केवल आपके डिवाइस पर सहेजे जाते हैं।</li>
                <li><strong>खर्च और खाता बुक (Expenses & Khata):</strong> वित्तीय हिसाब-किताब का डेटा केवल आपके स्थानीय डेटाबेस में रहता है।</li>
                <li><strong>Google प्रोफ़ाइल (Optional Cloud Sync):</strong> यदि आप Google से साइन-इन करते हैं, तो हम केवल आपका नाम, ईमेल और प्रोफ़ाइल चित्र प्राप्त करते हैं ताकि वैकल्पिक क्लाउड सिंक कार्य कर सके।</li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5">3. डिवाइस अनुमतियों का उपयोग</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Camera size={15} className="text-blue-600" /> कैमऱा (Camera)
                  </div>
                  <p className="text-[11px] text-slate-500">केवल ऐप के भीतर QR कोड स्कैन करने के लिए उपयोग होता है। कोई फ़ोटो रिकॉर्ड नहीं की जाती।</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Mic size={15} className="text-emerald-600" /> माइक्रोफ़ोन (Microphone)
                  </div>
                  <p className="text-[11px] text-slate-500">केवल वॉयस नोट बनाने या बोलकर टेक्स्ट टाइप करने के लिए जब उपयोगकर्ता माइक दबाता है।</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Bell size={15} className="text-amber-600" /> सूचनाएँ (Notifications)
                  </div>
                  <p className="text-[11px] text-slate-500">दवाई, पानी और दैनिक कार्यों के निर्धारित समय पर रिमाइंडर देने के लिए।</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Lock size={15} className="text-purple-600" /> बायोमेट्रिक (Biometric)
                  </div>
                  <p className="text-[11px] text-slate-500">फ़िंगरप्रिंट या फेस अनलॉक केवल आपके डिवाइस के हार्डवेयर द्वारा प्रोसेस होता है।</p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">4. तृतीय-पक्ष सेवाएँ और विज्ञापन नीति (Google AdMob)</h3>
              <p>
                हम ऐप की कार्यक्षमता और निःशुल्क सेवाओं के लिए Google Firebase (ऑथेंटिकेशन व सिंक), Google AdMob (विज्ञापन) और Google Gemini AI (स्मार्ट सहायक) का उपयोग करते हैं।
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Google AdMob सुरक्षित रूप से बैनर व वैकल्पिक विज्ञापन दिखाने हेतु Android Advertising ID (AD_ID) का उपयोग कर सकता है। आपके व्यक्तिगत नोट्स, टास्क, खाता बुक या खर्च का कोई भी डेटा विज्ञापनदाताओं के साथ साझा नहीं किया जाता। आप <strong>प्रोफ़ाइल ➔ Legal & Compliance ➔ Ad Privacy & Consent</strong> से व्यक्तिगत विज्ञापनों (Personalized Ads) को कभी भी बंद कर सकते हैं।
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* TAB 2: TERMS OF SERVICE */}
      {activeTab === 'terms' && (
        <Card className="p-6 space-y-6 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Scale size={20} className="text-[#3B26CC]" />
              नियम और कानूनी अस्वीकरण (Terms & Disclaimers)
            </h2>
            <p className="text-[11px] text-slate-500 mt-1">Dainik हिसाब किताब उपयोग की शर्तें और दायित्व सीमा</p>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 space-y-2">
              <h3 className="font-bold text-amber-900 dark:text-amber-300 text-sm">1. वित्तीय रिकॉर्ड-कीपिंग अस्वीकरण</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Dainik हिसाब किताब का खाता बुक (Khata Book), खर्च ट्रैकर और कैलकुलेटर विशुद्ध रूप से व्यक्तिगत और व्यावसायिक <strong>रिकॉर्ड-कीपिंग</strong> उपकरण हैं। यह कोई बैंक, NBFC या वित्तीय संस्थान नहीं है। ऐप कोई वास्तविक धन हस्तांतरण नहीं करता। उपयोगकर्ता अपने वित्तीय लेन-देन की सटीकता के लिए स्वयं जिम्मेदार हैं।
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 space-y-2">
              <h3 className="font-bold text-blue-900 dark:text-blue-300 text-sm">2. स्वास्थ्य व दवाई रिमाइंडर अस्वीकरण</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                दवाई और जल रिमाइंडर केवल एक सहायक डिजिटल सूचना हैं। बैटरी ऑप्टिमाइज़ेशन या साइलेंट मोड के कारण सूचना छूटने पर ऐप उत्तरदायी नहीं होगा। जीवन-रक्षक दवाओं के लिए चिकित्सीय निर्देशों का पालन करें।
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 space-y-2">
              <h3 className="font-bold text-purple-900 dark:text-purple-300 text-sm">3. बौद्धिक संपदा (Intellectual Property)</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Dainik हिसाब किताब ऐप के सभी डिजाइन, लोगो, कोड और यूआई कॉपीराइट सुरक्षित हैं। उपयोगकर्ता व्यक्तिगत और व्यावसायिक उपयोग के लिए इसका निःशुल्क आनंद ले सकते हैं।
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* TAB 3: DATA DELETION */}
      {activeTab === 'deletion' && (
        <Card className="p-6 space-y-6 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 size={20} className="text-rose-600" />
              खाता और डेटा विलोपन निर्देश (Data Deletion Instructions)
            </h2>
            <p className="text-[11px] text-slate-500 mt-1">Google Play Store Data Deletion Policy Compliant</p>
          </div>

          <div className="space-y-4">
            <p>
              Google Play नीतियों के अनुसार, उपयोगकर्ताओं को अपने स्थानीय और क्लाउड डेटा को स्थायी रूप से हटाने का पूर्ण अधिकार है। आप निम्नलिखित तरीकों से अपना डेटा मिटा सकते हैं:
            </p>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">विधि 1: ऐप के भीतर से तुरंत हटाएं (अनुशंसित)</h3>
              <ol className="list-decimal pl-5 space-y-1 text-slate-600 dark:text-slate-300 text-xs">
                <li>Dainik हिसाब किताब ऐप खोलें और नीचे दिए गए <strong>प्रोफ़ाइल (Profile)</strong> टैब पर जाएं।</li>
                <li>नीचे स्क्रॉल करके <strong>"खाता और क्लाउड डेटा मिटाएं"</strong> या <strong>"सभी डेटा मिटाएं"</strong> बटन पर टैप करें।</li>
                <li>पुष्टि करें। आपका स्थानीय डेटाबेस और क्लाउड प्रोफ़ाइल तुरंत स्थायी रूप से साफ़ कर दी जाएगी।</li>
              </ol>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">विधि 2: ईमेल अनुरोध द्वारा विलोपन</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                यदि आपने ऐप अनइंस्टॉल कर दिया है, तो आप अपने पंजीकृत ईमेल से सीधे हमें अनुरोध भेज सकते हैं:
              </p>
              <div className="pt-1">
                <a
                  href="mailto:tejsinghkaneriya3@gmail.com?subject=DAINIK Account Deletion Request"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3B26CC] text-white text-xs font-bold shadow-xs hover:bg-[#2e1ea8] transition-colors"
                >
                  <Mail size={15} />
                  <span>tejsinghkaneriya3@gmail.com पर ईमेल भेजें</span>
                </a>
              </div>
            </div>

            <div className="pt-2">
              <Button
                variant="danger"
                icon={<Trash2 size={16} />}
                onClick={() => {
                  if (onOpenAccountDeletion) {
                    onOpenAccountDeletion();
                  } else {
                    setIsDeleteModalOpen(true);
                  }
                }}
              >
                खाता और डेटा मिटाने की प्रक्रिया शुरू करें
              </Button>
            </div>
          </div>
        </Card>
      )}

      <AccountDeletionModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        currentUser={currentUser}
        onComplete={() => {
          setIsDeleteModalOpen(false);
          window.location.reload();
        }}
      />

      {/* Footer Support Banner */}
      <Card className="p-4 bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-100 dark:border-indigo-900/50 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">सहायता और संपर्क (Support)</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            किसी भी प्रश्न या सहायता के लिए डेवलपर टीम से संपर्क करें।
          </p>
        </div>
        <a
          href="mailto:tejsinghkaneriya3@gmail.com?subject=DAINIK Support Inquiry"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 text-[#3B26CC] dark:text-indigo-400 text-xs font-bold border border-indigo-200 dark:border-indigo-800 shadow-xs hover:bg-indigo-50 transition-colors shrink-0"
        >
          <Mail size={14} />
          <span>tejsinghkaneriya3@gmail.com</span>
        </a>
      </Card>
    </div>
  );
};
