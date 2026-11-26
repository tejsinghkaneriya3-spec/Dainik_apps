import { KhataCategory } from '../types';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  isFinal: boolean;
  length: number;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: SpeechRecognitionResult;
    length: number;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const getSpeechRecognitionCtor = (): SpeechRecognitionCtor | null => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};

export const isSpeechRecognitionSupported = (): boolean => getSpeechRecognitionCtor() !== null;

export const isSpeechSynthesisSupported = (): boolean =>
  typeof window !== 'undefined' && 'speechSynthesis' in window;

export const cleanTextForSpeech = (text: string): string => {
  return text
    .replace(/[*_`#>~]/g, ' ')
    .replace(/₹/g, ' रुपये ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const speakText = (
  text: string,
  lang: 'hi-IN' | 'en-IN' = 'hi-IN',
  onEnd?: () => void
): boolean => {
  if (!isSpeechSynthesisSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanTextForSpeech(text));
    utterance.lang = lang;
    utterance.rate = 0.96;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase().slice(0, 2))) ||
      voices.find((v) => v.lang.toLowerCase().includes('in'));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
};

export const stopSpeaking = (): void => {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
};

export const startVoiceListening = (options: {
  lang?: 'hi-IN' | 'en-IN';
  onResult: (transcript: string) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}): (() => void) | null => {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    options.onError?.('आपके ब्राउज़र में वॉइस इनपुट (Mic) समर्थित नहीं है।');
    options.onEnd?.();
    return null;
  }

  try {
    const recognition = new Ctor();
    recognition.lang = options.lang || 'hi-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        options.onResult(transcript);
      }
    };

    recognition.onerror = (event) => {
      const msg =
        event.error === 'not-allowed'
          ? 'माइक्रोफोन अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग्स में Mic अनुमति दें।'
          : event.error === 'no-speech'
            ? 'कोई आवाज़ सुनाई नहीं दी। कृपया पुनः बोलें।'
            : 'वॉइस पहचानने में समस्या आई।';
      options.onError?.(msg);
    };

    recognition.onend = () => {
      options.onEnd?.();
    };

    recognition.start();
    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors
      }
    };
  } catch {
    options.onError?.('वॉइस पहचान शुरू नहीं हो सकी।');
    options.onEnd?.();
    return null;
  }
};

export interface ParsedVoiceHisab {
  category: KhataCategory;
  type: 'debit' | 'credit';
  amount: number | null;
  liters: number | null;
  note: string;
}

export const parseVoiceHisab = (transcript: string): ParsedVoiceHisab => {
  const lower = transcript.toLowerCase();

  let category: KhataCategory = 'other';
  if (/दूध|दध|milk|doodh|dudh|डेयरी|dairy|लीटर|liter|litre/.test(lower)) {
    category = 'milk';
  } else if (/किराया|rent|kiraya|मकान|कमरा|room|बिजली|bill/.test(lower)) {
    category = 'rent';
  } else if (/दुकान|उधार|किराना|dukan|udhar|udhaar|kirana|राशन|सब्जी|chai/.test(lower)) {
    category = 'dukan';
  }

  let type: 'debit' | 'credit' = 'debit';
  if (/जमा|दिया|भुगतान|चुकता|paid|jama|diya|de diya|pay|settled|मिला|mila/.test(lower)) {
    type = 'credit';
  }

  // Extract liters if milk
  let liters: number | null = null;
  const literMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:लीटर|लिटर|liter|litre|ltr|l\b)/i);
  if (literMatch) {
    liters = parseFloat(literMatch[1]);
  } else if (/आधा\s*(?:लीटर|किलो)|half/.test(lower)) {
    liters = 0.5;
  } else if (/डेढ़|dedh/.test(lower)) {
    liters = 1.5;
  }

  // Extract numeric amounts (avoid reusing liter number if both exist)
  const numbers = (transcript.match(/\d+(?:\.\d+)?/g) || []).map((n) => parseFloat(n));
  let amount: number | null = null;
  if (numbers.length > 0) {
    if (liters !== null && numbers.length > 1) {
      amount = numbers.find((n) => n !== liters) ?? numbers[numbers.length - 1];
    } else if (liters === null) {
      amount = numbers[numbers.length - 1];
    }
  }

  return {
    category,
    type,
    amount,
    liters,
    note: transcript.trim(),
  };
};
