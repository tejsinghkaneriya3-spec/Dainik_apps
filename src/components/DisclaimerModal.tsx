import React from 'react';
import { Dialog, Button } from './UI';
import { AlertTriangle, ShieldAlert, HeartPulse, Sparkles, Scale, ExternalLink } from 'lucide-react';

interface DisclaimerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DisclaimerModal: React.FC<DisclaimerModalProps> = ({ isOpen, onClose }) => {
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="कानूनी अस्वीकरण व नियम (Disclaimers & Terms)">
      <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        {/* Financial Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
            <Scale size={16} className="shrink-0" />
            <span>1. वित्तीय रिकॉर्ड-कीपिंग अस्वीकरण (Financial Disclaimer)</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11.5px]">
            Dainik हिसाब किताब का खाता बुक (Khata Book), दैनिक खर्च ट्रैकर और ऋण/ब्याज कैलकुलेटर केवल व्यक्तिगत और छोटे व्यवसाय के <strong>रिकॉर्ड-कीपिंग</strong> उपकरण हैं। यह कोई बैंकिंग सेवा या वित्तीय ऋण देने वाली संस्था नहीं है। ऐप किसी प्रकार का वास्तविक धन हस्तांतरण नहीं करता। अपने महत्वपूर्ण वित्तीय फैसलों के लिए योग्य वित्तीय सलाहकार से सलाह लें।
          </p>
        </div>

        {/* Health Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-300">
            <HeartPulse size={16} className="shrink-0" />
            <span>2. स्वास्थ्य व दवाई रिमाइंडर अस्वीकरण (Health Disclaimer)</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11.5px]">
            ऐप में दिए गए दवाई व जल रिमाइंडर केवल सहायक सूचना (Assistive Alert) के लिए हैं। फ़ोन की बैटरी सेवर सेटिंग, साइलेंट मोड या नेटवर्क विलंब के कारण यदि कोई रिमाइंडर छूट जाता है, तो ऐप किसी चिकित्सीय आपातकाल के लिए ज़िम्मेदार नहीं होगा। जीवन-रक्षक दवाओं के लिए चिकित्सीय निर्देशों का पालन करें।
          </p>
        </div>

        {/* AI Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-purple-900 dark:text-purple-300">
            <Sparkles size={16} className="shrink-0" />
            <span>3. AI सहायक अस्वीकरण (AI Assistant Disclaimer)</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11.5px]">
            AI सहायक Google Gemini द्वारा संचालित है और केवल सामान्य जानकारी व उत्पादकता के लिए प्रारूप तैयार करता है। यह किसी प्रमाणित विधिक, चिकित्सकीय या कर सलाहकार की राय का विकल्प नहीं है।
          </p>
        </div>

        {/* Terms summary */}
        <div className="text-xs text-slate-500 space-y-1 pt-1">
          <p>Dainik हिसाब किताब का उपयोग करके आप इन नियमों और शर्तों से सहमत होते हैं।</p>
          <div className="flex items-center justify-between pt-2">
            <a
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3B26CC] font-bold inline-flex items-center gap-1"
            >
              पूर्ण नियम वेब पर पढ़ें <ExternalLink size={12} />
            </a>
            <Button size="sm" onClick={onClose}>
              स्वीकार व बंद करें
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
};
