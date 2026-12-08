import React, { useState } from 'react';
import { Dialog, Button } from './UI';
import {
  FileText,
  CheckSquare,
  BellRing,
  BookOpen,
  PieChart,
  Calculator,
  QrCode,
  Sparkles,
  Fingerprint,
  Cloud,
  ChevronRight,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface AppGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab?: (tab: any, sub?: string) => void;
}

export const AppGuideModal: React.FC<AppGuideModalProps> = ({ isOpen, onClose, onNavigateTab }) => {
  const [activeSection, setActiveSection] = useState<string>('intro');

  const guideSections = [
    {
      id: 'intro',
      title: 'Dainik हिसाब किताब परिचय',
      icon: <Smartphone size={18} className="text-[#3B26CC] dark:text-indigo-400" />,
      content: (
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60">
            <h4 className="text-base font-extrabold text-[#3B26CC] dark:text-indigo-300">
              Dainik हिसाब किताब में आपका स्वागत है!
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              Dainik हिसाब किताब भारत का सम्पूर्ण ऑल-इन-वन दैनिक उत्पादकता व हिसाब-किताब ऐप है। यह बिना इंटरनेट के भी 100% ऑफ़लाइन काम करता है, ताकि आपका डेटा आपके फ़ोन में हमेशा सुरक्षित रहे।
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="font-bold text-slate-900 dark:text-white">🔒 100% निजी व सुरक्षित</p>
              <p className="text-slate-500 text-[11px] mt-0.5">डेटा आपके फ़ोन में ही सेव रहता है।</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="font-bold text-slate-900 dark:text-white">⚡ बिजली की तरह तेज़</p>
              <p className="text-slate-500 text-[11px] mt-0.5">बिना लोडिंग, तुरंत खुलता है।</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'notes',
      title: '1. नोट्स और वॉयस टाइपिंग',
      icon: <FileText size={18} className="text-blue-600 dark:text-blue-400" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p className="leading-relaxed">
            <strong>नोट्स कैसे बनाएं:</strong> प्रोडक्टिविटी टैब ➔ <strong>नोट्स</strong> में जाएं और "+" बटन दबाएं।
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>बोलकर लिखें (Voice Typing):</strong> माइक आइकन दबाकर हिंदी या अंग्रेजी में बोलें, AI आपकी आवाज़ को तुरंत टेक्स्ट में बदल देगा।</li>
            <li><strong>पिन और रंग:</strong> ज़रूरी नोट्स को ऊपर पिन करें या अलग-अलग रंगों से व्यवस्थित करें।</li>
            <li><strong>सुरक्षित लॉक:</strong> संवेदनशील निजी नोट्स को पासवर्ड से लॉक कर सकते हैं।</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'tasks',
      title: '2. दैनिक कार्य और चेकलिस्ट',
      icon: <CheckSquare size={18} className="text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p className="leading-relaxed">
            <strong>टास्क कैसे प्रबंधित करें:</strong> प्रोडक्टिविटी टैब ➔ <strong>टास्क</strong> में अपने दैनिक लक्ष्यों की सूची बनाएं।
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>प्राथमिकता (Priority):</strong> कार्यों को उच्च (High), मध्यम (Medium) या कम (Low) प्राथमिकता में बांटें।</li>
            <li><strong>चेकलिस्ट (Subtasks):</strong> बड़े काम के अंदर छोटे-छोटे कदम जोड़ें।</li>
            <li><strong>दैनिक दोहराव (Daily Habit):</strong> रोज़ाना किए जाने वाले कार्यों को "रोज़ाना दोहराएं" पर सेट करें, जो हर सुबह नए सिरे से तैयार मिलेंगे।</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'reminders',
      title: '3. रिमाइंडर और अलार्म',
      icon: <BellRing size={18} className="text-amber-600 dark:text-amber-400" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p className="leading-relaxed">
            <strong>अलर्ट कैसे सेट करें:</strong> दवाई, पानी पीने या मीटिंग का समय कभी न भूलें।
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>होम स्क्रीन या टास्क में जाकर रिमाइंडर का सटीक समय चुनें।</li>
            <li>समय होते ही ऐप स्क्रीन पर बड़ा सूचना बैनर और फ़ोन पर नोटिफिकेशन अलर्ट देगा।</li>
            <li>एक टैप में "पूर्ण (Done)" करके कार्य पूरा चिह्नित करें।</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'khata',
      title: '4. खाता बुक (उधार/जमा)',
      icon: <BookOpen size={18} className="text-purple-600 dark:text-purple-400" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p className="leading-relaxed">
            <strong>व्यापार व व्यक्तिगत हिसाब:</strong> वित्त टैब ➔ <strong>खाता बुक</strong> में ग्राहकों या मित्रों के नाम से खाता जोड़ें।
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>दिया (उधार) और मिला (जमा):</strong> राशि दर्ज करें, बकाया राशि अपने आप गणना हो जाएगी।</li>
            <li><strong>WhatsApp रसीद:</strong> एक क्लिक में ग्राहक को WhatsApp पर बकाया राशि का विवरण भेजें।</li>
            <li><strong>सुरक्षित रिकॉर्ड:</strong> सभी वित्तीय आंकड़े केवल रिकॉर्ड-कीपिंग के लिए स्थानीय रूप से सहेजे जाते हैं।</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'finance',
      title: '5. दैनिक खर्च और बजट',
      icon: <PieChart size={18} className="text-rose-600 dark:text-rose-400" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p className="leading-relaxed">
            <strong>पैसों का प्रबंधन:</strong> वित्त टैब ➔ <strong>खर्च</strong> में रोज़ के भोजन, यात्रा, खरीदारी आदि के बिल दर्ज करें।
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>महीने के कुल खर्च और श्रेणी-वार चार्ट देखकर बजट नियंत्रित करें।</li>
            <li>UPI, नकद या कार्ड माध्यम से भुगतान विवरण सुरक्षित रखें।</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'tools',
      title: '6. उपयोगी टूल्स और QR स्कैनर',
      icon: <Calculator size={18} className="text-indigo-600 dark:text-indigo-400" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>कैलकुलेटर:</strong> सामान्य हिसाब के साथ-साथ GST, लोन EMI और डिस्काउंट तुरंत निकालें।</li>
            <li><strong>यूनिट कनवर्टर:</strong> लंबाई, वजन, तापमान और मुद्रा (Currency) विनिमय दरें बदलें।</li>
            <li><strong>QR कोड स्कैनर और जेनरेटर:</strong> फोन के कैमरे से किसी भी QR को तुरंत स्कैन करें या अपना UPI/टेक्स्ट QR बनाएं।</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'ai',
      title: '7. AI सहायक (Gemini Powered)',
      icon: <Sparkles size={18} className="text-amber-500" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p className="leading-relaxed">
            <strong>स्मार्ट उत्पादकता सहायक:</strong> टूल्स टैब ➔ <strong>AI सहायक</strong> में जाएं।
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>हिंदी या अंग्रेजी में पत्र, ईमेल, भाषण या दिन की कार्ययोजना लिखवाएं।</li>
            <li>कठिन समस्याओं का सरल हिंदी में समाधान पाएं।</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'security',
      title: '8. बायोमेट्रिक लॉक व बैकअप',
      icon: <Fingerprint size={18} className="text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>फ़िंगरप्रिंट / फेस अनलॉक:</strong> प्रोफ़ाइल ➔ बायोमेट्रिक अनलॉक चालू करें ताकि केवल आप ही ऐप खोल सकें।</li>
            <li><strong>बैकअप फ़ाइल सेव करें:</strong> समय-समय पर "फ़ाइल सेव" बटन दबाकर अपने फ़ोन में .json बैकअप डाउनलोड करें।</li>
            <li><strong>Google क्लाउड सिंक:</strong> Google से लॉगिन करके प्रोफ़ाइल सुरक्षित रखें।</li>
          </ul>
        </div>
      ),
    },
  ];

  const current = guideSections.find((s) => s.id === activeSection) || guideSections[0];

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Dainik हिसाब किताब - कैसे उपयोग करें (User Guide)">
      <div className="space-y-4">
        {/* Navigation chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none text-xs">
          {guideSections.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                activeSection === sec.id
                  ? 'bg-[#3B26CC] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {sec.icon}
              <span>{sec.title.split('.')[1] || sec.title}</span>
            </button>
          ))}
        </div>

        {/* Selected section content */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
            {current.icon}
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{current.title}</h3>
          </div>
          {current.content}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-2">
          <p className="text-[11px] text-slate-500">
            मदद चाहिए? <a href="mailto:tejsinghkaneriya3@gmail.com" className="text-[#3B26CC] font-bold">संपर्क करें</a>
          </p>
          <Button size="sm" onClick={onClose}>
            समझ गया (Close)
          </Button>
        </div>
      </div>
    </Dialog>
  );
};
