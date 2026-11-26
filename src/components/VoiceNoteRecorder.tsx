import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Pause,
  Play,
  Sparkles,
  Trash2,
  Loader2,
  AudioLines,
  AlertCircle,
} from 'lucide-react';
import {
  blobToBase64,
  formatRecordingTime,
  getSupportedAudioMimeType,
  isAudioRecordingSupported,
  isSpeechRecognitionSupported,
  startContinuousVoiceDictation,
} from '../utils/voice';

interface VoiceNoteRecorderProps {
  isOpen: boolean;
  autoStartTrigger: number;
  onAppendText: (text: string) => void;
  onVoiceCaptured?: () => void;
}

type VoiceMode = 'live' | 'record';

export const VoiceNoteRecorder: React.FC<VoiceNoteRecorderProps> = ({
  isOpen,
  autoStartTrigger,
  onAppendText,
  onVoiceCaptured,
}) => {
  const speechSupported = isSpeechRecognitionSupported();
  const recordSupported = isAudioRecordingSupported();

  const [mode, setMode] = useState<VoiceMode>(speechSupported ? 'live' : 'record');
  const [lang, setLang] = useState<'hi-IN' | 'en-IN'>('hi-IN');

  // Live dictation state
  const [isDictating, setIsDictating] = useState(false);
  const [interimText, setInterimText] = useState('');
  const stopDictationRef = useRef<(() => void) | null>(null);

  // Audio memo recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [levelBars, setLevelBars] = useState<number[]>(Array(12).fill(18));

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastAutoTriggerRef = useRef<number>(0);

  const cleanupVisualizerAndStream = () => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setLevelBars(Array(12).fill(18));
  };

  const stopAllActiveCapture = () => {
    if (stopDictationRef.current) {
      stopDictationRef.current();
      stopDictationRef.current = null;
    }
    setIsDictating(false);
    setInterimText('');

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsRecording(false);
    setIsPaused(false);
    cleanupVisualizerAndStream();
  };

  const clearRecordedClip = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingSeconds(0);
  };

  // Cleanup when modal closes or component unmounts
  useEffect(() => {
    if (!isOpen) {
      stopAllActiveCapture();
      clearRecordedClip();
      setErrorMessage(null);
      setStatusMessage(null);
    }
    return () => {
      stopAllActiveCapture();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const handleToggleLiveDictation = () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (isDictating) {
      if (stopDictationRef.current) {
        stopDictationRef.current();
        stopDictationRef.current = null;
      }
      setIsDictating(false);
      setInterimText('');
      return;
    }

    if (isRecording) {
      stopAllActiveCapture();
    }

    setIsDictating(true);
    setStatusMessage(
      lang === 'hi-IN'
        ? 'सुन रहा है... बोलते जाएं, शब्द अपने आप जुड़ेंगे।'
        : 'Listening... speak naturally to dictate your note.'
    );

    const stopFn = startContinuousVoiceDictation({
      lang,
      onInterim: (interim) => {
        setInterimText(interim);
      },
      onFinal: (finalPhrase) => {
        onAppendText(finalPhrase);
        onVoiceCaptured?.();
        setInterimText('');
      },
      onError: (msg) => {
        setErrorMessage(msg);
      },
      onEnd: () => {
        setIsDictating(false);
        setInterimText('');
        stopDictationRef.current = null;
      },
    });

    if (!stopFn) {
      setIsDictating(false);
    } else {
      stopDictationRef.current = stopFn;
    }
  };

  const transcribeAudioBlob = async (blob: Blob) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMessage(
        'ऑडियो ट्रांसक्रिप्शन के लिए इंटरनेट आवश्यक है। लाइव वॉइस मोड बिना अपलोड के काम कर सकता है।'
      );
      return;
    }

    setIsTranscribing(true);
    setErrorMessage(null);
    setStatusMessage('ऑडियो को टेक्स्ट में बदला जा रहा है...');

    try {
      const audioBase64 = await blobToBase64(blob);
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: blob.type || 'audio/webm',
          language: lang,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'ऑडियो ट्रांसक्रिप्शन विफल रहा।');
      }

      const transcribedText = typeof data.text === 'string' ? data.text.trim() : '';
      if (!transcribedText) {
        setStatusMessage('रिकॉर्डिंग में स्पष्ट आवाज़ नहीं मिली। कृपया पुनः बोलकर रिकॉर्ड करें।');
        return;
      }

      onAppendText(transcribedText);
      onVoiceCaptured?.();
      setStatusMessage('वॉइस रिकॉर्डिंग सफलतापूर्वक नोट में जोड़ दी गई!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ऑडियो ट्रांसक्रिप्शन में त्रुटि आई।';
      setErrorMessage(msg);
      setStatusMessage(null);
    } finally {
      setIsTranscribing(false);
    }
  };

  const startAudioRecording = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!recordSupported) {
      setErrorMessage('इस ब्राउज़र में ऑडियो रिकॉर्डिंग समर्थित नहीं है।');
      return;
    }

    if (isDictating && stopDictationRef.current) {
      stopDictationRef.current();
      stopDictationRef.current = null;
      setIsDictating(false);
    }

    clearRecordedClip();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const mimeType = getSupportedAudioMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || mimeType || 'audio/webm';
        const recorded = new Blob(audioChunksRef.current, { type: finalType });
        cleanupVisualizerAndStream();
        setIsRecording(false);
        setIsPaused(false);

        if (recorded.size > 0) {
          const url = URL.createObjectURL(recorded);
          setAudioBlob(recorded);
          setAudioUrl(url);
          if (typeof navigator === 'undefined' || navigator.onLine) {
            void transcribeAudioBlob(recorded);
          } else {
            setStatusMessage('ऑडियो रिकॉर्ड हो गया। ऑनलाइन आने पर "टेक्स्ट में बदलें" दबाएं।');
          }
        }
      };

      // Setup live mic visualizer bars
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        const freqData = new Uint8Array(analyser.frequencyBinCount);

        const updateBars = () => {
          if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') return;
          if (mediaRecorderRef.current.state === 'paused') {
            setLevelBars(Array(12).fill(18));
          } else {
            analyser.getByteFrequencyData(freqData);
            const bars = Array.from({ length: 12 }, (_, idx) => {
              const raw = freqData[idx % freqData.length] || 0;
              return Math.min(100, Math.max(16, Math.round((raw / 255) * 100)));
            });
            setLevelBars(bars);
          }
          animFrameRef.current = requestAnimationFrame(updateBars);
        };
        animFrameRef.current = requestAnimationFrame(updateBars);
      }

      recorder.start(250);
      setIsRecording(true);
      setIsPaused(false);
      setRecordingSeconds(0);
      setStatusMessage('ऑडियो रिकॉर्ड हो रहा है... रुकने पर अपने आप टेक्स्ट में बदलेगा।');

      timerIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev + 1 >= 300) {
            stopAudioRecording();
            return 300;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: unknown) {
      cleanupVisualizerAndStream();
      setIsRecording(false);
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setErrorMessage('माइक्रोफोन अनुमति नहीं मिली। कृपया ब्राउज़र में Mic अनुमति दें।');
      } else if (errName === 'NotFoundError') {
        setErrorMessage('डिवाइस पर कोई माइक्रोफोन उपलब्ध नहीं मिला।');
      } else {
        setErrorMessage('ऑडियो रिकॉर्डिंग शुरू नहीं हो सकी।');
      }
    }
  };

  const stopAudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const togglePauseAudioRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    if (recorder.state === 'recording') {
      recorder.pause();
      setIsPaused(true);
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    } else if (recorder.state === 'paused') {
      recorder.resume();
      setIsPaused(false);
      timerIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev + 1 >= 300) {
            stopAudioRecording();
            return 300;
          }
          return prev + 1;
        });
      }, 1000);
    }
  };

  // Auto-start capture when opened from the quick Voice Note button
  useEffect(() => {
    if (!isOpen || autoStartTrigger === 0 || autoStartTrigger === lastAutoTriggerRef.current) {
      return;
    }
    lastAutoTriggerRef.current = autoStartTrigger;

    if (speechSupported) {
      setMode('live');
      const timer = window.setTimeout(() => {
        handleToggleLiveDictation();
      }, 120);
      return () => window.clearTimeout(timer);
    } else if (recordSupported) {
      setMode('record');
      const timer = window.setTimeout(() => {
        void startAudioRecording();
      }, 120);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, autoStartTrigger]);

  if (!speechSupported && !recordSupported) {
    return null;
  }

  return (
    <div className="rounded-2xl bg-indigo-50/75 dark:bg-indigo-950/35 border border-indigo-100 dark:border-indigo-900/60 p-3.5 space-y-3">
      {/* Top Bar: Title + Mode Switcher + Language */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-[#3B26CC] text-white flex items-center justify-center shrink-0">
            <AudioLines size={15} />
          </span>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              वॉइस-टू-टेक्स्ट (Voice Note)
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              बोलकर तुरंत नोट लिखें या ऑडियो रिकॉर्ड करें
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Language Selector */}
          <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              disabled={isDictating || isRecording}
              onClick={() => setLang('hi-IN')}
              className={`px-2 py-1 rounded-lg transition-colors disabled:opacity-60 ${
                lang === 'hi-IN'
                  ? 'bg-[#3B26CC] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              हिंदी
            </button>
            <button
              type="button"
              disabled={isDictating || isRecording}
              onClick={() => setLang('en-IN')}
              className={`px-2 py-1 rounded-lg transition-colors disabled:opacity-60 ${
                lang === 'en-IN'
                  ? 'bg-[#3B26CC] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              EN
            </button>
          </div>

          {/* Mode Toggle when both are available */}
          {speechSupported && recordSupported && (
            <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                disabled={isDictating || isRecording}
                onClick={() => {
                  setErrorMessage(null);
                  setStatusMessage(null);
                  setMode('live');
                }}
                className={`px-2.5 py-1 rounded-lg transition-colors disabled:opacity-60 ${
                  mode === 'live'
                    ? 'bg-indigo-100 text-[#3B26CC] dark:bg-indigo-900/70 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                लाइव
              </button>
              <button
                type="button"
                disabled={isDictating || isRecording}
                onClick={() => {
                  setErrorMessage(null);
                  setStatusMessage(null);
                  setMode('record');
                }}
                className={`px-2.5 py-1 rounded-lg transition-colors disabled:opacity-60 ${
                  mode === 'record'
                    ? 'bg-indigo-100 text-[#3B26CC] dark:bg-indigo-900/70 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                रिकॉर्ड
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Dictation Controls */}
      {mode === 'live' && speechSupported && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleToggleLiveDictation}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
                isDictating
                  ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/20'
                  : 'bg-[#3B26CC] hover:bg-[#311FB0] text-white shadow-sm shadow-indigo-500/20'
              }`}
            >
              {isDictating ? (
                <>
                  <Square size={14} fill="currentColor" />
                  <span>रोकें (Stop Listening)</span>
                </>
              ) : (
                <>
                  <Mic size={15} />
                  <span>माइक दबाएं और बोलें (Start Voice Input)</span>
                </>
              )}
            </button>
          </div>

          {isDictating && (
            <div className="bg-white dark:bg-slate-900/90 border border-indigo-200 dark:border-indigo-800 rounded-xl px-3 py-2 flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
              <p className="text-xs text-slate-700 dark:text-slate-200 italic truncate flex-1">
                {interimText || (lang === 'hi-IN' ? 'आपकी आवाज़ सुनी जा रही है...' : 'Listening for speech...')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Audio Recording + Gemini Transcription Controls */}
      {mode === 'record' && recordSupported && (
        <div className="space-y-2.5">
          {!isRecording ? (
            <button
              type="button"
              disabled={isTranscribing}
              onClick={startAudioRecording}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-[#3B26CC] hover:bg-[#311FB0] text-white shadow-sm shadow-indigo-500/20 disabled:opacity-50 transition-all"
            >
              <Mic size={15} />
              <span>{audioBlob ? 'नई ऑडियो रिकॉर्डिंग करें' : 'ऑडियो रिकॉर्ड शुरू करें'}</span>
            </button>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isPaused ? 'bg-amber-500' : 'bg-rose-500 animate-pulse'
                    }`}
                  />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {isPaused ? 'पॉज़ (Paused)' : 'रिकॉर्डिंग चालू...'}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {formatRecordingTime(recordingSeconds)}
                </span>
              </div>

              {/* Live Mic Equalizer Bars */}
              <div className="h-7 flex items-center justify-center gap-1 px-2">
                {levelBars.map((height, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${height}%` }}
                    className="w-1.5 rounded-full bg-[#3B26CC] dark:bg-indigo-400 transition-all duration-75"
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePauseAudioRecording}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {isPaused ? <Play size={14} /> : <Pause size={14} />}
                  <span>{isPaused ? 'जारी रखें' : 'पॉज़'}</span>
                </button>
                <button
                  type="button"
                  onClick={stopAudioRecording}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
                >
                  <Square size={13} fill="currentColor" />
                  <span>रोकें व बदलें</span>
                </button>
              </div>
            </div>
          )}

          {/* Playback & Re-Transcribe Preview */}
          {audioUrl && audioBlob && !isRecording && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 space-y-2">
              <audio src={audioUrl} controls className="w-full h-9" />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => void transcribeAudioBlob(audioBlob)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-indigo-50 text-[#3B26CC] hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-300 disabled:opacity-50"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>टेक्स्ट बन रहा है...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} />
                      <span>टेक्स्ट में बदलें ({formatRecordingTime(recordingSeconds)})</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={clearRecordedClip}
                  aria-label="Discard audio recording"
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Status / Error Feedback */}
      {statusMessage && !errorMessage && (
        <p className="text-[11px] font-medium text-[#3B26CC] dark:text-indigo-300 px-0.5">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <div className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl px-2.5 py-2">
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
