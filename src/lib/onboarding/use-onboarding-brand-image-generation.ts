'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { ChatMessage, OnboardingState } from './types';
import {
  assistantMessageAfterImageGeneration,
  shouldAddChatMessageAfterBrandImageApi,
  type GenerateImagesApiResponse,
} from './onboarding-image-generation';
import {
  activeBrandImageGenerationKind,
  brandImageGenerationStartedAt,
  BRAND_IMAGE_GENERATION_TIMEOUT_MS,
  BRAND_IMAGE_POLL_INTERVAL_MS,
  BRAND_IMAGE_POLL_MAX_FAILURES_WHILE_VISIBLE,
  clearBrandImageTransientsForKind,
} from './brand-image-generation';
import { brandImagePublicErrorCode } from './brand-image-public-error';
import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import { stateForBrandImageApiRequest } from './onboarding-brand-image-api-state';
import {
  clearBrandImageCursorJobStorage,
  persistBrandImageCursorJob,
  readBrandImageCursorJob,
} from './onboarding-brand-image-job-storage';
import { saveOnboardingProgress, type OnboardingScreen } from './onboarding-persist';
import { onboardingOptionsForPhase } from './onboarding-options';
import {
  shouldApplyOnboardingSession,
  type OnboardingSessionToken,
} from './onboarding-transient';
import { dispatchAiUsageRefresh } from '@/lib/ai/ai-usage-events';

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

type Params = {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>;
  messages: ChatMessage[];
  screen: OnboardingScreen;
  onboardingStateRef: React.MutableRefObject<OnboardingState>;
  onboardingSessionRef: React.MutableRefObject<OnboardingSessionToken>;
  setLoading: (v: boolean) => void;
  setQuickReplies: (labels: string[]) => void;
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
};

export function useOnboardingBrandImageGeneration({
  state,
  setState,
  messages,
  screen,
  onboardingStateRef,
  onboardingSessionRef,
  setLoading,
  setQuickReplies,
  setMessages,
}: Params) {
  const messagesRef = useRef(messages);
  const screenRef = useRef(screen);
  messagesRef.current = messages;
  screenRef.current = screen;

  const imageGenPollFailRef = useRef(0);
  const pendingStartTokenRef = useRef<string | null>(null);
  const pollTickRef = useRef<(() => void) | null>(null);

  const failBrandImageGeneration = useCallback(
    (kind: 'logo' | 'banner', code: AiImageErrorCode, session = onboardingSessionRef.current) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      clearBrandImageCursorJobStorage();
      const next: OnboardingState = {
        ...onboardingStateRef.current,
        pendingImageGeneration: undefined,
        brandImageCursorJob: undefined,
        brandImageGenerationStartedAt: undefined,
        imageGenerationFallback: false,
        imageGenerationError: {
          kind,
          code,
          publicCode: brandImagePublicErrorCode(code),
        },
      };
      setState(next);
      setQuickReplies(onboardingOptionsForPhase(next.phase, next).options);
      saveOnboardingProgress({
        state: next,
        messages: messagesRef.current,
        screen: screenRef.current,
      });
    },
    [onboardingSessionRef, onboardingStateRef, setQuickReplies, setState]
  );

  const finalizeBrandImageGeneration = useCallback(
    (
      kind: 'logo' | 'banner',
      data: GenerateImagesApiResponse,
      priorMessages: ChatMessage[],
      session = onboardingSessionRef.current
    ) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      const nextState =
        data.state ||
        ({
          ...onboardingStateRef.current,
          pendingImageGeneration: undefined,
          brandImageCursorJob: undefined,
        } satisfies OnboardingState);
      if (!nextState.brandImageCursorJob) {
        clearBrandImageCursorJobStorage();
      } else {
        persistBrandImageCursorJob(nextState.brandImageCursorJob);
      }
      const addMessage = shouldAddChatMessageAfterBrandImageApi(data);
      const withAssistant = addMessage
        ? [
            ...priorMessages,
            {
              id: uid(),
              role: 'assistant' as const,
              content: assistantMessageAfterImageGeneration(
                kind,
                data,
                onboardingStateRef.current.chatLanguage
              ),
              createdAt: Date.now(),
            },
          ]
        : priorMessages;
      setState(nextState);
      setMessages(withAssistant);
      setQuickReplies(
        nextState.imageGenerationError
          ? []
          : onboardingOptionsForPhase(nextState.phase, nextState).options
      );
      saveOnboardingProgress({
        state: nextState,
        messages: withAssistant,
        screen: screenRef.current,
      });
      dispatchAiUsageRefresh();
      return withAssistant;
    },
    [onboardingSessionRef, onboardingStateRef, setMessages, setQuickReplies, setState]
  );

  const parseGenerateImagesResponse = useCallback(
    async (res: Response): Promise<GenerateImagesApiResponse> => {
      const text = await res.text();
      const fail = (errorCode: AiImageErrorCode): GenerateImagesApiResponse => ({
        ok: false,
        status: 'failed',
        errorCode,
        publicErrorCode: brandImagePublicErrorCode(errorCode),
      });
      if (res.status === 504 || res.status === 408) {
        return fail('image_timeout');
      }
      if (res.status === 502 || res.status === 503) {
        return fail('image_provider_error');
      }
      if (res.status === 413) {
        return fail('image_provider_error');
      }
      try {
        return JSON.parse(text) as GenerateImagesApiResponse;
      } catch {
        return fail('image_provider_error');
      }
    },
    []
  );

  const handleBrandImageApiResponse = useCallback(
    (
      kind: 'logo' | 'banner',
      data: GenerateImagesApiResponse,
      session = onboardingSessionRef.current,
      priorMessages = messagesRef.current
    ) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      if (data.status === 'running') {
        imageGenPollFailRef.current = 0;
        if (data.state) {
          persistBrandImageCursorJob(data.state.brandImageCursorJob);
          setState(data.state);
          saveOnboardingProgress({
            state: data.state,
            messages: priorMessages,
            screen: screenRef.current,
          });
        }
        return;
      }
      if (!data.ok || data.status === 'failed') {
        finalizeBrandImageGeneration(kind, data, priorMessages, session);
        if (data.allowanceExceeded || data.errorCode === 'image_allowance_exceeded') {
          dispatchAiUsageRefresh();
        }
        return;
      }
      if (data.status === 'done') {
        imageGenPollFailRef.current = 0;
        return finalizeBrandImageGeneration(kind, data, priorMessages, session);
      }
      console.warn('[onboarding] unexpected generate-images response', data);
      failBrandImageGeneration(kind, 'image_provider_error', session);
    },
    [
      failBrandImageGeneration,
      finalizeBrandImageGeneration,
      onboardingSessionRef,
      setState,
    ]
  );

  const handleBrandImageApiResponseRef = useRef(handleBrandImageApiResponse);
  handleBrandImageApiResponseRef.current = handleBrandImageApiResponse;
  const failBrandImageGenerationRef = useRef(failBrandImageGeneration);
  failBrandImageGenerationRef.current = failBrandImageGeneration;
  const parseGenerateImagesResponseRef = useRef(parseGenerateImagesResponse);
  parseGenerateImagesResponseRef.current = parseGenerateImagesResponse;

  useEffect(() => {
    const stored = readBrandImageCursorJob();
    if (
      stored &&
      !onboardingStateRef.current.brandImageCursorJob &&
      !onboardingStateRef.current.imageGenerationError &&
      !onboardingStateRef.current.pendingImageGeneration
    ) {
      setState((prev) => ({
        ...prev,
        brandImageCursorJob: stored,
        brandImageGenerationStartedAt: stored.startedAt,
      }));
    }
    // once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeBrandImageGenerationKind(state)) return;
    const kind = activeBrandImageGenerationKind(state);
    if (!kind) return;
    const started = brandImageGenerationStartedAt(state) ?? Date.now();
    const session = onboardingSessionRef.current;
    const remaining = BRAND_IMAGE_GENERATION_TIMEOUT_MS - (Date.now() - started);
    const id = window.setTimeout(
      () => failBrandImageGenerationRef.current(kind, 'image_timeout', session),
      Math.max(0, remaining)
    );
    return () => window.clearTimeout(id);
  }, [
    state.brandImageCursorJob?.runId,
    state.pendingImageGeneration,
    state.imageGenerationError,
    state.brandImageGenerationStartedAt,
  ]);

  useEffect(() => {
    const pending = state.pendingImageGeneration;
    if (!pending || state.brandImageCursorJob) {
      pendingStartTokenRef.current = null;
      return;
    }

    const token = `${pending}:${Date.now()}`;
    pendingStartTokenRef.current = token;
    const session = onboardingSessionRef.current;
    imageGenPollFailRef.current = 0;

    (async () => {
      setLoading(true);
      try {
        const usageRes = await fetch('/api/ai/usage', { credentials: 'include' });
        const usage = (await usageRes.json()) as {
          monthlyUsed?: number;
          monthlyLimit?: number;
          creditBalance?: number;
        };
        const monthlyRemaining = (usage.monthlyLimit ?? 10) - (usage.monthlyUsed ?? 0);
        const canGenerate = monthlyRemaining > 0 || (usage.creditBalance ?? 0) > 0;
        if (!canGenerate) {
          failBrandImageGenerationRef.current(pending, 'image_allowance_exceeded', session);
          dispatchAiUsageRefresh();
          return;
        }
        if (pendingStartTokenRef.current !== token) return;

        const res = await fetch('/api/onboarding/generate-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: pending,
            state: stateForBrandImageApiRequest(onboardingStateRef.current),
          }),
        });
        if (pendingStartTokenRef.current !== token) return;
        const data = await parseGenerateImagesResponseRef.current(res);
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (
          data.status !== 'failed' &&
          data.status !== 'done' &&
          data.status !== 'running' &&
          !res.ok
        ) {
          failBrandImageGenerationRef.current(pending, 'image_provider_error', session);
          return;
        }
        handleBrandImageApiResponseRef.current(pending, data, session);
      } catch (err) {
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (pendingStartTokenRef.current !== token) return;
        if (document.visibilityState === 'hidden') return;
        failBrandImageGenerationRef.current(pending, 'image_provider_error', session);
      } finally {
        if (
          pendingStartTokenRef.current === token &&
          shouldApplyOnboardingSession(session, onboardingSessionRef.current)
        ) {
          setLoading(false);
        }
      }
    })();
  }, [state.pendingImageGeneration, state.brandImageCursorJob?.agentId, onboardingSessionRef, onboardingStateRef, setLoading]);

  useEffect(() => {
    const job = state.brandImageCursorJob;
    if (!job) {
      imageGenPollFailRef.current = 0;
      pollTickRef.current = null;
      return;
    }
    persistBrandImageCursorJob(job);
    const session = onboardingSessionRef.current;
    let stopped = false;

    const tick = async () => {
      if (stopped || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
        return;
      }
      try {
        const res = await fetch('/api/onboarding/generate-images/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            state: stateForBrandImageApiRequest(onboardingStateRef.current),
          }),
        });
        if (stopped || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          return;
        }
        const data = await parseGenerateImagesResponseRef.current(res);
        if (data.status === 'failed' && data.ok === false) {
          imageGenPollFailRef.current = 0;
          handleBrandImageApiResponseRef.current(job.kind, data, session);
          return;
        }
        if (data.status === 'running' || (!res.ok && data.status !== 'failed')) {
          imageGenPollFailRef.current =
            document.visibilityState === 'visible'
              ? imageGenPollFailRef.current + 1
              : imageGenPollFailRef.current;
          if (
            document.visibilityState === 'visible' &&
            imageGenPollFailRef.current >= BRAND_IMAGE_POLL_MAX_FAILURES_WHILE_VISIBLE
          ) {
            failBrandImageGenerationRef.current(job.kind, 'image_provider_error', session);
          }
          if (data.status === 'running' && data.state) {
            setState(data.state);
          }
          return;
        }
        imageGenPollFailRef.current = 0;
        handleBrandImageApiResponseRef.current(job.kind, data, session);
      } catch {
        if (stopped || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          return;
        }
        if (document.visibilityState === 'hidden') return;
        imageGenPollFailRef.current += 1;
        if (imageGenPollFailRef.current >= BRAND_IMAGE_POLL_MAX_FAILURES_WHILE_VISIBLE) {
          failBrandImageGenerationRef.current(job.kind, 'image_provider_error', session);
        }
      }
    };

    pollTickRef.current = () => void tick();
    void tick();
    const id = window.setInterval(() => void tick(), BRAND_IMAGE_POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        imageGenPollFailRef.current = 0;
        void tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopped = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
      pollTickRef.current = null;
    };
  }, [
    state.brandImageCursorJob?.agentId,
    state.brandImageCursorJob?.runId,
    onboardingSessionRef,
    onboardingStateRef,
    setState,
  ]);

  const regenerateBrandImages = useCallback((kind: 'logo' | 'banner') => {
    if (onboardingStateRef.current.brandImageCursorJob) return;
    setState((prev) => {
      const cleared = clearBrandImageTransientsForKind(prev, kind);
      return {
        ...cleared,
        ...(kind === 'logo'
          ? { generatedLogoCandidates: undefined, brandingStep: 'logo_pick' as const }
          : { generatedBannerCandidates: undefined, brandingStep: 'banner_pick' as const }),
        pendingImageGeneration: kind,
        brandImageGenerationStartedAt: Date.now(),
      };
    });
  }, [onboardingStateRef, setState]);

  const resetBrandImageClient = useCallback(() => {
    pendingStartTokenRef.current = null;
    imageGenPollFailRef.current = 0;
    clearBrandImageCursorJobStorage();
  }, []);

  return {
    regenerateBrandImages,
    resetBrandImageClient,
    failBrandImageGeneration,
  };
}