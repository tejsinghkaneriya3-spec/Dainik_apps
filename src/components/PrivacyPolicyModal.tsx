import React, { useState } from 'react';
import { Dialog, Button } from './UI';
import { ShieldCheck, Lock, Eye, Trash2, Smartphone, Mail, ExternalLink } from 'lucide-react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDataDeletion?: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onClose,
  onOpenDataDeletion,
}) => {
  const [tab, setTab] = useState<'summary' | 'permissions' | 'services' | 'deletion'>('summary');

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="गोपनीयता नीति (Privacy Policy)">
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs overflow-x-auto">
          {[
            { id: 'summary', label: 'डेटा सुरक्षा' },
            { id: 'permissions', label: 'अनुमतियाँ' },
            { id: 'services', label: 'तृतीय-पक्ष' },
            { id: 'deletion', label: 'डेटा नियंत्रण' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-all ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-900 text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Data Safety Summary */}
        {tab === 'summary' && (
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 font-medium">
              <p className="font-bold">🛡️ Google Play Developer Policy Compliant</p>
              <p className="text-[11px] mt-0.5">
                Dainik हिसाब किताब ऑफ़लाइन-फर्स्ट ऐप है। आपका कोई भी व्यक्तिगत नोट या वित्तीय डेटा बिना आपकी सहमति के किसी बाहरी सर्वर पर नहीं भेजा जाता।
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">डेटा संग्रह नीति:</h4>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>स्थानीय भंडारण:</strong> सभी नोट्स, कार्य, खाता और खर्च विवरण आपके फ़ोन के सुरक्षित IndexedDB में रहते हैं।</li>
                <li><strong>बायोमेट्रिक गोपनीयता:</strong> फ़िंगरप्रिंट या फेस डेटा फ़ोन के हार्डवेयर स्तर पर सुरक्षित रहता है, ऐप इसे कभी नहीं पढ़ सकता।</li>
                <li><strong>क्लाउड प्रोफ़ाइल:</strong> Google से लॉगिन करने पर केवल नाम, ईमेल और प्रोफ़ाइल फ़ोटो प्राप्त होती है।</li>
              </ul>
            </div>
          </div>
        )}

        {/* Tab 2: Permissions */}
        {tab === 'permissions' && (
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">एंड्रॉइड अनुमतियाँ और उनका उद्देश्य:</h4>
            <div className="space-y-2">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <p className="font-bold text-slate-900 dark:text-white">📷 कैमरा (CAMERA)</p>
                <p className="text-[11px] text-slate-500">केवल ऐप के भीतर QR कोड स्कैन करने के लिए। कोई फ़ोटो नहीं खींची जाती।</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <p className="font-bold text-slate-900 dark:text-white">🎙️ माइक्रोफ़ोन (RECORD_AUDIO)</p>
                <p className="text-[11px] text-slate-500">केवल बोलकर नोट्स टाइप करने के लिए, जब उपयोगकर्ता माइक दबाता है।</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <p className="font-bold text-slate-900 dark:text-white">🔔 सूचनाएँ (POST_NOTIFICATIONS)</p>
                <p className="text-[11px] text-slate-500">दवाई, पानी और कार्यों के निर्धारित समय पर रिमाइंडर देने के लिए।</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Third Party */}
        {tab === 'services' && (
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">उपयोग की जाने वाली सेवाएँ:</h4>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Google Firebase Auth & Firestore:</strong> सुरक्षित लॉगिन और वैकल्पिक क्लाउड बैकअप।</li>
              <li><strong>Google AdMob:</strong> ऐप को मुफ़्त बनाए रखने के लिए विज्ञापन (Google नीति अनुरूप)।</li>
              <li><strong>Google Gemini API:</strong> AI सहायक व ट्रांसक्रिप्शन के लिए सुरक्षित प्रॉक्सी।</li>
            </ul>
            <p className="text-[11px] text-slate-500">Dainik हिसाब किताब किसी भी डेटा ब्रोकर को आपका डेटा नहीं बेचता।</p>
          </div>
        )}

        {/* Tab 4: Deletion & Rights */}
        {tab === 'deletion' && (
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">डेटा नियंत्रण और खाता विलोपन:</h4>
            <p className="leading-relaxed">
              Google Play नीति के तहत आप किसी भी समय अपने संपूर्ण डेटा और खाते को स्थायी रूप से मिटा सकते हैं:
            </p>
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300">
              <p className="font-bold">खाता व डेटा हटाने के विकल्प:</p>
              <p className="text-[11px] mt-0.5">
                ऐप में प्रोफ़ाइल ➔ "खाता और क्लाउड डेटा मिटाएं" दबाकर तुरंत स्थायी रूप से हटा सकते हैं।
              </p>
            </div>
            {onOpenDataDeletion && (
              <Button size="sm" variant="danger" className="w-full" onClick={onOpenDataDeletion}>
                डेटा विलोपन अनुरोध खोलें
              </Button>
            )}
          </div>
        )}

        {/* Contact info */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>डेवलपर: tejsinghkaneriya3@gmail.com</span>
          <a
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3B26CC] font-bold inline-flex items-center gap-1"
          >
            वेब पेज देखें <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </Dialog>
  );
};
