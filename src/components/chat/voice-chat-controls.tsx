'use client';

import { useCallback, useEffect, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { resolveSpeechLocale } from '@/lib/i18n/onboarding-languages';
import { Button } from '@/components/ui/button';

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function VoiceChatControls({
  languageCode,
  customLocale,
  onTranscript,
  speakEnabled,
  onSpeakEnabledChange,
  lastAssistantText,
}: {
  languageCode: string;
  customLocale?: string;
  onTranscript: (text: string) => void;
  speakEnabled: boolean;
  onSpeakEnabledChange: (v: boolean) => void;
  lastAssistantText?: string;
}) {
  const [supported] = useState(
    () => typeof window !== 'undefined' && Boolean(getRecognition())
  );
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const toggleListen = useCallback(() => {
    const Ctor = getRecognition();
    if (!Ctor) return;
    if (listening) {
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = resolveSpeechLocale(languageCode, customLocale);
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript || '';
      if (text) onTranscript(text);
    };
    rec.onerror = (e) => setSpeechError(e.error);
    rec.onend = () => setListening(false);
    setSpeechError(null);
    setListening(true);
    rec.start();
  }, [customLocale, languageCode, listening, onTranscript]);

  useEffect(() => {
    if (!speakEnabled || !lastAssistantText || typeof window === 'undefined') return;
    const utter = new SpeechSynthesisUtterance(lastAssistantText.replace(/\*\*/g, ''));
    utter.lang = resolveSpeechLocale(languageCode, customLocale);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, [customLocale, languageCode, lastAssistantText, speakEnabled]);

  if (!supported) {
    return (
      <span className="text-xs text-gray-400" title="Voice input needs Chrome or Edge (Web Speech API)">
        Mic unavailable
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        title={listening ? 'Stop listening' : 'Speak your answer'}
        onClick={toggleListen}
        className={listening ? 'border-red-300 text-red-600' : ''}
      >
        {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        title="Read replies aloud"
        onClick={() => onSpeakEnabledChange(!speakEnabled)}
      >
        {speakEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </Button>
      {speechError && <span className="sr-only">{speechError}</span>}
    </div>
  );
}