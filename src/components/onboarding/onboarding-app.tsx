'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Rocket, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  emptyOnboardingState,
  type ChatMessage,
  type OnboardingState,
} from '@/lib/onboarding/types';
import { cn } from '@/lib/utils';
import type { StoreLayoutId } from '@/lib/site-config';
import { auth } from '@/lib/api';
import {
  loadOnboardingProgress,
  saveOnboardingProgress,
  type OnboardingScreen,
} from '@/lib/onboarding/onboarding-persist';
import {
  buildFreshOnboardingBootstrap,
  clearOnboardingClientStorage,
} from '@/lib/onboarding/onboarding-reset';
import {
  clearTransientOnboardingState,
  initialOnboardingSessionToken,
  nextOnboardingSessionToken,
  shouldApplyOnboardingSession,
} from '@/lib/onboarding/onboarding-transient';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { VoiceChatControls } from '@/components/chat/voice-chat-controls';
import {
  languageQuickReplyLabels,
  seedOpeningMessages,
} from '@/lib/onboarding/opening-turn';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { BuilderChatComposer } from '@/components/chat/builder-chat-composer';
import { AiUsageRingLive } from '@/components/ai/ai-usage-ring';
import { dispatchAiUsageRefresh } from '@/lib/ai/ai-usage-events';
import { userMessageDisplayText } from '@/lib/onboarding/onboarding-user-message';
import {
  assistantMessageAfterImageGeneration,
  shouldAddChatMessageAfterBrandImageApi,
  type GenerateImagesApiResponse,
} from '@/lib/onboarding/onboarding-image-generation';
import {
  activeBrandImageGenerationKind,
  brandImageGenerationInFlight,
  brandImageGenerationStartedAt,
  BRAND_IMAGE_GENERATION_TIMEOUT_MS,
  shouldShowBrandImageGenerationError,
} from '@/lib/onboarding/brand-image-generation';
import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import { resolveOnboardingScreenAfterTurn } from '@/lib/onboarding/onboarding-screen-after-turn';
import { OnboardingOptionalExtrasPanel } from '@/components/onboarding/onboarding-optional-extras-panel';
import { OnboardingImageGenerationError } from '@/components/onboarding/onboarding-image-generation-error';
import { ChatQuickOptions } from '@/components/chat/chat-quick-options';
import {
  normalizeOnboardingQuickReply,
  onboardingOptionsForPhase,
} from '@/lib/onboarding/onboarding-options';
import { REGEN_LOGO_TOKEN } from '@/lib/onboarding/onboarding-logo-generation-turn';
import { onboardingInputPlaceholder } from '@/lib/onboarding/onboarding-input-placeholder';
import {
  mergeOnboardingStates,
  sanitizeOnboardingMessagesForServer,
  sanitizeOnboardingState,
} from '@/lib/onboarding/sanitize-draft';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { ensureLanguageFirst, mustChooseLanguageFirst } from '@/lib/onboarding/language-gate';
import { normalizeOnboardingMessages } from '@/lib/onboarding/onboarding-chat-sanitize';
import { canonicalizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import { OnboardingBrandImagePicker } from '@/components/onboarding/onboarding-brand-image-picker';
import { OnboardingBrandImageProgress } from '@/components/onboarding/onboarding-brand-image-progress';
import { SiteResetControl } from '@/components/onboarding/site-reset-control';
import { OnboardingProgressHeader } from '@/components/onboarding/onboarding-progress-header';
import { OnboardingChatMessageList } from '@/components/onboarding/onboarding-chat-message-list';
import { OnboardingColorPicker } from '@/components/onboarding/onboarding-color-picker';
import { OnboardingLayoutPicker } from '@/components/onboarding/onboarding-layout-picker';
import {
  BrandColorsConfirmationBar,
  LayoutConfirmationBar,
} from '@/components/onboarding/onboarding-design-confirmation-bar';
import {
  BRAND_COLORS_CONTINUE,
  BRAND_COLORS_UNDO,
  isBrandColorProtocolMessage,
  LAYOUT_CONTINUE,
  LAYOUT_UNDO,
  shouldShowBrandColorsUi,
} from '@/lib/onboarding/brand-colors-protocol';
import { OnboardingReviewPanel } from '@/components/onboarding/onboarding-review-panel';
import { OnboardingAnswerReviewPanel } from '@/components/onboarding/onboarding-answer-review-panel';
import { OnboardingSidebarPreview } from '@/components/onboarding/onboarding-sidebar-preview';
import { useOnboardingChatScroll } from '@/lib/onboarding/use-onboarding-chat-scroll';
import { onboardingLaunchRequestPlan } from '@/lib/onboarding/onboarding-launch-client';
import {
  applyImageUploadToState,
  imageUploadChatLabel,
  resolveOnboardingImageUploadKind,
  type OnboardingImageUploadKind,
} from '@/lib/onboarding/onboarding-image-upload-turn';
import {
  isDataImageUrl,
  stashOnboardingImageAttachment,
} from '@/lib/onboarding/onboarding-image-attachments';
import { onboardingMessagesForScriptedApi } from '@/lib/onboarding/onboarding-chat-image-sanitize';
import { hydrateOnboardingBrandImagesFromLocal } from '@/lib/onboarding/onboarding-brand-image-hydrate';
import { mergeOnboardingBrandImagesIntoState } from '@/lib/onboarding/onboarding-brand-image-merge';
import { resolveOnboardingStateForLaunch } from '@/lib/onboarding/onboarding-launch-state';
import {
  OWNER_ACCOUNT_LAUNCH_REVIEW_FOCUS,
  type ReviewFocusTarget,
} from '@/lib/onboarding/onboarding-review-focus';
import { onboardingStateAfterRegistrationCheck } from '@/lib/onboarding/onboarding-registration-client';

type Screen = OnboardingScreen;

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function progressDemoActive(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('demo') === 'progress';
}

function restoredProgress() {
  if (progressDemoActive()) return null;
  return loadOnboardingProgress();
}

function bootstrapFromLocal() {
  const initial = restoredProgress();
  if (!initial?.state) {
    return {
      screen: 'chat' as Screen,
      messages: seedOpeningMessages(),
      state: emptyOnboardingState(),
      quickReplies: languageQuickReplyLabels(),
    };
  }
  const merged = hydrateOnboardingBrandImagesFromLocal({
    ...emptyOnboardingState(),
    ...initial.state,
    products: initial.state.products || [],
  });
  const gated = ensureLanguageFirst(merged, initial.messages || []);
  const messages = normalizeOnboardingMessages(gated.messages, {
    chatLanguage: merged.chatLanguage,
    phase: merged.phase,
  });
  return {
    screen: (initial.screen && initial.screen !== 'progress' ? initial.screen : 'chat') as Screen,
    messages,
    state: gated.state,
    quickReplies: gated.quickReplies ?? (initial.messages?.length ? [] : languageQuickReplyLabels()),
  };
}

export function OnboardingApp() {
  const [clientReady, setClientReady] = useState(false);
  const [screen, setScreen] = useState<Screen>(() =>
    progressDemoActive() ? 'progress' : 'chat'
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() => seedOpeningMessages());
  const [state, setState] = useState<OnboardingState>(() => emptyOnboardingState());
  const [launchErrorCode, setLaunchErrorCode] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [quickReplies, setQuickReplies] = useState<string[]>(() => languageQuickReplyLabels());
  const [passwordDraft, setPasswordDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [progressSteps, setProgressSteps] = useState<
    { label: string; state: string; detail?: string }[]
  >(() =>
    progressDemoActive()
      ? [
          { label: 'Backend setup', state: 'done' },
          { label: 'Commit site config', state: 'done' },
          { label: 'Vercel deploy', state: 'running' },
        ]
      : []
  );
  const [error, setError] = useState<string | null>(null);
  const [speakEnabled, setSpeakEnabled] = useState(false);
  const [lastAssistantText, setLastAssistantText] = useState<string>();
  const [expectedVersion, setExpectedVersion] = useState<number | null>(() =>
    progressDemoActive() ? 1234567890 : null
  );
  const [siteLaunched, setSiteLaunched] = useState(false);
  const { scrollRef: messagesScrollRef, onMessagesScroll } = useOnboardingChatScroll(messages);
  const hydratedServer = useRef(false);
  const logoFileRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);
  const onboardingStateRef = useRef(state);
  onboardingStateRef.current = state;
  const sendChatInFlight = useRef(false);
  const chatAbortRef = useRef<AbortController | null>(null);
  const imageGenAbortRef = useRef<AbortController | null>(null);
  const regenerateImageAbortRef = useRef<AbortController | null>(null);
  const onboardingSessionRef = useRef(initialOnboardingSessionToken());
  const imageGenPollFailRef = useRef(0);
  const [previewColours, setPreviewColours] = useState<{ primary: string; accent: string } | null>(
    null
  );
  const [previewLayout, setPreviewLayout] = useState<StoreLayoutId | null>(null);
  const [previewHeaderVariant, setPreviewHeaderVariant] = useState<
    import('@/lib/site-config').HeaderVariantId | null
  >(null);
  const [previewFooterVariant, setPreviewFooterVariant] = useState<
    import('@/lib/site-config').FooterVariantId | null
  >(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewSavedFlash, setReviewSavedFlash] = useState(false);
  const [reviewFocus, setReviewFocus] = useState<ReviewFocusTarget | null>(null);

  const handleColourPreview = useCallback((primary: string, accent: string) => {
    setPreviewColours((prev) =>
      prev?.primary === primary && prev?.accent === accent ? prev : { primary, accent }
    );
  }, []);

  const handleLayoutLivePreview = useCallback(
    (payload: {
      layout: StoreLayoutId;
      headerVariant: import('@/lib/site-config').HeaderVariantId;
      footerVariant: import('@/lib/site-config').FooterVariantId;
    }) => {
      setPreviewLayout((prev) => (prev === payload.layout ? prev : payload.layout));
      setPreviewHeaderVariant(payload.headerVariant);
      setPreviewFooterVariant(payload.footerVariant);
    },
    []
  );

  const persistReviewDraft = useCallback(
    async (draftState: OnboardingState, screen: OnboardingScreen = 'review') => {
      saveOnboardingProgress({ state: draftState, messages, screen });
      const tokens = auth.getTokens();
      const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
      if (companyId) headers['X-Company-Id'] = companyId;
      await fetch('/api/onboarding/progress', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          state: sanitizeOnboardingState(draftState),
          messages: sanitizeOnboardingMessagesForServer(messages),
          screen,
        }),
      });
    },
    [messages]
  );

  const saveReviewProgress = useCallback(async () => {
    setReviewSaving(true);
    const draftState = onboardingStateRef.current;
    try {
      await persistReviewDraft(draftState, 'review');
      setReviewSavedFlash(true);
      window.setTimeout(() => setReviewSavedFlash(false), 2500);
    } finally {
      setReviewSaving(false);
    }
  }, [persistReviewDraft]);

  const chatLang =
    state.chatLanguage && state.chatLanguage !== 'other' ? state.chatLanguage : 'en';

  const phaseOptions = useMemo(
    () => onboardingOptionsForPhase(state.phase, state),
    [state]
  );
  const composerPlaceholder = useMemo(
    () => onboardingInputPlaceholder(state),
    [state]
  );

  const brandImageBusy = useMemo(() => brandImageGenerationInFlight(state), [state]);

  const brandImageStartedAt = useMemo(
    () => brandImageGenerationStartedAt(state),
    [state]
  );

  const brandImageErrorVisible = useMemo(
    () => shouldShowBrandImageGenerationError(state),
    [state]
  );

  const visibleOptions = useMemo(() => {
    if (brandImageErrorVisible) return [];
    if (brandImageBusy) return [];
    const labels =
      quickReplies.length > 0 ? quickReplies : phaseOptions.options;
    return labels.map((label) => ({ label }));
  }, [brandImageBusy, brandImageErrorVisible, phaseOptions.options, quickReplies]);

  const abortOnboardingInFlightUi = useCallback(() => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    imageGenAbortRef.current?.abort();
    imageGenAbortRef.current = null;
    regenerateImageAbortRef.current?.abort();
    regenerateImageAbortRef.current = null;
    imageGenPollFailRef.current = 0;
    sendChatInFlight.current = false;
    setLoading(false);
  }, []);

  const invalidateOnboardingSession = useCallback(() => {
    onboardingSessionRef.current = nextOnboardingSessionToken(onboardingSessionRef.current);
    return onboardingSessionRef.current;
  }, []);

  const hardResetOnboardingSession = useCallback(() => {
    invalidateOnboardingSession();
    abortOnboardingInFlightUi();
  }, [abortOnboardingInFlightUi, invalidateOnboardingSession]);

  const failBrandImageGeneration = useCallback(
    (kind: 'logo' | 'banner', code: AiImageErrorCode, session = onboardingSessionRef.current) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      imageGenAbortRef.current?.abort();
      imageGenAbortRef.current = null;
      const next: OnboardingState = {
        ...onboardingStateRef.current,
        pendingImageGeneration: undefined,
        brandImageCursorJob: undefined,
        brandImageGenerationStartedAt: undefined,
        imageGenerationFallback: false,
        imageGenerationError: { kind, code },
      };
      setState(next);
      setQuickReplies(onboardingOptionsForPhase(next.phase, next).options);
      saveOnboardingProgress({ state: next, messages, screen });
    },
    [messages, screen]
  );

  const updateState = useCallback(
    (next: OnboardingState) => {
      setState(next);
      saveOnboardingProgress({ state: next, messages, screen });
    },
    [messages, screen]
  );

  const goToScreen = useCallback(
    (next: Screen) => {
      setScreen(next);
      saveOnboardingProgress({ state, messages, screen: next });
    },
    [messages, state]
  );

  const startOver = useCallback(async () => {
    if (!window.confirm(uiString(chatLang, 'startOverConfirm'))) return;
    hardResetOnboardingSession();
    clearOnboardingClientStorage();
    try {
      await fetch('/api/onboarding/progress', { method: 'DELETE', credentials: 'include' });
    } catch {
      // local reset still proceeds
    }
    const fresh = buildFreshOnboardingBootstrap();
    setState(fresh.state);
    setMessages(fresh.messages);
    setScreen(fresh.screen);
    setQuickReplies(fresh.quickReplies);
    setInput('');
    setPasswordDraft('');
    setError(null);
    setLaunchErrorCode(null);
    setLastAssistantText(fresh.messages[0]?.content);
    saveOnboardingProgress({
      state: fresh.state,
      messages: fresh.messages,
      screen: fresh.screen,
    });
  }, [chatLang, hardResetOnboardingSession]);

  const postChatTurn = useCallback(
    async (
      apiMessages: ChatMessage[],
      nextState: OnboardingState,
      displayMessages?: ChatMessage[]
    ) => {
      const uiMessages = displayMessages ?? apiMessages;
      const session = onboardingSessionRef.current;
      const controller = new AbortController();
      chatAbortRef.current = controller;
      setLoading(true);
      try {
        const res = await fetch('/api/onboarding/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, state: nextState }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (!res.ok) throw new Error(data.error || 'Chat failed');
        const assistantMsg: ChatMessage = {
          id: uid(),
          role: 'assistant',
          content: data.assistantMessage,
          createdAt: Date.now(),
          embedPricingPlans: data.embedPricingPlans,
          pricingPlans: data.pricingPlans,
          pricingPlansLead: data.pricingPlansLead,
        };
        const withAssistant = [...uiMessages, assistantMsg];
        const lastScriptedUser = [...apiMessages].reverse().find((m) => m.role === 'user');
        const userOutbound = lastScriptedUser?.content ?? '';
        let nextOnboardingState = mergeOnboardingBrandImagesIntoState(
          data.state as OnboardingState,
          nextState
        );
        if (mustChooseLanguageFirst(nextOnboardingState)) {
          nextOnboardingState = clearTransientOnboardingState(nextOnboardingState);
        }
        const nextScreen = resolveOnboardingScreenAfterTurn({
          currentScreen: screen,
          previousPhase: state.phase,
          nextPhase: nextOnboardingState.phase,
          userOutbound,
        }) as Screen;
        setState(nextOnboardingState);
        setMessages(withAssistant);
        const nextOpts = onboardingOptionsForPhase(nextOnboardingState.phase, nextOnboardingState);
        setQuickReplies(
          Array.isArray(data.quickReplies) ? data.quickReplies : nextOpts.options
        );
        setLastAssistantText(data.assistantMessage);
        setScreen(nextScreen);
        saveOnboardingProgress({
          state: nextOnboardingState,
          messages: withAssistant,
          screen: nextScreen,
        });
        dispatchAiUsageRefresh();
      } catch (err) {
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Chat failed');
      } finally {
        if (chatAbortRef.current === controller) chatAbortRef.current = null;
        if (shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          setLoading(false);
        }
      }
    },
    [screen, state.phase]
  );

  const submitOptionalExtras = useCallback(
    (nextState: OnboardingState, outboundToken: string) => {
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content: uiString(chatLang, 'optionalExtrasContinue'),
        createdAt: Date.now(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      void postChatTurn(
        nextMessages.map((m) =>
          m.id === userMsg.id ? { ...m, content: outboundToken } : m
        ),
        nextState,
        nextMessages
      );
    },
    [chatLang, messages, postChatTurn]
  );

  const openBrandImageFilePicker = useCallback((kind: 'logo' | 'banner') => {
    setInput('');
    if (kind === 'banner') {
      bannerFileRef.current?.click();
    } else {
      logoFileRef.current?.click();
    }
  }, []);

  const sendOnboardingImageUpload = useCallback(
    async (dataUrl: string, kind: OnboardingImageUploadKind) => {
      if (!dataUrl || loading || sendChatInFlight.current) return;
      if (state.phase === 'account_password') return;
      const attachmentId = stashOnboardingImageAttachment(dataUrl, kind);
      const nextState = applyImageUploadToState(state, kind, dataUrl);
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content: imageUploadChatLabel(chatLang, kind),
        createdAt: Date.now(),
        imageAttachmentId: attachmentId,
        imageAttachmentKind: kind,
      };
      const nextMessages = [...messages, userMsg];
      setState(nextState);
      setMessages(nextMessages);
      saveOnboardingProgress({ state: nextState, messages: nextMessages, screen });
      setError(null);
      sendChatInFlight.current = true;
      try {
        await postChatTurn(
          onboardingMessagesForScriptedApi(nextMessages),
          nextState,
          nextMessages
        );
      } finally {
        sendChatInFlight.current = false;
      }
    },
    [chatLang, loading, messages, postChatTurn, screen, state]
  );

  const sendChat = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading || sendChatInFlight.current) return;
      if (isDataImageUrl(trimmed)) {
        const kind = resolveOnboardingImageUploadKind(state, trimmed);
        if (kind) {
          await sendOnboardingImageUpload(trimmed, kind);
          return;
        }
      }
      if (state.phase === 'account_password') {
        setError(uiString(chatLang, 'accountPasswordPrompt'));
        return;
      }
      if (isBrandColorProtocolMessage(trimmed) && state.phase !== 'brand_colors') {
        return;
      }
      if (/go to review/i.test(trimmed)) {
        goToScreen(state.answerReview?.completed ? 'review' : 'answer_review');
        return;
      }
      const normalized = normalizeOnboardingQuickReply(trimmed, state.phase, state.chatLanguage);
      const outbound = normalized !== '' ? normalized : trimmed;
      if (!outbound) return;
      setError(null);
      sendChatInFlight.current = true;
      const displayContent = userMessageDisplayText(trimmed, state.phase, state.chatLanguage);
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content: displayContent,
        createdAt: Date.now(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      setInput('');
      try {
        const checked = await onboardingStateAfterRegistrationCheck(
          state,
          outbound,
          onboardingSessionRef.current
        );
        if (checked.block === 'invalid_format') {
          setMessages(messages);
          setError(
            state.phase === 'contact' && state.contactCollectField === 'phone'
              ? uiString(chatLang, 'contactPhoneInvalid')
              : uiString(chatLang, 'ownerEmailInvalid')
          );
          return;
        }
        if (checked.block) {
          setMessages(messages);
          setError(checked.block);
          return;
        }
        const chatState = checked.state;
        setState(chatState);
        saveOnboardingProgress({ state: chatState, messages: nextMessages, screen });
        const scriptedMessages = nextMessages.map((m) =>
          m.id === userMsg.id ? { ...m, content: outbound } : m
        );
        await postChatTurn(
          onboardingMessagesForScriptedApi(scriptedMessages),
          chatState,
          nextMessages
        );
      } finally {
        sendChatInFlight.current = false;
      }
    },
    [chatLang, goToScreen, loading, messages, postChatTurn, sendOnboardingImageUpload, state, screen]
  );

  const submitPassword = useCallback(async () => {
    const pw = passwordDraft.trim();
    if (!pw || pw.length < 8 || loading) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    setError(null);
    const userMsg: ChatMessage = {
      id: uid(),
      role: 'user',
      content: uiString(chatLang, 'passwordSaved'),
      createdAt: Date.now(),
    };
    const nextMessages = [...messages, userMsg];
    const nextState = resolvePhaseFromAnswers({
      ...state,
      password: pw,
      phase: 'account_password',
    });
    setMessages(nextMessages);
    setPasswordDraft('');
    saveOnboardingProgress({ state: nextState, messages: nextMessages, screen });
    await postChatTurn(nextMessages, nextState);
  }, [chatLang, loading, messages, passwordDraft, postChatTurn, screen, state]);

  useEffect(() => {
    if (!clientReady) {
      if (!progressDemoActive()) {
        const boot = bootstrapFromLocal();
        setScreen(boot.screen);
        setMessages(boot.messages);
        setState(boot.state);
        setQuickReplies(boot.quickReplies);
      }
      setClientReady(true);
    }
  }, [clientReady]);

  useEffect(() => {
    if (!clientReady || progressDemoActive() || hydratedServer.current) return;
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('e2e') === '1') {
      hydratedServer.current = true;
      return;
    }
    hydratedServer.current = true;
    (async () => {
      try {
        const tokens = auth.getTokens();
        const companyId = localStorage.getItem('company_id');
        const headers: Record<string, string> = {};
        if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
        if (companyId) headers['X-Company-Id'] = companyId;
        const res = await fetch('/api/onboarding/progress', { headers });
        const data = await res.json();
        if (data.configured) {
          setSiteLaunched(true);
          return;
        }
        if (!data.draft?.state) return;
        const merged = resolvePhaseFromAnswers(
          mergeOnboardingStates(state, data.draft.state)
        );
        const draftMessages = data.draft.messages?.length ? data.draft.messages : messages;
        const gated = ensureLanguageFirst(merged, draftMessages);
        setState(gated.state);
        setMessages(
          normalizeOnboardingMessages(gated.messages, {
            chatLanguage: gated.state.chatLanguage,
            phase: gated.state.phase,
          })
        );
        if (gated.quickReplies) setQuickReplies(gated.quickReplies);
        if (data.draft.screen && !mustChooseLanguageFirst(gated.state)) {
          setScreen(data.draft.screen);
        }
        saveOnboardingProgress({
          state: gated.state,
          messages: gated.messages,
          screen: data.draft.screen || screen,
        });
      } catch {
        // local progress only
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  useEffect(() => {
    if (progressDemoActive()) return;
    const handle = window.setTimeout(() => {
      const tokens = auth.getTokens();
      const companyId = localStorage.getItem('company_id');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
      if (companyId) headers['X-Company-Id'] = companyId;
      void fetch('/api/onboarding/progress', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          state: sanitizeOnboardingState(state),
          messages: sanitizeOnboardingMessagesForServer(messages),
          screen,
        }),
      }).then(async (res) => {
        if (res.ok) return;
        const data = (await res.json().catch(() => null)) as {
          code?: string;
          error?: string;
        } | null;
        console.warn('[onboarding] progress sync failed', data?.code || res.status, data?.error);
      });
    }, 1200);
    return () => window.clearTimeout(handle);
  }, [messages, screen, state]);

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
      saveOnboardingProgress({ state: nextState, messages: withAssistant, screen });
      dispatchAiUsageRefresh();
    },
    [screen]
  );

  const handleBrandImageApiResponse = useCallback(
    (kind: 'logo' | 'banner', data: GenerateImagesApiResponse, session = onboardingSessionRef.current) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      if (data.status === 'running') {
        imageGenPollFailRef.current = 0;
        if (data.state) {
          setError(null);
          setState(data.state);
          saveOnboardingProgress({ state: data.state, messages, screen });
        }
        return;
      }
      if (!data.ok || data.status === 'failed') {
        setError(null);
        finalizeBrandImageGeneration(kind, data, messages, session);
        if (data.allowanceExceeded || data.errorCode === 'image_allowance_exceeded') {
          dispatchAiUsageRefresh();
        }
        return;
      }
      if (data.status === 'done') {
        imageGenPollFailRef.current = 0;
        setError(null);
        finalizeBrandImageGeneration(kind, data, messages, session);
        return;
      }
      console.warn('[onboarding] unexpected generate-images response', data);
      failBrandImageGeneration(kind, 'image_provider_error', session);
    },
    [failBrandImageGeneration, finalizeBrandImageGeneration, messages, screen]
  );

  const parseGenerateImagesResponse = useCallback(
    async (res: Response): Promise<GenerateImagesApiResponse> => {
      const text = await res.text();
      try {
        return JSON.parse(text) as GenerateImagesApiResponse;
      } catch {
        return { ok: false, status: 'failed', errorCode: 'image_provider_error' };
      }
    },
    []
  );

  useEffect(() => {
    if (!brandImageBusy) return;
    const kind = activeBrandImageGenerationKind(state);
    if (!kind) return;
    const started = brandImageGenerationStartedAt(state) ?? Date.now();
    const session = onboardingSessionRef.current;
    const remaining = BRAND_IMAGE_GENERATION_TIMEOUT_MS - (Date.now() - started);
    const id = window.setTimeout(
      () => failBrandImageGeneration(kind, 'image_timeout', session),
      Math.max(0, remaining)
    );
    return () => window.clearTimeout(id);
  }, [
    brandImageBusy,
    brandImageStartedAt,
    failBrandImageGeneration,
    state.brandImageCursorJob?.runId,
    state.pendingImageGeneration,
  ]);

  useEffect(() => {
    const pending = state.pendingImageGeneration;
    if (!pending || state.brandImageCursorJob) return;

    const session = onboardingSessionRef.current;
    const controller = new AbortController();
    imageGenAbortRef.current = controller;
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
        const monthlyRemaining =
          (usage.monthlyLimit ?? 10) - (usage.monthlyUsed ?? 0);
        const canGenerate =
          monthlyRemaining > 0 || (usage.creditBalance ?? 0) > 0;
        if (!canGenerate) {
          failBrandImageGeneration(pending, 'image_allowance_exceeded', session);
          dispatchAiUsageRefresh();
          return;
        }
        const res = await fetch('/api/onboarding/generate-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: pending, state: onboardingStateRef.current }),
          signal: controller.signal,
        });
        const data = await parseGenerateImagesResponse(res);
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (!res.ok && data.ok !== false && data.ok !== true) {
          failBrandImageGeneration(pending, 'image_provider_error', session);
          return;
        }
        handleBrandImageApiResponse(pending, data, session);
      } catch (err) {
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        failBrandImageGeneration(pending, 'image_provider_error', session);
      } finally {
        if (imageGenAbortRef.current === controller) imageGenAbortRef.current = null;
        if (shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          setLoading(false);
        }
      }
    })();
    return () => {
      controller.abort();
    };
  }, [
    state.pendingImageGeneration,
    state.brandImageCursorJob?.agentId,
    handleBrandImageApiResponse,
    failBrandImageGeneration,
    parseGenerateImagesResponse,
  ]);

  useEffect(() => {
    const job = state.brandImageCursorJob;
    if (!job) {
      imageGenPollFailRef.current = 0;
      return;
    }
    const session = onboardingSessionRef.current;
    let cancelled = false;
    const tick = async () => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      try {
        const res = await fetch('/api/onboarding/generate-images/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: onboardingStateRef.current }),
        });
        const data = await parseGenerateImagesResponse(res);
        if (cancelled || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          return;
        }
        if (!res.ok && data.status !== 'failed') {
          imageGenPollFailRef.current += 1;
          if (imageGenPollFailRef.current >= 5) {
            failBrandImageGeneration(job.kind, 'image_provider_error', session);
          }
          return;
        }
        if (data.status === 'running') {
          imageGenPollFailRef.current = 0;
          if (data.state) setState(data.state);
          return;
        }
        handleBrandImageApiResponse(job.kind, data, session);
      } catch {
        if (cancelled || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          return;
        }
        imageGenPollFailRef.current += 1;
        if (imageGenPollFailRef.current >= 5) {
          failBrandImageGeneration(job.kind, 'image_provider_error', session);
        }
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [
    state.brandImageCursorJob?.agentId,
    state.brandImageCursorJob?.runId,
    failBrandImageGeneration,
    handleBrandImageApiResponse,
    parseGenerateImagesResponse,
  ]);

  const regenerateBrandImages = useCallback(
    async (kind: 'logo' | 'banner') => {
      if (onboardingStateRef.current.brandImageCursorJob) return;
      if (kind === 'logo') {
        void sendChat(REGEN_LOGO_TOKEN);
        return;
      }
      const session = onboardingSessionRef.current;
      const controller = new AbortController();
      regenerateImageAbortRef.current = controller;
      setLoading(true);
      setError(null);
      try {
        const usageRes = await fetch('/api/ai/usage', { credentials: 'include' });
        const usage = (await usageRes.json()) as {
          monthlyUsed?: number;
          monthlyLimit?: number;
          creditBalance?: number;
        };
        const monthlyRemaining =
          (usage.monthlyLimit ?? 10) - (usage.monthlyUsed ?? 0);
        const canGenerate =
          monthlyRemaining > 0 || (usage.creditBalance ?? 0) > 0;
        if (!canGenerate) {
          failBrandImageGeneration(kind, 'image_allowance_exceeded', session);
          dispatchAiUsageRefresh();
          return;
        }
        const res = await fetch('/api/onboarding/generate-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, state: onboardingStateRef.current }),
          signal: controller.signal,
        });
        const data = (await res.json()) as GenerateImagesApiResponse;
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        handleBrandImageApiResponse(kind, data, session);
      } catch (err) {
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Regenerate failed');
      } finally {
        if (regenerateImageAbortRef.current === controller) {
          regenerateImageAbortRef.current = null;
        }
        if (shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          setLoading(false);
        }
      }
    },
    [handleBrandImageApiResponse, sendChat]
  );

  const summary = useMemo(
    () => [
      { label: uiString(chatLang, 'companyName'), value: state.companyName },
      { label: uiString(chatLang, 'whatYouSell'), value: state.whatYouSell },
      { label: uiString(chatLang, 'contactEmail'), value: state.contactEmail || state.email },
      { label: uiString(chatLang, 'reviewPhone'), value: state.contactPhone },
      { label: uiString(chatLang, 'address'), value: state.addressLine },
      { label: uiString(chatLang, 'brandColor'), value: state.brandColor },
      { label: uiString(chatLang, 'layout'), value: state.layout },
      { label: uiString(chatLang, 'productsSummary'), value: String(state.products.length) },
    ],
    [chatLang, state]
  );

  const pollDeploy = async (version: number) => {
    for (let i = 0; i < 40; i += 1) {
      const res = await fetch(`/api/site-version?version=${version}`);
      const data = await res.json();
      if (data.live) {
        window.location.reload();
        return;
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
    setError('Deploy is taking longer than expected. Refresh in a minute.');
  };

  const launch = async () => {
    setLaunching(true);
    setScreen('progress');
    setError(null);
    setLaunchErrorCode(null);
    const launchState = resolveOnboardingStateForLaunch(onboardingStateRef.current);
    setState(launchState);
    try {
      await persistReviewDraft(launchState, 'progress');
    } catch {
      saveOnboardingProgress({ state: launchState, messages, screen: 'progress' });
    }
    setProgressSteps([
      { label: 'Account setup', state: 'running' },
      { label: 'Registering company & products', state: 'pending' },
      { label: 'Committing site-config.json', state: 'pending' },
      { label: 'Waiting for Vercel deploy', state: 'pending' },
    ]);
    try {
      const tokens = auth.getTokens();
      const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
      const hasStoredSession = Boolean(tokens?.access && companyId);

      const probeHeaders: Record<string, string> = {};
      if (tokens?.access) probeHeaders.Authorization = `Bearer ${tokens.access}`;
      if (companyId) probeHeaders['X-Company-Id'] = companyId;

      const modeRes = await fetch('/api/onboarding/launch-mode', { headers: probeHeaders });
      const modeData = (await modeRes.json()) as { launchMode?: string; code?: string };
      const launchMode =
        modeData.launchMode === 'owner_republish'
          ? 'owner_republish'
          : modeData.launchMode === 'wrong_account'
            ? 'wrong_account'
            : modeData.launchMode === 'owner_sign_in_required'
              ? 'owner_sign_in_required'
              : 'first_setup';

      const plan = onboardingLaunchRequestPlan(launchMode, hasStoredSession);

      if (plan.blocked) {
        const code = plan.errorCode || modeData.code || 'launch_blocked';
        const message =
          code === 'wrong_account_signed_in'
            ? uiString(chatLang, 'launchWrongAccount')
            : code === 'owner_sign_in_required'
              ? uiString(chatLang, 'launchOwnerSignInRequired')
              : 'Launch is not available with the current sign-in.';
        setError(message);
        setLaunchErrorCode(code);
        setScreen('review');
        return;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (plan.attachSessionHeaders) {
        if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
        if (companyId) headers['X-Company-Id'] = companyId;
      }

      const res = await fetch('/api/onboarding/confirm', {
        method: plan.method,
        headers,
        body: JSON.stringify({ state: launchState }),
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        let message = data.error || data.message || 'Launch failed';
        if (data.code === 'wrong_account_signed_in') {
          message = uiString(chatLang, 'launchWrongAccount');
        }
        if (data.state) {
          const merged = { ...launchState, ...data.state };
          setState(merged);
          saveOnboardingProgress({
            state: merged,
            messages,
            screen: 'progress',
          });
        } else {
          saveOnboardingProgress({ state: launchState, messages, screen: 'progress' });
        }
        setError(message);
        setLaunchErrorCode(data.code || null);
        if (data.resume) {
          setProgressSteps([
            { label: 'Account setup', state: 'error', detail: message },
            { label: 'Commit site config', state: 'pending' },
            { label: 'Vercel deploy', state: 'pending' },
          ]);
          return;
        }
        setScreen('review');
        return;
      }
      clearOnboardingClientStorage();
      setProgressSteps(
        (data.steps || []).map((s: { label: string; state: string }) => ({
          label: s.label,
          state: s.state,
        }))
      );
      setExpectedVersion(data.configVersion);
      setProgressSteps((steps) =>
        steps.map((s) =>
          s.label.toLowerCase().includes('vercel') ? { ...s, state: 'running' } : s
        )
      );
      await pollDeploy(data.configVersion);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Launch failed';
      setError(message);
      setLaunchErrorCode('network_error');
      setProgressSteps([
        { label: 'Account setup', state: 'error', detail: message },
        { label: 'Commit site config', state: 'pending' },
        { label: 'Vercel deploy', state: 'pending' },
      ]);
    } finally {
      setLaunching(false);
    }
  };

  if (!clientReady && !progressDemoActive()) {
    return (
      <OnboardingShell>
        <div className="mx-auto h-[min(85vh,780px)] max-w-6xl animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
      </OnboardingShell>
    );
  }

  if (screen === 'review') {
    return (
      <OnboardingShell>
        <OnboardingReviewPanel
          lang={chatLang}
          state={state}
          onChange={updateState}
          onBack={() => {
            abortOnboardingInFlightUi();
            if (state.answerReview?.completed) {
              const next = clearTransientOnboardingState({
                ...state,
                phase: 'open_chat' as const,
              });
              updateState(next);
              setQuickReplies(onboardingOptionsForPhase('open_chat', next).options);
              goToScreen('chat');
              return;
            }
            goToScreen('answer_review');
          }}
          onSave={() => void saveReviewProgress()}
          saving={reviewSaving}
          saveFlash={reviewSavedFlash}
          onLaunch={launch}
          launching={launching}
          error={error}
          launchErrorCode={launchErrorCode}
          onSignOut={() => {
            auth.logout();
            setLaunchErrorCode(null);
            setError(null);
          }}
          previewLayout={previewLayout}
          previewPrimary={previewColours?.primary}
          previewAccent={previewColours?.accent}
          reviewFocus={reviewFocus}
          onReviewFocusHandled={() => setReviewFocus(null)}
          onboardingSessionToken={onboardingSessionRef.current}
        />
      </OnboardingShell>
    );
  }

  if (screen === 'progress') {
    return (
      <OnboardingShell>
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="h-5 w-5 text-indigo-600" />
              Launching your site
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(progressSteps.length
              ? progressSteps
              : [
                  { label: 'Working…', state: 'running' },
                ]
            ).map((step) => (
              <div key={step.label} className="flex items-start gap-3 text-sm">
                <StepDot state={step.state} />
                <div>
                  <span>{step.label}</span>
                  {step.detail && (
                    <p className="mt-1 text-xs text-red-600">{step.detail}</p>
                  )}
                </div>
              </div>
            ))}
            {expectedVersion && (
              <p className="text-xs text-[var(--muted)]">
                Waiting for deploy version {expectedVersion}…
              </p>
            )}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-100">
                {launchErrorCode && (
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-red-600">
                    {launchErrorCode.replace(/_/g, ' ')}
                  </p>
                )}
                <p className="whitespace-pre-wrap">{error}</p>
              </div>
            )}
            {(launchErrorCode === 'email_already_registered' ||
              launchErrorCode === 'email_registered_wrong_password') && (
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setLaunchErrorCode(null);
                    setError(null);
                    setProgressSteps([]);
                    setReviewFocus(OWNER_ACCOUNT_LAUNCH_REVIEW_FOCUS);
                    goToScreen('review');
                  }}
                >
                  Fix password or change email
                </Button>
              </div>
            )}
            {launchErrorCode === 'email_not_verified' && (
              <div className="flex flex-col gap-2">
                <Button className="w-full" onClick={launch} disabled={launching}>
                  I verified my email — retry launch
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setReviewFocus(OWNER_ACCOUNT_LAUNCH_REVIEW_FOCUS);
                    goToScreen('review');
                  }}
                >
                  Use a different email I can verify
                </Button>
              </div>
            )}
            {launchErrorCode === 'pending_approval' && (
              <Button className="w-full" onClick={launch} disabled={launching}>
                I was approved — retry launch
              </Button>
            )}
            {launchErrorCode === 'wrong_account_signed_in' && (
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    auth.logout();
                    setLaunchErrorCode(null);
                    setError(null);
                    goToScreen('review');
                  }}
                >
                  {uiString(chatLang, 'launchSignOut')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell>
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_320px]">
        {siteLaunched && (
          <div className="lg:col-span-2">
            <SiteResetControl chatLanguage={chatLang} />
          </div>
        )}
        <Card className="flex h-[min(85vh,780px)] flex-col overflow-hidden border-[var(--border)] shadow-lg shadow-black/5">
          <OnboardingProgressHeader state={state} language={chatLang} />
          <CardHeader className="border-b border-[var(--border)] bg-[var(--surface)] pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 flex-1">
                <CardTitle className="flex items-center gap-2 text-lg leading-snug">
                  <Sparkles className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <span className="min-w-0">{uiString(chatLang, 'assistantTitle')}</span>
                </CardTitle>
                <p className="mt-1 text-sm leading-snug text-[var(--muted)]">
                  {uiString(chatLang, 'assistantSubtitle')}
                </p>
              </div>
              <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
                <AiUsageRingLive language={chatLang} size="sm" />
                <div className="flex shrink-0 items-center gap-2">
                  <ThemeToggle />
                  {!siteLaunched && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="whitespace-nowrap text-xs"
                      title={uiString(chatLang, 'startOverHint')}
                      onClick={() => void startOver()}
                    >
                      {uiString(chatLang, 'startOver')}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden p-0">
            <div
              ref={messagesScrollRef}
              className={cn(
                'min-h-0 overflow-y-auto scroll-smooth overscroll-y-contain',
                state.phase === 'optional_extras' || state.phase === 'feature_consent'
                  ? 'max-h-[min(32vh,240px)] shrink-0 border-b border-[var(--border)]/60'
                  : 'flex-1'
              )}
              onScroll={onMessagesScroll}
            >
              <OnboardingChatMessageList
                messages={messages}
                loading={loading || brandImageBusy}
                brandImageWorking={brandImageBusy && !state.imageGenerationError}
                chatLanguage={chatLang}
                phase={state.phase}
              />
              {shouldShowBrandColorsUi(state) && !state.brandColorsConfirmed && (
                <OnboardingColorPicker
                  state={state}
                  lang={chatLang}
                  disabled={loading || launching}
                  onLivePreview={handleColourPreview}
                  onConfirm={({ message }) => {
                    if (onboardingStateRef.current.phase !== 'brand_colors') return;
                    void sendChat(message);
                  }}
                />
              )}
              {shouldShowBrandColorsUi(state) && state.brandColorsConfirmed && (
                <BrandColorsConfirmationBar
                  lang={chatLang}
                  primary={state.brandColor || '#4F46E5'}
                  accent={state.secondaryColor || '#818CF8'}
                  canUndo={Boolean(state.brandColorUndo)}
                  disabled={loading || launching}
                  onChange={() =>
                    setState((s) => ({ ...s, brandColorsConfirmed: false }))
                  }
                  onUndo={() => void sendChat(BRAND_COLORS_UNDO)}
                  onContinue={() => void sendChat(BRAND_COLORS_CONTINUE)}
                />
              )}
              {state.phase === 'layout' && !state.layoutConfirmed && (
                <OnboardingLayoutPicker
                  state={state}
                  lang={chatLang}
                  disabled={loading || launching}
                  onLivePreview={handleLayoutLivePreview}
                  onConfirm={({ message }) => void sendChat(message)}
                />
              )}
              {state.phase === 'layout' && state.layoutConfirmed && state.layout && (
                <LayoutConfirmationBar
                  lang={chatLang}
                  layout={state.layout}
                  canUndo={Boolean(state.layoutUndo)}
                  disabled={loading || launching}
                  onChange={() => setState((s) => ({ ...s, layoutConfirmed: false }))}
                  onUndo={() => void sendChat(LAYOUT_UNDO)}
                  onContinue={() => void sendChat(LAYOUT_CONTINUE)}
                />
              )}
              {state.brandingStep === 'logo_pick' &&
                (state.generatedLogoCandidates?.length ?? 0) > 0 && (
                  <OnboardingBrandImagePicker
                    title="Pick a logo"
                    images={state.generatedLogoCandidates!}
                    disabled={loading}
                    onPick={(src) => void sendOnboardingImageUpload(src, 'logo')}
                    onRegenerate={() => void regenerateBrandImages('logo')}
                  />
                )}
              {state.brandingStep === 'banner_pick' &&
                (state.generatedBannerCandidates?.length ?? 0) > 0 && (
                  <OnboardingBrandImagePicker
                    title="Pick a homepage banner"
                    images={state.generatedBannerCandidates!}
                    disabled={loading}
                    onPick={(src) => void sendOnboardingImageUpload(src, 'banner')}
                    onRegenerate={() => void regenerateBrandImages('banner')}
                  />
                )}
              {state.phase === 'account_password' && (
                <div className="flex flex-col gap-2 border-t px-4 pt-3 sm:flex-row sm:items-center">
                  <p className="text-xs text-[var(--muted)] sm:flex-1">
                    {uiString(chatLang, 'accountPasswordPrompt')}
                  </p>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    className="sm:max-w-xs"
                    value={passwordDraft}
                    onChange={(e) => setPasswordDraft(e.target.value)}
                    placeholder={uiString(chatLang, 'passwordFieldPlaceholder')}
                    disabled={loading || launching}
                  />
                  <Button
                    type="button"
                    disabled={loading || passwordDraft.length < 8}
                    onClick={() => void submitPassword()}
                  >
                    {uiString(chatLang, 'savePassword')}
                  </Button>
                </div>
              )}
            </div>
            {(state.phase === 'optional_extras' || state.phase === 'feature_consent') && (
              <OnboardingOptionalExtrasPanel
                state={state}
                language={chatLang}
                disabled={loading || launching}
                onSubmit={submitOptionalExtras}
              />
            )}
            {brandImageBusy && activeBrandImageGenerationKind(state) ? (
              <OnboardingBrandImageProgress
                kind={activeBrandImageGenerationKind(state)!}
                language={chatLang}
                startedAt={brandImageStartedAt}
              />
            ) : null}
            {brandImageErrorVisible && state.imageGenerationError && (
              <OnboardingImageGenerationError
                kind={state.imageGenerationError.kind}
                code={state.imageGenerationError.code}
                language={chatLang}
                disabled={loading || launching}
                onRetry={() => {
                  const errKind = state.imageGenerationError!.kind;
                  if (errKind === 'logo') {
                    setState((s) => ({ ...s, imageGenerationError: undefined }));
                    void sendChat(REGEN_LOGO_TOKEN);
                    return;
                  }
                  setState((s) => ({
                    ...s,
                    imageGenerationError: undefined,
                    pendingImageGeneration: errKind,
                  }));
                }}
                onSkip={() => {
                  const skip =
                    state.imageGenerationError!.kind === 'logo'
                      ? 'Skip logo for now'
                      : 'Skip banner for now';
                  setState((s) => ({ ...s, imageGenerationError: undefined }));
                  void sendChat(skip);
                }}
                onUpload={() =>
                  openBrandImageFilePicker(state.imageGenerationError!.kind)
                }
              />
            )}
            <ChatQuickOptions
              hint={phaseOptions.hint}
              options={
                state.phase === 'optional_extras' || state.phase === 'feature_consent'
                  ? []
                  : visibleOptions
              }
              variant={phaseOptions.variant}
              className="border-t-0 bg-[var(--surface)]/60"
              disabled={loading || launching || brandImageBusy}
              onPick={(label) => {
                const canonical = canonicalizeOnboardingOption(label, chatLang);
                if (canonical === 'Upload my logo') {
                  openBrandImageFilePicker('logo');
                  return;
                }
                if (canonical === 'Upload my banner') {
                  openBrandImageFilePicker('banner');
                  return;
                }
                void sendChat(label);
              }}
            />
            <input
              ref={logoFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-hidden
              tabIndex={-1}
              onChange={(e) => {
                e.stopPropagation();
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const result = typeof reader.result === 'string' ? reader.result : '';
                  if (result) void sendOnboardingImageUpload(result, 'logo');
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />
            <input
              ref={bannerFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-hidden
              tabIndex={-1}
              onChange={(e) => {
                e.stopPropagation();
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const result = typeof reader.result === 'string' ? reader.result : '';
                  if (result) void sendOnboardingImageUpload(result, 'banner');
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />
            <div className="border-t border-[var(--border)]/60 bg-[var(--surface)]/80 p-4 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)] dark:shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.45)]">
              <BuilderChatComposer
                value={input}
                onChange={setInput}
                onSend={(msg) => {
                  setInput('');
                  void sendChat(msg);
                }}
                disabled={loading || launching || state.phase === 'account_password'}
                placeholder={composerPlaceholder}
                language={chatLang}
                ariaLabel="Send message"
                trailing={
                  <>
                    <VoiceChatControls
                      languageCode={state.chatLanguage || 'en'}
                      customLocale={state.chatLanguageCustom}
                      unavailableHint={uiString(
                        state.chatLanguage || 'en',
                        'micUnavailableTooltip'
                      )}
                      onTranscript={(t) => setInput((prev) => (prev ? `${prev} ${t}` : t))}
                      speakEnabled={speakEnabled}
                      onSpeakEnabledChange={setSpeakEnabled}
                      lastAssistantText={lastAssistantText}
                    />
                    <Button
                      type="submit"
                      className="shrink-0"
                      disabled={
                        loading || !input.trim() || state.phase === 'account_password'
                      }
                      aria-label="Send message"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </>
                }
              />
            </div>
            {error && (
              <p className="px-4 pb-3 text-sm text-red-600 dark:text-red-300">{error}</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{uiString(chatLang, 'collectedDetails')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {summary.map((row) => (
                <div
                  key={row.label}
                  className="flex justify-between gap-3 border-b border-[var(--border)]/60 pb-2"
                >
                  <span className="text-[var(--muted)]">{row.label}</span>
                  <span className="text-right font-medium text-[var(--foreground)]">
                    {row.value || '—'}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
          {(state.layout || previewLayout) && (
            <OnboardingSidebarPreview
              layout={previewLayout || state.layout || 'modern'}
              primary={
                previewColours?.primary || state.brandColor || '#4F46E5'
              }
              accent={previewColours?.accent || state.secondaryColor}
              headerVariant={
                previewHeaderVariant || state.headerVariant || 'balanced'
              }
              footerVariant={
                previewFooterVariant || state.footerVariant || 'standard'
              }
            />
          )}
          {state.phase !== 'review' && state.phase !== 'answer_review' && (
            <Button
              type="button"
              className="w-full border-0 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500"
              onClick={() =>
                goToScreen(state.answerReview?.completed ? 'review' : 'answer_review')
              }
            >
              {state.answerReview?.completed
                ? uiString(chatLang, 'jumpReview')
                : uiString(chatLang, 'checkMyAnswers')}
            </Button>
          )}
        </div>
      </div>

      {screen === 'answer_review' && (
        <OnboardingAnswerReviewPanel
          lang={chatLang}
          state={state}
          onChange={updateState}
          onContinue={() => goToScreen('review')}
          onBack={() => {
            abortOnboardingInFlightUi();
            goToScreen('chat');
          }}
        />
      )}

    </OnboardingShell>
  );
}

function StepDot({ state }: { state: string }) {
  if (state === 'done') {
    return <span className="h-2.5 w-2.5 rounded-full bg-green-500" />;
  }
  if (state === 'running') {
    return <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />;
  }
  return <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />;
}

function OnboardingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[var(--surface)]/40 to-[var(--background)] px-3 py-6 sm:px-4 sm:py-8 dark:from-[var(--surface-elevated)]/30">
      {children}
    </div>
  );
}