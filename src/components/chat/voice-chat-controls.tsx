'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { resolveSpeechLocale } from '@/lib/i18n/onboarding-languages';
import { Button } from '@/components/ui/button';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { cn } from '@/lib/utils';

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

/**
 * Voice controls for onboarding/owner chat.
 * Always renders a visible mic button (never hidden behind SSR or feature checks).
 * Web Speech is re-detected after mount because Next.js SSR leaves `window` undefined
 * on the initial useState pass — without re-check, Chrome would stay "unsupported".
 */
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
  unavailableHint?: string;
}) {
  const [speechReady, setSpeechReady] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const recRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const redetect = useCallback(() => {
    setSpeechReady(Boolean(getRecognition()));
    setMediaReady(canUseMediaRecorder());
  }, []);

  useEffect(() => {
    redetect();
    if (typeof document === 'undefined') return;
    const onVis = () => redetect();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [redetect]);

  const tooltip =
    speechReady
      ? listening
        ? 'Stop listening'
        : 'Speak your answer'
      : mediaReady
        ? recording
          ? 'Stop recording'
          : unavailableHint ||
            `${uiString(languageCode, 'micUnavailableTooltip')} (record only — no auto-transcribe)`
        : unavailableHint || uiString(languageCode, 'micUnavailableTooltip');

  const stopMedia = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setRecording(false);
  }, []);

  const toggleListen = useCallback(async () => {
    redetect();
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
      try {
        rec.start();
      } catch {
        setListening(false);
        setNotice(uiString(languageCode, 'micUnavailableTooltip'));
      }
      return;
    }

    if (canUseMediaRecorder()) {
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
      return;
    }

    setNotice(unavailableHint || uiString(languageCode, 'micUnavailableTooltip'));
  }, [
    customLocale,
    languageCode,
    listening,
    onTranscript,
    recording,
    redetect,
    stopMedia,
    unavailableHint,
  ]);

  useEffect(() => {
    if (!speakEnabled || !lastAssistantText || typeof window === 'undefined') return;
    const utter = new SpeechSynthesisUtterance(lastAssistantText.replace(/\*\*/g, ''));
    utter.lang = resolveSpeechLocale(languageCode, customLocale);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, [customLocale, languageCode, lastAssistantText, speakEnabled]);

  const active = listening || recording;
  const micActionable = speechReady || mediaReady;

  return (
    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1" data-voice-chat-controls="">
      <Button
        type="button"
        variant="outline"
        size="sm"
        title={tooltip}
        aria-label={speechReady ? 'Speak your answer' : 'Microphone'}
        data-testid="onboarding-voice-mic"
        onClick={() => void toggleListen()}
        className={cn(
          'h-11 w-11 shrink-0 p-0',
          active && 'border-red-300 text-red-600',
          !micActionable && 'opacity-80'
        )}
      >
        {active ? <MicOff className="h-4 w-4" aria-hidden /> : <Mic className="h-4 w-4" aria-hidden />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-11 w-11 shrink-0 p-0"
        title="Read replies aloud"
        aria-label="Read replies aloud"
        onClick={() => onSpeakEnabledChange(!speakEnabled)}
      >
        {speakEnabled ? (
          <Volume2 className="h-4 w-4" aria-hidden />
        ) : (
          <VolumeX className="h-4 w-4" aria-hidden />
        )}
      </Button>
      {notice && (
        <span className="absolute -top-8 right-0 max-w-[12rem] truncate text-[10px] text-gray-500 sm:static sm:max-w-none sm:text-xs">
          {notice}
        </span>
      )}
    </div>
  );
}