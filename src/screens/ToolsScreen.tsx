import React, { useState, useEffect, useRef } from 'react';
import {
  Calculator,
  QrCode,
  FileText,
  Sparkles,
  Calendar,
  ArrowRight,
  Copy,
  Check,
  Download,
  RefreshCw,
  Send,
  Bot,
  Shield,
  CloudSun,
  Newspaper,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Delete,
  Camera,
  CameraOff,
  History,
  Mail,
  Languages,
  ListChecks,
  FileEdit,
  HelpCircle,
  Printer,
  ImagePlus,
} from 'lucide-react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import { Card, Button, AdBanner } from '../components/UI';
import { ToolsSubTab } from '../types';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  startVoiceListening,
  stopSpeaking,
} from '../utils/voice';

interface ToolsScreenProps {
  initialSubTab?: ToolsSubTab;
}

// Safe arithmetic expression evaluator (no eval)
function evaluateExpression(expr: string): number {
  const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!cleaned || !/^[0-9+\-*/().%]+$/.test(cleaned)) {
    throw new Error('Invalid expression');
  }

  let pos = 0;
  const peek = () => cleaned[pos];
  const consume = () => cleaned[pos++];

  const parseNumberOrParen = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseAddSub();
      if (peek() === ')') consume();
      return val;
    }
    if (peek() === '-') {
      consume();
      return -parseNumberOrParen();
    }
    if (peek() === '+') {
      consume();
      return parseNumberOrParen();
    }
    const start = pos;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) {
      pos++;
    }
    if (start === pos) throw new Error('Expected number');
    let num = parseFloat(cleaned.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('NaN');
    while (peek() === '%') {
      consume();
      num = num / 100;
    }
    return num;
  };

  const parseMulDiv = (): number => {
    let left = parseNumberOrParen();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseNumberOrParen();
      if (op === '*') left *= right;
      else {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      }
    }
    return left;
  };

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseMulDiv();
      if (op === '+') left += right;
      else left -= right;
    }
    return left;
  };

  const result = parseAddSub();
  if (pos < cleaned.length) throw new Error('Unexpected token');
  return result;
}

export const ToolsScreen: React.FC<ToolsScreenProps> = ({ initialSubTab = 'calculator' }) => {
  const [subTab, setSubTab] = useState<ToolsSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // --- Calculator states ---
  const [calcMode, setCalcMode] = useState<'standard' | 'gst' | 'emi' | 'currency' | 'other'>(
    'standard'
  );
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcHistory, setCalcHistory] = useState<string>('');

  // GST States
  const [gstAmount, setGstAmount] = useState('1000');
  const [gstRate, setGstRate] = useState('18');
  const [gstType, setGstType] = useState<'exclusive' | 'inclusive'>('exclusive');

  // EMI States
  const [loanAmount, setLoanAmount] = useState('500000');
  const [interestRate, setInterestRate] = useState('8.5');
  const [loanTenureYears, setLoanTenureYears] = useState('5');

  // Currency States
  const [currAmount, setCurrAmount] = useState('100');
  const [currTarget, setCurrTarget] = useState('USD');
  const [exchangeRates, setExchangeRates] = useState<Record<string, number> | null>(() => {
    try {
      const cached = localStorage.getItem('dainik_fx_rates_cache');
      return cached ? JSON.parse(cached).rates || null : null;
    } catch {
      return null;
    }
  });
  const [lastUpdatedRate, setLastUpdatedRate] = useState(() => {
    try {
      const cached = localStorage.getItem('dainik_fx_rates_cache');
      return cached ? JSON.parse(cached).updatedAt || '' : '';
    } catch {
      return '';
    }
  });

  // Age & Unit Converter States
  const [dobInput, setDobInput] = useState('1998-05-15');
  const [unitValue, setUnitValue] = useState('10');
  const [unitType, setUnitType] = useState<'km_mi' | 'kg_lb' | 'c_f' | 'm_ft'>('km_mi');

  // --- QR States ---
  const [qrView, setQrView] = useState<'scan' | 'generate' | 'history'>('scan');
  const [qrText, setQrText] = useState('https://dainik.app');
  const [qrType, setQrType] = useState<'url' | 'upi' | 'wifi' | 'text'>('url');
  const [upiId, setUpiId] = useState('merchant@upi');
  const [upiAmount, setUpiAmount] = useState('500');
  const [wifiSsid, setWifiSsid] = useState('Home_WiFi');
  const [wifiPass, setWifiPass] = useState('');
  const [qrCopied, setQrCopied] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string>('');
  const [scanError, setScanError] = useState<string>('');
  const [qrHistory, setQrHistory] = useState<{ text: string; at: string }[]>(() => {
    try {
      const saved = localStorage.getItem('dainik_qr_history_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrImageInputRef = useRef<HTMLInputElement | null>(null);
  const qrSvgContainerRef = useRef<HTMLDivElement | null>(null);

  // --- PDF Tool States ---
  const [pdfTitle, setPdfTitle] = useState('Dainik हिसाब किताब दस्तावेज़');
  const [pdfText, setPdfText] = useState('');

  // --- AI Assistant States ---
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiMessages, setAiMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text: 'नमस्ते! मैं आपका Dainik हिसाब किताब AI सहायक हूँ। आप माइक से बोलकर या लिखकर हिंदी और अंग्रेजी में कोई भी सवाल पूछ सकते हैं।',
    },
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isAiListening, setIsAiListening] = useState(false);
  const [autoSpeakAi, setAutoSpeakAi] = useState(true);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [aiVoiceHint, setAiVoiceHint] = useState('');

  // --- Daily Info & Horoscope States ---
  const [dailyInfo, setDailyInfo] = useState<any>(() => {
    try {
      const cached = localStorage.getItem('dainik_daily_info_cache');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [isDailyInfoLoading, setIsDailyInfoLoading] = useState(false);
  const [selectedZodiac, setSelectedZodiac] = useState('aries');
  const [horoscopeData, setHoroscopeData] = useState<any>(() => {
    try {
      const cached = localStorage.getItem('dainik_horoscope_cache');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [isHoroscopeLoading, setIsHoroscopeLoading] = useState(false);
  const [horoscopeError, setHoroscopeError] = useState('');

  const copyTextSafe = async (text: string): Promise<boolean> => {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const fetchExchangeRates = () => {
    if (!navigator.onLine) return;
    fetch('/api/exchange-rates')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP error'))))
      .then((data) => {
        if (data?.rates) {
          const updatedAt = data.time_last_update_utc || new Date().toUTCString();
          setExchangeRates(data.rates);
          setLastUpdatedRate(updatedAt);
          localStorage.setItem(
            'dainik_fx_rates_cache',
            JSON.stringify({ rates: data.rates, updatedAt })
          );
        }
      })
      .catch(() => {});
  };

  const fetchDailyInfo = () => {
    if (!navigator.onLine) return;
    setIsDailyInfoLoading(true);
    fetch('/api/daily-info')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP error'))))
      .then((data) => {
        if (data?.weather) {
          setDailyInfo(data);
          localStorage.setItem('dainik_daily_info_cache', JSON.stringify(data));
        }
      })
      .catch(() => {})
      .finally(() => setIsDailyInfoLoading(false));
  };

  const fetchHoroscope = (sign: string) => {
    setSelectedZodiac(sign);
    setHoroscopeError('');
    setIsHoroscopeLoading(true);
    fetch(`/api/horoscope?sign=${sign}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP error'))))
      .then((data) => {
        if (data?.description) {
          setHoroscopeData(data);
          localStorage.setItem('dainik_horoscope_cache', JSON.stringify(data));
        } else {
          setHoroscopeError('राशिफल डेटा उपलब्ध नहीं हो सका।');
        }
      })
      .catch(() => {
        setHoroscopeError('इंटरनेट या सर्वर से राशिफल लोड नहीं हो सका।');
      })
      .finally(() => setIsHoroscopeLoading(false));
  };

  useEffect(() => {
    if (navigator.onLine) {
      fetchExchangeRates();
      fetchDailyInfo();
      if (!horoscopeData) {
        fetchHoroscope('aries');
      }
    }
  }, []);

  const recordScannedQr = (found: string) => {
    setScanResult(found);
    setScanError('');
    setQrHistory((prev) => {
      const entry = { text: found, at: new Date().toLocaleString('hi-IN') };
      const nextHist = [entry, ...prev].slice(0, 20);
      localStorage.setItem('dainik_qr_history_v1', JSON.stringify(nextHist));
      return nextHist;
    });
  };

  // Stop camera cleanly if leaving QR Scanner
  const stopCameraScanner = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  useEffect(() => {
    if (subTab !== 'qr' || qrView !== 'scan') {
      stopCameraScanner();
    }
    return () => stopCameraScanner();
  }, [subTab, qrView]);

  const startCameraScanner = async () => {
    setScanError('');
    setScanResult('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('यह ब्राउज़र लाइव कैमरा एक्सेस का समर्थन नहीं करता। नीचे "फोटो से QR स्कैन" का उपयोग करें।');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setIsScanning(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
          };
        }
      ).BarcodeDetector;

      const detector = BarcodeDetectorCtor
        ? new BarcodeDetectorCtor({ formats: ['qr_code', 'ean_13', 'code_128'] })
        : null;

      if (!scanCanvasRef.current) {
        scanCanvasRef.current = document.createElement('canvas');
      }

      const scanLoop = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const video = videoRef.current;
          if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
            if (detector) {
              const codes = await detector.detect(video);
              if (codes.length > 0 && codes[0].rawValue) {
                recordScannedQr(codes[0].rawValue);
                stopCameraScanner();
                return;
              }
            }

            // Universal fallback via jsQR on canvas frame
            const canvas = scanCanvasRef.current!;
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
            }
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (decoded?.data) {
                recordScannedQr(decoded.data);
                stopCameraScanner();
                return;
              }
            }
          }
        } catch {
          // Ignore single frame error
        }
        if (streamRef.current) {
          rafRef.current = requestAnimationFrame(scanLoop);
        }
      };
      rafRef.current = requestAnimationFrame(scanLoop);
    } catch {
      setScanError('कैमरा अनुमति नहीं मिली या कैमरा उपलब्ध नहीं है। आप फोटो से भी QR स्कैन कर सकते हैं।');
      setIsScanning(false);
    }
  };

  const handleScanQrFromImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError('');
    setScanResult('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setScanError('इमेज पढ़ने में त्रुटि आई।');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const imgData = ctx.getImageData(0, 0, width, height);
        const code = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code?.data) {
          recordScannedQr(code.data);
        } else {
          setScanError('इस फ़ोटो में कोई स्पष्ट QR कोड नहीं मिला। कृपया साफ़ QR इमेज चुनें।');
        }
      };
      img.onerror = () => setScanError('फ़ोटो लोड नहीं हो सकी।');
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // Standard Calc helper
  const handleCalcBtn = (val: string) => {
    const operators = ['+', '-', '×', '÷', '%'];
    if (val === 'C') {
      setCalcDisplay('0');
      setCalcHistory('');
    } else if (val === 'DEL') {
      setCalcDisplay((prev) => (prev.length <= 1 || prev === 'त्रुटि' ? '0' : prev.slice(0, -1)));
    } else if (val === '=') {
      try {
        const normalized = /[+\-×÷]$/.test(calcDisplay) ? calcDisplay.slice(0, -1) : calcDisplay;
        if (!normalized) return;
        const res = evaluateExpression(normalized);
        const formatted = Number.isInteger(res)
          ? String(res)
          : String(parseFloat(res.toFixed(6)));
        setCalcHistory(`${normalized} =`);
        setCalcDisplay(formatted);
      } catch {
        setCalcDisplay('त्रुटि');
      }
    } else {
      setCalcDisplay((prev) => {
        if (prev === '0' || prev === 'त्रुटि') {
          if (val === '.') return '0.';
          if (val === '00') return '0';
          if (operators.includes(val)) return val === '-' ? '-' : `0${val}`;
          return val;
        }
        const lastChar = prev.slice(-1);
        if (operators.includes(val)) {
          if (lastChar === '%' && val !== '%') {
            return prev + val;
          }
          if (operators.includes(lastChar)) {
            return prev.slice(0, -1) + val;
          }
          return prev + val;
        }
        if (val === '.') {
          const segments = prev.split(/[+\-×÷%()]/);
          const currentNumber = segments[segments.length - 1] || '';
          if (currentNumber.includes('.')) return prev;
          return currentNumber === '' ? `${prev}0.` : `${prev}.`;
        }
        return prev + val;
      });
    }
  };

  // GST calculation
  const amt = parseFloat(gstAmount) || 0;
  const rate = parseFloat(gstRate) || 0;
  let gstVal = 0;
  let netAmt = amt;
  if (gstType === 'exclusive') {
    gstVal = (amt * rate) / 100;
    netAmt = amt + gstVal;
  } else {
    gstVal = amt - amt * (100 / (100 + rate));
    netAmt = amt;
  }

  // EMI calculation
  const p = parseFloat(loanAmount) || 0;
  const r = (parseFloat(interestRate) || 0) / 12 / 100;
  const n = (parseFloat(loanTenureYears) || 1) * 12;
  const emi = r > 0 ? (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : p / n;
  const totalRepayment = emi * n;
  const totalInterest = totalRepayment - p;

  // Age calculation
  const calcAgeString = () => {
    const dob = new Date(dobInput);
    const today = new Date();
    if (Number.isNaN(dob.getTime()) || dob > today) return 'सही जन्मतिथि चुनें';
    let years = today.getFullYear() - dob.getFullYear();
    let months = today.getMonth() - dob.getMonth();
    let days = today.getDate() - dob.getDate();
    if (days < 0) {
      months--;
      days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    return `${years} वर्ष, ${months} माह, ${days} दिन`;
  };

  // Unit conversion
  const calcUnitConverted = () => {
    const v = parseFloat(unitValue) || 0;
    if (unitType === 'km_mi') return `${(v * 0.621371).toFixed(2)} मील (Miles)`;
    if (unitType === 'kg_lb') return `${(v * 2.20462).toFixed(2)} पाउंड (lb)`;
    if (unitType === 'c_f') return `${((v * 9) / 5 + 32).toFixed(1)} °F`;
    return `${(v * 3.28084).toFixed(2)} फीट (Feet)`;
  };

  // Current generated QR value
  const activeQrValue =
    qrType === 'upi'
      ? `upi://pay?pa=${upiId}&am=${upiAmount}&cu=INR`
      : qrType === 'wifi'
        ? `WIFI:T:WPA;S:${wifiSsid};P:${wifiPass};;`
        : qrText || 'https://dainik.app';

  const handleDownloadQr = () => {
    const svgEl = qrSvgContainerRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dainik-qr-${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // AI chat submit
  const handleSendAi = async (overridePrompt?: string) => {
    const queryText = (overridePrompt ?? aiPrompt).trim();
    if (!queryText || isAiLoading) return;
    if (!overridePrompt) setAiPrompt('');
    setAiMessages((prev) => [...prev, { role: 'user', text: queryText }]);
    setIsAiLoading(true);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: queryText,
          systemInstruction:
            'You are Dainik हिसाब किताब AI, a helpful Indian assistant fluent in Hindi and English. Provide precise, polite, and well-formatted answers.',
        }),
      });
      const rawText = await res.text();
      let data: { text?: string; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { error: res.ok ? 'अमान्य उत्तर प्राप्त हुआ।' : `सर्वर त्रुटि (${res.status})` };
      }

      if (res.ok && data.text) {
        const assistantText = data.text;
        setAiMessages((prev) => {
          const next = [...prev, { role: 'assistant' as const, text: assistantText }];
          if (autoSpeakAi && isSpeechSynthesisSupported()) {
            setSpeakingIndex(next.length - 1);
            speakText(assistantText, 'hi-IN', () => setSpeakingIndex(null));
          }
          return next;
        });
      } else {
        setAiMessages((prev) => [
          ...prev,
          { role: 'assistant', text: `त्रुटि: ${data.error || 'AI उत्तर प्राप्त नहीं हो सका।'}` },
        ]);
      }
    } catch {
      setAiMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'नेटवर्क त्रुटि या AI सेवा अनुपलब्ध है। कृपया सुनिश्चित करें कि GEMINI_API_KEY कॉन्फ़िगर है।',
        },
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAiMicClick = () => {
    if (isAiListening) return;
    setAiVoiceHint('सुन रहा हूँ... अपना सवाल बोलें');
    setIsAiListening(true);
    startVoiceListening({
      lang: 'hi-IN',
      onResult: (transcript) => {
        setAiVoiceHint('');
        setAiPrompt(transcript);
        handleSendAi(transcript);
      },
      onError: (msg) => setAiVoiceHint(msg),
      onEnd: () => setIsAiListening(false),
    });
  };

  const handleToggleSpeakMessage = (index: number, text: string) => {
    if (speakingIndex === index) {
      stopSpeaking();
      setSpeakingIndex(null);
      return;
    }
    setSpeakingIndex(index);
    const ok = speakText(text, 'hi-IN', () => setSpeakingIndex(null));
    if (!ok) setSpeakingIndex(null);
  };

  const aiQuickPrompts = [
    { label: 'पत्र लिखें', prompt: 'छुट्टी के लिए एक औपचारिक आवेदन पत्र हिंदी में लिखें।', icon: <Mail size={15} /> },
    { label: 'अनुवाद करें', prompt: 'मुझे रोज़मर्रा की बातचीत के 5 उपयोगी अंग्रेजी वाक्य हिंदी अर्थ सहित बताएं।', icon: <Languages size={15} /> },
    { label: 'सारांश बनाएं', prompt: 'समय प्रबंधन (Time Management) के 5 सबसे असरदार नियम संक्षेप में बताएं।', icon: <ListChecks size={15} /> },
    { label: 'आवेदन तैयार करें', prompt: 'बैंक खाते में मोबाइल नंबर अपडेट करने का आवेदन पत्र लिखें।', icon: <FileEdit size={15} /> },
    { label: 'सामान्य प्रश्न', prompt: 'ऑनलाइन UPI भुगतान करते समय सुरक्षित रहने के मुख्य टिप्स बताएं।', icon: <HelpCircle size={15} /> },
  ];

  return (
    <div className="space-y-5 pb-24 md:pb-8 animate-fade-in">
      {/* Sub-tab Navigation */}
      <div className="flex overflow-x-auto gap-2 py-1 scrollbar-none print:hidden">
        {[
          { id: 'calculator' as ToolsSubTab, label: 'कैलकुलेटर', icon: <Calculator size={16} /> },
          { id: 'qr' as ToolsSubTab, label: 'QR स्कैनर', icon: <QrCode size={16} /> },
          { id: 'ai' as ToolsSubTab, label: 'AI सहायक', icon: <Sparkles size={16} /> },
          { id: 'pdf' as ToolsSubTab, label: 'PDF टूल्स', icon: <FileText size={16} /> },
          { id: 'dailyinfo' as ToolsSubTab, label: 'दैनिक जानकारी', icon: <Calendar size={16} /> },
          { id: 'horoscope' as ToolsSubTab, label: 'राशिफल', icon: <Sparkles size={16} className="text-amber-400" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
              subTab === tab.id
                ? 'bg-[#3B26CC] text-white shadow-sm'
                : 'bg-white dark:bg-[#141928] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* --- CALCULATOR TOOLKIT --- */}
      {subTab === 'calculator' && (
        <div className="space-y-4 max-w-md mx-auto">
          {/* Sub-mode tabs matching reference screen #4 */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-1">
            {[
              { id: 'standard', label: 'सामान्य' },
              { id: 'gst', label: 'GST' },
              { id: 'emi', label: 'EMI' },
              { id: 'currency', label: 'मुद्रा' },
              { id: 'other', label: 'अन्य' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCalcMode(m.id as typeof calcMode)}
                className={`pb-2.5 px-2 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                  calcMode === m.id
                    ? 'border-[#3B26CC] text-[#3B26CC] dark:text-indigo-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Standard Material 3 Keypad Calculator */}
          {calcMode === 'standard' && (
            <Card className="p-4 sm:p-5 space-y-4">
              <div className="bg-[#F4F5FA] dark:bg-slate-900 rounded-2xl p-4 text-right min-h-[104px] flex flex-col justify-end border border-slate-200/70 dark:border-slate-800">
                {calcHistory && (
                  <span className="text-xs font-mono text-slate-400 truncate mb-1 tabular-nums">
                    {calcHistory}
                  </span>
                )}
                <div className="text-3xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight overflow-x-auto tabular-nums">
                  {calcDisplay}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { label: 'C', val: 'C', type: 'clear' },
                  { label: <Delete size={20} className="mx-auto" />, val: 'DEL', type: 'op' },
                  { label: '%', val: '%', type: 'op' },
                  { label: '÷', val: '÷', type: 'op' },
                  { label: '7', val: '7', type: 'num' },
                  { label: '8', val: '8', type: 'num' },
                  { label: '9', val: '9', type: 'num' },
                  { label: '×', val: '×', type: 'op' },
                  { label: '4', val: '4', type: 'num' },
                  { label: '5', val: '5', type: 'num' },
                  { label: '6', val: '6', type: 'num' },
                  { label: '−', val: '-', type: 'op' },
                  { label: '1', val: '1', type: 'num' },
                  { label: '2', val: '2', type: 'num' },
                  { label: '3', val: '3', type: 'num' },
                  { label: '+', val: '+', type: 'op' },
                  { label: '00', val: '00', type: 'num' },
                  { label: '0', val: '0', type: 'num' },
                  { label: '.', val: '.', type: 'num' },
                  { label: '=', val: '=', type: 'eq' },
                ].map((btn, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleCalcBtn(btn.val)}
                    className={`min-h-[56px] rounded-2xl text-lg font-bold transition-transform active:scale-95 flex items-center justify-center tabular-nums ${
                      btn.type === 'eq'
                        ? 'bg-[#3B26CC] text-white shadow-md shadow-indigo-500/25 hover:bg-[#311FB0]'
                        : btn.type === 'clear'
                          ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50'
                          : btn.type === 'op'
                            ? 'bg-indigo-50 text-[#3B26CC] dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'bg-[#F4F5FA] dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* GST Calculator */}
          {calcMode === 'gst' && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-bold text-slate-900 dark:text-white">GST कर कैलकुलेटर</h4>
                <div className="flex gap-1 bg-[#F4F5FA] dark:bg-slate-800 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setGstType('exclusive')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                      gstType === 'exclusive'
                        ? 'bg-white dark:bg-slate-900 text-[#3B26CC]'
                        : 'text-slate-500'
                    }`}
                  >
                    + GST
                  </button>
                  <button
                    type="button"
                    onClick={() => setGstType('inclusive')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                      gstType === 'inclusive'
                        ? 'bg-white dark:bg-slate-900 text-[#3B26CC]'
                        : 'text-slate-500'
                    }`}
                  >
                    GST सहित
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  मूल राशि (₹)
                </label>
                <input
                  type="number"
                  value={gstAmount}
                  onChange={(e) => setGstAmount(e.target.value)}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  GST दर (%)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['5', '12', '18', '28'].map((rateVal) => (
                    <button
                      key={rateVal}
                      type="button"
                      onClick={() => setGstRate(rateVal)}
                      className={`py-2.5 rounded-2xl text-xs font-bold ${
                        gstRate === rateVal
                          ? 'bg-[#3B26CC] text-white'
                          : 'bg-[#F4F5FA] dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {rateVal}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-2xl space-y-2 border border-indigo-100 dark:border-indigo-900 tabular-nums">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">GST राशि:</span>
                  <span className="font-bold text-[#3B26CC] dark:text-indigo-400">
                    ₹{gstVal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold pt-2 border-t border-indigo-200 dark:border-indigo-800">
                  <span className="text-slate-900 dark:text-white">कुल देय राशि:</span>
                  <span className="text-[#3B26CC] dark:text-indigo-400">₹{netAmt.toFixed(2)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* EMI Calculator */}
          {calcMode === 'emi' && (
            <Card className="space-y-4">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">लोन EMI कैलकुलेटर</h4>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  लोन राशि (₹)
                </label>
                <input
                  type="number"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ब्याज दर (% सालाना)
                  </label>
                  <input
                    type="number"
                    value={interestRate}
                    onChange={(e) => setInterestRate(e.target.value)}
                    className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    अवधि (वर्ष)
                  </label>
                  <input
                    type="number"
                    value={loanTenureYears}
                    onChange={(e) => setLoanTenureYears(e.target.value)}
                    className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                  />
                </div>
              </div>
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl space-y-2 border border-emerald-100 dark:border-emerald-900 tabular-nums">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600 dark:text-slate-400">मासिक EMI:</span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-lg">
                    ₹{Math.round(emi).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>कुल ब्याज:</span>
                  <span>₹{Math.round(totalInterest).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-emerald-200 dark:border-emerald-800">
                  <span>कुल भुगतान:</span>
                  <span className="font-bold">₹{Math.round(totalRepayment).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </Card>
          )}

          {/* Currency Converter */}
          {calcMode === 'currency' && (
            <Card className="space-y-4">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                मुद्रा परिवर्तक (Live Rates)
              </h4>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  भारतीय रुपया (INR)
                </label>
                <input
                  type="number"
                  value={currAmount}
                  onChange={(e) => setCurrAmount(e.target.value)}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  लक्ष्य मुद्रा
                </label>
                <select
                  value={currTarget}
                  onChange={(e) => setCurrTarget(e.target.value)}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                >
                  <option value="USD">USD (अमेरिकी डॉलर)</option>
                  <option value="EUR">EUR (यूरो)</option>
                  <option value="GBP">GBP (ब्रिटिश पाउंड)</option>
                  <option value="AED">AED (UAE दिरहम)</option>
                  <option value="CAD">CAD (कनाडाई डॉलर)</option>
                  <option value="AUD">AUD (ऑस्ट्रेलियन डॉलर)</option>
                </select>
              </div>
              {exchangeRates && exchangeRates[currTarget] ? (
                <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-900 tabular-nums">
                  <span className="text-xs text-slate-500 block mb-1">परिवर्तित राशि:</span>
                  <span className="text-2xl font-extrabold text-[#3B26CC] dark:text-indigo-400">
                    {(parseFloat(currAmount || '0') * exchangeRates[currTarget]).toFixed(2)} {currTarget}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-2">अंतिम अद्यतन: {lastUpdatedRate}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">लाइव मुद्रा दरें लोड करने के लिए इंटरनेट आवश्यक है।</p>
              )}
            </Card>
          )}

          {/* Age & Unit Converter */}
          {calcMode === 'other' && (
            <div className="space-y-4">
              <Card className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">आयु कैलकुलेटर</h4>
                <input
                  type="date"
                  value={dobInput}
                  onChange={(e) => setDobInput(e.target.value)}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm outline-none focus:border-[#3B26CC]"
                />
                <p className="text-sm font-bold text-[#3B26CC] dark:text-indigo-400 tabular-nums">
                  वर्तमान आयु: {calcAgeString()}
                </p>
              </Card>

              <Card className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">यूनिट कन्वर्टर</h4>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={unitValue}
                    onChange={(e) => setUnitValue(e.target.value)}
                    className="bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-sm outline-none focus:border-[#3B26CC]"
                  />
                  <select
                    value={unitType}
                    onChange={(e) => setUnitType(e.target.value as typeof unitType)}
                    className="bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#3B26CC]"
                  >
                    <option value="km_mi">किमी → मील</option>
                    <option value="kg_lb">किलो → पाउंड</option>
                    <option value="c_f">°C → °F</option>
                    <option value="m_ft">मीटर → फीट</option>
                  </select>
                </div>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  परिणाम: {calcUnitConverted()}
                </p>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* --- QR SCANNER & GENERATOR --- */}
      {subTab === 'qr' && (
        <div className="max-w-md mx-auto space-y-4">
          {/* Dark/Royal Scanner Card or Generator */}
          {qrView === 'scan' && (
            <Card className="bg-gradient-to-b from-[#16193A] to-[#0E1128] text-white border-indigo-900/50 p-6 text-center space-y-5">
              <div className="relative w-56 h-56 mx-auto rounded-3xl overflow-hidden bg-slate-900/90 border border-indigo-500/30 flex items-center justify-center">
                {isScanning ? (
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-indigo-200/80 px-4">
                    <QrCode size={72} strokeWidth={1.5} />
                    <span className="text-xs">कैमरा प्रीव्यू तैयार है</span>
                  </div>
                )}

                {/* Scanner Corner Reticles */}
                <span className="absolute top-3 left-3 w-6 h-6 border-t-4 border-l-4 border-sky-400 rounded-tl-lg pointer-events-none" />
                <span className="absolute top-3 right-3 w-6 h-6 border-t-4 border-r-4 border-sky-400 rounded-tr-lg pointer-events-none" />
                <span className="absolute bottom-3 left-3 w-6 h-6 border-b-4 border-l-4 border-sky-400 rounded-bl-lg pointer-events-none" />
                <span className="absolute bottom-3 right-3 w-6 h-6 border-b-4 border-r-4 border-sky-400 rounded-br-lg pointer-events-none" />
              </div>

              <p className="text-xs text-indigo-200">
                QR कोड स्कैन करने के लिए कैमरा शुरू करें और कोड को फ्रेम के अंदर रखें
              </p>

              <div className="flex flex-wrap justify-center gap-2">
                {isScanning ? (
                  <Button variant="danger" icon={<CameraOff size={16} />} onClick={stopCameraScanner}>
                    कैमरा रोकें
                  </Button>
                ) : (
                  <Button icon={<Camera size={16} />} onClick={startCameraScanner}>
                    कैमरा शुरू करें
                  </Button>
                )}
                <Button
                  variant="secondary"
                  icon={<ImagePlus size={16} />}
                  onClick={() => qrImageInputRef.current?.click()}
                >
                  फोटो से स्कैन
                </Button>
                <input
                  ref={qrImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleScanQrFromImage}
                  className="hidden"
                />
              </div>

              {scanError && (
                <p className="text-xs text-amber-300 bg-amber-950/50 border border-amber-800/50 rounded-2xl p-3">
                  {scanError}
                </p>
              )}

              {scanResult && (
                <div className="p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-700/60 text-left space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-emerald-300">स्कैन परिणाम:</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyTextSafe(scanResult);
                        if (ok) {
                          setQrCopied(true);
                          setTimeout(() => setQrCopied(false), 2000);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-200 hover:text-white"
                    >
                      {qrCopied ? <Check size={12} /> : <Copy size={12} />}
                      <span>{qrCopied ? 'कॉपी हुआ' : 'कॉपी'}</span>
                    </button>
                  </div>
                  <p className="text-xs font-mono text-white break-all">{scanResult}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setQrView('generate')}
                  className="py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <QrCode size={15} /> QR बनाएं
                </button>
                <button
                  type="button"
                  onClick={() => setQrView('history')}
                  className="py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <History size={15} /> इतिहास ({qrHistory.length})
                </button>
              </div>
            </Card>
          )}

          {qrView === 'generate' && (
            <Card className="space-y-5 text-center">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">QR कोड जेनरेटर</h3>
                <Button size="sm" variant="outline" onClick={() => setQrView('scan')}>
                  स्कैनर पर जाएं
                </Button>
              </div>

              <div className="grid grid-cols-4 gap-1.5 bg-[#F4F5FA] dark:bg-slate-800 p-1 rounded-2xl">
                {[
                  { id: 'url', label: 'वेबसाइट' },
                  { id: 'upi', label: 'UPI' },
                  { id: 'wifi', label: 'Wi-Fi' },
                  { id: 'text', label: 'टेक्स्ट' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setQrType(t.id as typeof qrType)}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${
                      qrType === t.id
                        ? 'bg-[#3B26CC] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(qrType === 'url' || qrType === 'text') && (
                <div className="text-left">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {qrType === 'url' ? 'वेबसाइट URL' : 'सादा टेक्स्ट'}
                  </label>
                  <input
                    type="text"
                    value={qrText}
                    onChange={(e) => setQrText(e.target.value)}
                    className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                  />
                </div>
              )}

              {qrType === 'upi' && (
                <div className="space-y-3 text-left">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      UPI ID (VPA)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      राशि (₹)
                    </label>
                    <input
                      type="number"
                      value={upiAmount}
                      onChange={(e) => setUpiAmount(e.target.value)}
                      className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                    />
                  </div>
                </div>
              )}

              {qrType === 'wifi' && (
                <div className="space-y-3 text-left">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Wi-Fi नाम (SSID)
                    </label>
                    <input
                      type="text"
                      value={wifiSsid}
                      onChange={(e) => setWifiSsid(e.target.value)}
                      className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      पासवर्ड
                    </label>
                    <input
                      type="text"
                      value={wifiPass}
                      onChange={(e) => setWifiPass(e.target.value)}
                      className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
                    />
                  </div>
                </div>
              )}

              <div
                ref={qrSvgContainerRef}
                className="p-5 bg-white border border-slate-100 rounded-3xl inline-block shadow-sm"
              >
                <QRCodeSVG value={activeQrValue} size={176} level="H" />
              </div>

              <div className="flex justify-center gap-2">
                <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={handleDownloadQr}>
                  डाउनलोड SVG
                </Button>
                <Button
                  size="sm"
                  icon={qrCopied ? <Check size={14} /> : <Copy size={14} />}
                  onClick={async () => {
                    const ok = await copyTextSafe(activeQrValue);
                    if (ok) {
                      setQrCopied(true);
                      setTimeout(() => setQrCopied(false), 2000);
                    }
                  }}
                >
                  {qrCopied ? 'कॉपी हो गया' : 'लिंक कॉपी'}
                </Button>
              </div>
            </Card>
          )}

          {qrView === 'history' && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">स्कैन इतिहास</h3>
                <Button size="sm" variant="outline" onClick={() => setQrView('scan')}>
                  स्कैनर पर जाएं
                </Button>
              </div>
              {qrHistory.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">अभी तक कोई QR स्कैन नहीं हुआ है।</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {qrHistory.map((item, i) => (
                    <div key={i} className="py-2.5">
                      <p className="text-xs font-mono text-slate-900 dark:text-slate-100 break-all">
                        {item.text}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.at}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* --- AI ASSISTANT (Modern Chat UI matching reference screen #7) --- */}
      {subTab === 'ai' && (
        <Card className="max-w-2xl mx-auto p-0 overflow-hidden flex flex-col h-[640px]">
          <div className="bg-gradient-to-r from-[#3B26CC] to-[#5B42F3] text-white p-4 sm:p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0">
                <Bot size={24} />
              </div>
              <div>
                <h3 className="text-base font-extrabold">Dainik हिसाब किताब AI सहायक</h3>
                <p className="text-xs text-indigo-100">बोलकर पूछें या नीचे विकल्प चुनें</p>
              </div>
            </div>

            {isSpeechSynthesisSupported() && (
              <button
                type="button"
                onClick={() => {
                  if (autoSpeakAi) stopSpeaking();
                  setAutoSpeakAi(!autoSpeakAi);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition-colors"
              >
                {autoSpeakAi ? <Volume2 size={14} /> : <VolumeX size={14} />}
                <span>{autoSpeakAi ? 'ऑटो-स्पीक ON' : 'OFF'}</span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F5FA]/60 dark:bg-slate-950/40">
            {aiMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#3B26CC] text-white rounded-br-xs shadow-sm'
                      : 'bg-white dark:bg-[#141928] text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-800 rounded-bl-xs'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.role === 'assistant' && isSpeechSynthesisSupported() && (
                  <button
                    type="button"
                    onClick={() => handleToggleSpeakMessage(idx, msg.text)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#3B26CC] dark:text-indigo-400 hover:underline px-1"
                  >
                    {speakingIndex === idx ? <VolumeX size={12} /> : <Volume2 size={12} />}
                    <span>{speakingIndex === idx ? 'रोकें' : 'सुनें'}</span>
                  </button>
                )}
              </div>
            ))}

            {/* Quick Prompt Cards when conversation just started */}
            {aiMessages.length <= 1 && !isAiLoading && (
              <div className="space-y-2 pt-2">
                {aiQuickPrompts.map((qp, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendAi(qp.prompt)}
                    className="w-full p-3 rounded-2xl bg-white dark:bg-[#141928] border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 flex items-center justify-between text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-400 flex items-center justify-center">
                        {qp.icon}
                      </span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {qp.label}
                      </span>
                    </div>
                    <ArrowRight size={15} className="text-slate-400" />
                  </button>
                ))}
              </div>
            )}

            {isAiLoading && (
              <div className="flex justify-start">
                <div className="p-3.5 bg-white dark:bg-[#141928] border border-slate-200/70 dark:border-slate-800 rounded-2xl text-xs text-slate-500 flex items-center gap-2">
                  <RefreshCw size={14} className="animate-spin text-[#3B26CC]" />
                  <span>AI उत्तर तैयार कर रहा है...</span>
                </div>
              </div>
            )}
          </div>

          <div className="p-3 bg-white dark:bg-[#141928] border-t border-slate-200/80 dark:border-slate-800 space-y-2">
            {aiVoiceHint && (
              <p className="text-[11px] text-[#3B26CC] dark:text-indigo-400 font-semibold px-1">
                {aiVoiceHint}
              </p>
            )}
            <div className="flex gap-2">
              {isSpeechRecognitionSupported() && (
                <Button
                  type="button"
                  variant={isAiListening ? 'danger' : 'secondary'}
                  onClick={handleAiMicClick}
                  icon={isAiListening ? <MicOff size={16} /> : <Mic size={16} />}
                  title="बोलकर पूछें"
                >
                  {isAiListening ? 'सुन रहा' : 'बोलें'}
                </Button>
              )}
              <input
                type="text"
                placeholder="अपना सवाल लिखें..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendAi()}
                className="flex-1 bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm outline-none focus:border-[#3B26CC]"
              />
              <Button onClick={() => handleSendAi()} icon={<Send size={16} />}>
                भेजें
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* --- DAILY INFO --- */}
      {subTab === 'dailyinfo' && (
        <div className="space-y-5 max-w-3xl mx-auto">
          {!dailyInfo ? (
            <Card className="text-center py-10 space-y-3">
              <p className="text-xs text-slate-500">
                {isDailyInfoLoading
                  ? 'दैनिक जानकारी लोड हो रही है...'
                  : 'दैनिक जानकारी लोड करने के लिए ऑनलाइन कनेक्शन की आवश्यकता है।'}
              </p>
              <Button
                size="sm"
                variant="outline"
                icon={<RefreshCw size={14} className={isDailyInfoLoading ? 'animate-spin' : ''} />}
                onClick={fetchDailyInfo}
                disabled={isDailyInfoLoading}
              >
                पुनः लोड करें
              </Button>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card className="bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white border-transparent">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-blue-100">मौसम (Weather)</span>
                    <CloudSun size={24} />
                  </div>
                  <h4 className="text-3xl font-extrabold tabular-nums mb-1">
                    {dailyInfo.weather.temp}
                  </h4>
                  <p className="text-sm font-medium text-blue-100">{dailyInfo.weather.condition}</p>
                  <div className="mt-4 pt-3 border-t border-white/20 flex justify-between text-xs text-blue-100">
                    <span>आर्द्रता: {dailyInfo.weather.humidity}</span>
                    <span>वायु: {dailyInfo.weather.wind}</span>
                  </div>
                </Card>

                <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-transparent">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-amber-100">पंचांग (Panchang)</span>
                    <Calendar size={24} />
                  </div>
                  <h4 className="text-xl font-extrabold mb-1">{dailyInfo.tithi}</h4>
                  <p className="text-sm font-medium text-amber-100">{dailyInfo.date}</p>
                </Card>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield size={18} className="text-[#3B26CC]" />
                  <span>प्रमुख सरकारी योजनाएं</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dailyInfo.schemes.map((scheme: { title: string; desc: string }, i: number) => (
                    <Card key={i}>
                      <h5 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                        {scheme.title}
                      </h5>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{scheme.desc}</p>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Newspaper size={18} className="text-purple-600" />
                  <span>मुख्य समाचार</span>
                </h3>
                <div className="space-y-2.5">
                  {dailyInfo.news.map(
                    (n: { title: string; source: string; time: string }, i: number) => (
                      <Card key={i} className="flex items-center justify-between gap-3">
                        <div>
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                            {n.title}
                          </h5>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {n.source} · {n.time}
                          </p>
                        </div>
                        <ArrowRight size={16} className="text-slate-400 shrink-0" />
                      </Card>
                    )
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* --- HOROSCOPE TOOL --- */}
      {subTab === 'horoscope' && (
        <div className="space-y-5 max-w-2xl mx-auto">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">दैनिक राशिफल</h3>
            <p className="text-xs text-slate-500">
              अपनी राशि चुनें और आज का भविष्यफल, शुभ रंग और लकी नंबर देखें
            </p>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {[
              { id: 'aries', name: 'मेष' },
              { id: 'taurus', name: 'वृषभ' },
              { id: 'gemini', name: 'मिथुन' },
              { id: 'cancer', name: 'कर्क' },
              { id: 'leo', name: 'सिंह' },
              { id: 'virgo', name: 'कन्या' },
              { id: 'libra', name: 'तुला' },
              { id: 'scorpio', name: 'वृश्चिक' },
              { id: 'sagittarius', name: 'धनु' },
              { id: 'capricorn', name: 'मकर' },
              { id: 'aquarius', name: 'कुंभ' },
              { id: 'pisces', name: 'मीन' },
            ].map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => fetchHoroscope(z.id)}
                className={`p-3 rounded-2xl text-xs font-bold transition-all ${
                  selectedZodiac === z.id
                    ? 'bg-[#3B26CC] text-white shadow-sm'
                    : 'bg-white dark:bg-[#141928] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                }`}
              >
                {z.name}
              </button>
            ))}
          </div>

          {isHoroscopeLoading ? (
            <Card className="text-center py-10 text-slate-400">
              <RefreshCw size={28} className="mx-auto mb-2 animate-spin text-[#3B26CC]" />
              <p className="text-sm font-medium">राशिफल लोड हो रहा है...</p>
            </Card>
          ) : horoscopeError && !horoscopeData ? (
            <Card className="text-center py-8 space-y-3">
              <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{horoscopeError}</p>
              <Button size="sm" variant="outline" onClick={() => fetchHoroscope(selectedZodiac)}>
                पुनः प्रयास करें
              </Button>
            </Card>
          ) : (
            horoscopeData && (
              <Card className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white uppercase">
                      {selectedZodiac} राशिफल
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {horoscopeData.current_date || new Date().toLocaleDateString()}
                    </p>
                  </div>
                  {horoscopeData.lastUpdated && (
                    <span className="text-[11px] font-semibold text-[#3B26CC] dark:text-indigo-400">
                      अंतिम अद्यतन: {horoscopeData.lastUpdated}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-[#F4F5FA] dark:bg-slate-800/70 p-4 rounded-2xl">
                  {horoscopeData.description}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-[#F4F5FA] dark:bg-slate-800 rounded-2xl">
                    <span className="text-[11px] text-slate-400 block">शुभ रंग</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {horoscopeData.color}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F4F5FA] dark:bg-slate-800 rounded-2xl">
                    <span className="text-[11px] text-slate-400 block">लकी नंबर</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {horoscopeData.lucky_number}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F4F5FA] dark:bg-slate-800 rounded-2xl">
                    <span className="text-[11px] text-slate-400 block">मनोदशा</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {horoscopeData.mood}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F4F5FA] dark:bg-slate-800 rounded-2xl">
                    <span className="text-[11px] text-slate-400 block">शुभ समय</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {horoscopeData.lucky_time || 'सुबह'}
                    </span>
                  </div>
                </div>
              </Card>
            )
          )}
        </div>
      )}

      {/* --- PDF & DOCUMENT TOOLS --- */}
      {subTab === 'pdf' && (
        <>
          <Card className="max-w-lg mx-auto space-y-4 print:hidden">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
                <FileText size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  टेक्स्ट से PDF व प्रिंट टूल
                </h3>
                <p className="text-xs text-slate-500">
                  अपना दस्तावेज़ लिखें और एक क्लिक में PDF के रूप में प्रिंट / सेव करें
                </p>
              </div>
            </div>

            <input
              type="text"
              value={pdfTitle}
              onChange={(e) => setPdfTitle(e.target.value)}
              placeholder="दस्तावेज़ का शीर्षक..."
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm font-bold outline-none focus:border-[#3B26CC]"
            />
            <textarea
              rows={6}
              value={pdfText}
              onChange={(e) => setPdfText(e.target.value)}
              placeholder="यहाँ आवेदन, नोट या दस्तावेज़ सामग्री लिखें..."
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC] resize-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button onClick={() => window.print()} icon={<Printer size={16} />} className="w-full">
                PDF सेव / प्रिंट करें
              </Button>
              <Button
                variant="outline"
                icon={<Download size={16} />}
                className="w-full"
                onClick={() => {
                  const content = `${pdfTitle || 'Dainik हिसाब किताब दस्तावेज़'}\n${'='.repeat(24)}\n\n${pdfText}`;
                  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `${(pdfTitle || 'dainik-document').replace(/[^a-zA-Z0-9\u0900-\u097F_-]+/g, '_')}.txt`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  URL.revokeObjectURL(url);
                }}
              >
                टेक्स्ट (.txt) डाउनलोड
              </Button>
            </div>
          </Card>

          {/* Clean printable container rendered only during print */}
          <div className="hidden print:block p-6 bg-white text-black">
            <h1 className="text-2xl font-bold pb-3 mb-4 border-b border-slate-300">
              {pdfTitle || 'Dainik हिसाब किताब दस्तावेज़'}
            </h1>
            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {pdfText || '(दस्तावेज़ सामग्री खाली है)'}
            </div>
          </div>
        </>
      )}

      {/* AdMob Placement 2: Tools Screen Banner (Never shown during Calculator or active QR Camera scan) */}
      {subTab !== 'calculator' && subTab !== 'qr' && (
        <div className="print:hidden">
          <AdBanner slot="toolsBanner" slotName="Tools Screen Banner" />
        </div>
      )}
    </div>
  );
};
