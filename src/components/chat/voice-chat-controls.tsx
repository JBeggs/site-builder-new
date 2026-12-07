'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { resolveSpeechLocale } from '@/lib/i18n/onboarding-languages';
import { Button } from '@/components/ui/button';
import { uiString } from '@/lib/i18n/onboarding-ui';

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

function canUseMediaRecorder(): boolean {
  return typeof window !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

export function VoiceChatControls({
  languageCode,
  customLocale,
  onTranscript,
  speakEnabled,
  onSpeakEnabledChange,
  lastAssistantText,
  unavailableHint,
}: {
  languageCode: string;
  customLocale?: string;
  onTranscript: (text: string) => void;
  speakEnabled: boolean;
  onSpeakEnabledChange: (v: boolean) => void;
  lastAssistantText?: string;
  /** UI language for tooltips */
  unavailableHint?: string;
}) {
  const [speechReady, setSpeechReady] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const recRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    setMounted(true);
    setSpeechReady(Boolean(getRecognition()));
    setMediaReady(canUseMediaRecorder());
  }, []);

  const tooltip =
    !mounted
      ? 'Microphone'
      : speechReady
        ? listening
          ? 'Stop listening'
          : 'Speak your answer'
        : mediaReady
          ? recording
            ? 'Stop recording'
            : unavailableHint ||
              uiString(languageCode, 'micUnavailableTooltip') +
                ' (tap to record — transcription unavailable here)'
          : unavailableHint || uiString(languageCode, 'micUnavailableTooltip');

  const stopMedia = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setRecording(false);
  }, []);

  const toggleListen = useCallback(async () => {
    const Ctor = getRecognition();
    if (Ctor) {
      if (listening) {
        recRef.current?.stop();
        setListening(false);
        return;
      }
      const rec = new Ctor();
      recRef.current = rec;
      rec.lang = resolveSpeechLocale(languageCode, customLocale);
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event) => {
        const text = event.results[0]?.[0]?.transcript || '';
        if (text) onTranscript(text);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      setNotice(null);
      setListening(true);
      rec.start();
      return;
    }

    if (!mediaReady) return;

    if (recording) {
      stopMedia();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setNotice(uiString(languageCode, 'micRecordNoTranscribe'));
      };
      recorder.start();
      setRecording(true);
      setNotice(null);
    } catch {
      setNotice(uiString(languageCode, 'micUnavailableTooltip'));
    }
  }, [
    customLocale,
    languageCode,
    listening,
    mediaReady,
    onTranscript,
    recording,
    stopMedia,
  ]);

  useEffect(() => {
    if (!speakEnabled || !lastAssistantText || typeof window === 'undefined') return;
    const utter = new SpeechSynthesisUtterance(lastAssistantText.replace(/\*\*/g, ''));
    utter.lang = resolveSpeechLocale(languageCode, customLocale);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, [customLocale, languageCode, lastAssistantText, speakEnabled]);

  const micDisabled = mounted && !speechReady && !mediaReady;
  const active = listening || recording;

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        title={tooltip}
        disabled={micDisabled}
        aria-disabled={micDisabled}
        onClick={() => void toggleListen()}
        className={active ? 'border-red-300 text-red-600' : micDisabled ? 'opacity-60' : ''}
      >
        {active ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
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
      {notice && <span className="sr-only">{notice}</span>}
    </div>
  );
}