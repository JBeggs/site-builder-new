'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Rocket, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  emptyOnboardingState,
  type ChatMessage,
  type OnboardingState,
} from '@/lib/onboarding/types';
import type { StoreLayoutId } from '@/lib/site-config';
import { cn } from '@/lib/utils';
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
import {
  logoAllowanceExceededMessage,
  userMessageDisplayText,
} from '@/lib/onboarding/onboarding-user-message';
import { ChatQuickOptions } from '@/components/chat/chat-quick-options';
import {
  normalizeOnboardingQuickReply,
  onboardingOptionsForPhase,
} from '@/lib/onboarding/onboarding-options';
import { mergeOnboardingStates } from '@/lib/onboarding/sanitize-draft';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { ensureLanguageFirst, mustChooseLanguageFirst } from '@/lib/onboarding/language-gate';
import { normalizeOnboardingMessages } from '@/lib/onboarding/onboarding-chat-sanitize';
import { OnboardingBrandImagePicker } from '@/components/onboarding/onboarding-brand-image-picker';
import { formatPaidExtrasSummary } from '@/lib/onboarding/onboarding-pricing';
import { SiteResetControl } from '@/components/onboarding/site-reset-control';

const LAYOUTS: StoreLayoutId[] = ['modern', 'classic', 'minimal'];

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
  const merged = {
    ...emptyOnboardingState(),
    ...initial.state,
    products: initial.state.products || [],
  };
  const gated = ensureLanguageFirst(merged, initial.messages || []);
  const messages = normalizeOnboardingMessages(gated.messages);
  return {
    screen: (initial.screen && initial.screen !== 'progress' ? initial.screen : 'chat') as Screen,
    messages,
    state: gated.state,
    quickReplies: gated.quickReplies ?? (initial.messages?.length ? [] : languageQuickReplyLabels()),
  };
}

export function OnboardingApp() {
  const boot = bootstrapFromLocal();
  const [screen, setScreen] = useState<Screen>(() => {
    if (progressDemoActive()) return 'progress';
    return boot.screen;
  });
  const [messages, setMessages] = useState<ChatMessage[]>(() => boot.messages);
  const [state, setState] = useState<OnboardingState>(() => boot.state);
  const [launchErrorCode, setLaunchErrorCode] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [quickReplies, setQuickReplies] = useState<string[]>(() => boot.quickReplies);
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
  const bottomRef = useRef<HTMLDivElement>(null);
  const hydratedServer = useRef(false);
  const brandFileRef = useRef<HTMLInputElement>(null);
  const sendChatInFlight = useRef(false);

  const chatLang =
    state.chatLanguage && state.chatLanguage !== 'other' ? state.chatLanguage : 'en';

  const phaseOptions = useMemo(
    () => onboardingOptionsForPhase(state.phase, state),
    [state]
  );

  const visibleOptions = useMemo(() => {
    const labels =
      quickReplies.length > 0 ? quickReplies : phaseOptions.options;
    return labels.map((label) => ({ label }));
  }, [phaseOptions.options, quickReplies]);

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
  }, [chatLang]);

  const postChatTurn = useCallback(
    async (nextMessages: ChatMessage[], nextState: OnboardingState) => {
      setLoading(true);
      try {
        const res = await fetch('/api/onboarding/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: nextMessages, state: nextState }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Chat failed');
        const assistantMsg: ChatMessage = {
          id: uid(),
          role: 'assistant',
          content: data.assistantMessage,
          createdAt: Date.now(),
        };
        const withAssistant = [...nextMessages, assistantMsg];
        const nextScreen: Screen = data.state.phase === 'review' ? 'review' : screen;
        setState(data.state);
        setMessages(withAssistant);
        const nextOpts = onboardingOptionsForPhase(data.state.phase, data.state);
        setQuickReplies(
          data.quickReplies?.length ? data.quickReplies : nextOpts.options
        );
        setLastAssistantText(data.assistantMessage);
        setScreen(nextScreen);
        saveOnboardingProgress({
          state: data.state,
          messages: withAssistant,
          screen: nextScreen,
        });
        dispatchAiUsageRefresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Chat failed');
      } finally {
        setLoading(false);
      }
    },
    [screen]
  );

  const sendChat = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading || sendChatInFlight.current) return;
      if (state.phase === 'account_password') {
        setError(uiString(chatLang, 'accountPasswordPrompt'));
        return;
      }
      if (/go to review/i.test(trimmed)) {
        goToScreen('review');
        return;
      }
      const normalized = normalizeOnboardingQuickReply(trimmed, state.phase);
      const outbound = normalized !== '' ? normalized : trimmed;
      if (!outbound) return;
      setError(null);
      sendChatInFlight.current = true;
      setLoading(true);
      const displayContent = userMessageDisplayText(trimmed, state.phase);
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content: displayContent,
        createdAt: Date.now(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      saveOnboardingProgress({ state, messages: nextMessages, screen });
      setInput('');
      try {
        const scriptedMessages = nextMessages.map((m) =>
          m.id === userMsg.id ? { ...m, content: outbound } : m
        );
        await postChatTurn(scriptedMessages, state);
      } finally {
        sendChatInFlight.current = false;
      }
    },
    [chatLang, goToScreen, loading, messages, postChatTurn, state, screen]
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
    if (progressDemoActive() || hydratedServer.current) return;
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
        setMessages(normalizeOnboardingMessages(gated.messages));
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
        body: JSON.stringify({ state, messages, screen }),
      });
    }, 1200);
    return () => window.clearTimeout(handle);
  }, [messages, screen, state]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    const pending = state.pendingImageGeneration;
    if (!pending || loading) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/onboarding/generate-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: pending, state }),
        });
        const data = await res.json();
        if (cancelled) return;
        const nextState = data.state || { ...state, pendingImageGeneration: undefined };
        let assistantText: string;
        if (data.allowanceExceeded && data.usage) {
          const usage = data.usage as { monthlyUsed?: number; monthlyLimit?: number };
          assistantText = logoAllowanceExceededMessage({
            kind: pending,
            monthlyUsed: usage.monthlyUsed ?? 0,
            monthlyLimit: usage.monthlyLimit ?? 10,
          });
          setError(null);
        } else if (data.fallback) {
          assistantText = `Could not generate images: ${data.error || 'model unavailable'}. Upload or skip instead.`;
        } else {
          assistantText = `Pick a ${pending} option below.${data.pricingNote ? `\n\n${data.pricingNote}` : ''}`;
        }
        const assistantMsg: ChatMessage = {
          id: uid(),
          role: 'assistant',
          content: assistantText,
          createdAt: Date.now(),
        };
        const withAssistant = [...messages, assistantMsg];
        setState(nextState);
        setMessages(withAssistant);
        setQuickReplies(onboardingOptionsForPhase(nextState.phase, nextState).options);
        saveOnboardingProgress({ state: nextState, messages: withAssistant, screen });
        dispatchAiUsageRefresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Image generation failed');
        setState((s) => ({ ...s, pendingImageGeneration: undefined }));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.pendingImageGeneration]); // eslint-disable-line react-hooks/exhaustive-deps -- trigger once per pending flag

  const regenerateBrandImages = useCallback(
    async (kind: 'logo' | 'banner') => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/onboarding/generate-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, state }),
        });
        const data = await res.json();
        if (data.allowanceExceeded && data.usage) {
          const usage = data.usage as { monthlyUsed?: number; monthlyLimit?: number };
          setError(null);
          const assistantMsg: ChatMessage = {
            id: uid(),
            role: 'assistant',
            content: logoAllowanceExceededMessage({
              kind,
              monthlyUsed: usage.monthlyUsed ?? 0,
              monthlyLimit: usage.monthlyLimit ?? 10,
            }),
            createdAt: Date.now(),
          };
          const nextState = data.state || { ...state, pendingImageGeneration: undefined };
          setState(nextState);
          setMessages((prev) => [...prev, assistantMsg]);
          setQuickReplies(onboardingOptionsForPhase(nextState.phase, nextState).options);
          dispatchAiUsageRefresh();
          return;
        }
        if (!res.ok && !data.fallback) throw new Error(data.error || 'Generation failed');
        if (data.state) setState(data.state);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Regenerate failed');
      } finally {
        setLoading(false);
      }
    },
    [state]
  );

  const summary = useMemo(
    () => [
      { label: uiString(chatLang, 'companyName'), value: state.companyName },
      { label: uiString(chatLang, 'whatYouSell'), value: state.whatYouSell },
      { label: uiString(chatLang, 'contactEmail'), value: state.contactEmail || state.email },
      { label: 'Phone', value: state.contactPhone },
      { label: uiString(chatLang, 'address'), value: state.addressLine },
      { label: uiString(chatLang, 'brandColor'), value: state.brandColor },
      { label: uiString(chatLang, 'layout'), value: state.layout },
      { label: 'Products', value: String(state.products.length) },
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
    saveOnboardingProgress({ state, messages, screen: 'progress' });
    setProgressSteps([
      { label: 'Registering company & products', state: 'running' },
      { label: 'Committing site-config.json', state: 'pending' },
      { label: 'Waiting for Vercel deploy', state: 'pending' },
    ]);
    try {
      const tokens = auth.getTokens();
      const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
      const isOwnerRepublish = Boolean(tokens?.access && companyId);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
      if (companyId) headers['X-Company-Id'] = companyId;

      const res = await fetch('/api/onboarding/confirm', {
        method: isOwnerRepublish ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify({ state }),
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        const message = data.error || data.message || 'Launch failed';
        if (data.state) {
          setState((prev) => ({ ...prev, ...data.state }));
          saveOnboardingProgress({
            state: { ...state, ...data.state },
            messages,
            screen: 'progress',
          });
        } else {
          saveOnboardingProgress({ state, messages, screen: 'progress' });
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
              <p className="text-xs text-gray-500">
                Waiting for deploy version {expectedVersion}…
              </p>
            )}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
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
                <Button variant="outline" className="w-full" onClick={() => goToScreen('review')}>
                  Fix password or change email
                </Button>
              </div>
            )}
            {launchErrorCode === 'email_not_verified' && (
              <div className="flex flex-col gap-2">
                <Button className="w-full" onClick={launch} disabled={launching}>
                  I verified my email — retry launch
                </Button>
                <Button variant="outline" className="w-full" onClick={() => goToScreen('review')}>
                  Use a different email I can verify
                </Button>
              </div>
            )}
            {launchErrorCode === 'pending_approval' && (
              <Button className="w-full" onClick={launch} disabled={launching}>
                I was approved — retry launch
              </Button>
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
        <Card className="flex h-[min(80vh,760px)] flex-col overflow-hidden">
          <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[var(--accent-soft)] to-[var(--surface)]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-5 w-5 text-indigo-600" />
                  {uiString(chatLang, 'assistantTitle')}
                </CardTitle>
                <p className="text-sm text-gray-600">{uiString(chatLang, 'assistantSubtitle')}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <AiUsageRingLive language={chatLang} size="sm" />
                <ThemeToggle />
                {!siteLaunched && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    title={uiString(chatLang, 'startOverHint')}
                    onClick={() => void startOver()}
                  >
                    {uiString(chatLang, 'startOver')}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden p-0">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-2 text-sm',
                    m.role === 'assistant'
                      ? 'bg-[var(--accent-soft)] text-[var(--foreground)]'
                      : 'ml-auto bg-[var(--accent)] text-white dark:text-slate-950'
                  )}
                >
                  <p className="whitespace-pre-wrap">{m.content.replace(/\*\*/g, '')}</p>
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Thinking…
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <ChatQuickOptions
              hint={phaseOptions.hint}
              options={visibleOptions}
              variant={phaseOptions.variant}
              disabled={loading || launching}
              onPick={(label) => {
                if (label === 'Upload my logo' || label === 'Upload my banner') {
                  brandFileRef.current?.click();
                  return;
                }
                void sendChat(label);
              }}
            />
            <input
              ref={brandFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const result = typeof reader.result === 'string' ? reader.result : '';
                  if (result) void sendChat(result);
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />
            {state.brandingStep === 'logo_pick' && (state.generatedLogoCandidates?.length ?? 0) > 0 && (
              <OnboardingBrandImagePicker
                title="Pick a logo"
                images={state.generatedLogoCandidates!}
                disabled={loading}
                onPick={(src) => void sendChat(src)}
                onRegenerate={() => void regenerateBrandImages('logo')}
              />
            )}
            {state.brandingStep === 'banner_pick' &&
              (state.generatedBannerCandidates?.length ?? 0) > 0 && (
                <OnboardingBrandImagePicker
                  title="Pick a homepage banner"
                  images={state.generatedBannerCandidates!}
                  disabled={loading}
                  onPick={(src) => void sendChat(src)}
                  onRegenerate={() => void regenerateBrandImages('banner')}
                />
              )}
            {state.phase === 'account_password' && (
              <div className="flex flex-col gap-2 border-t px-4 pt-3 sm:flex-row sm:items-center">
                <p className="text-xs text-gray-600 sm:flex-1">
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
            <div className="border-t p-4">
              {!siteLaunched && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mb-2 shrink-0 sm:hidden"
                  title={uiString(chatLang, 'startOverHint')}
                  onClick={() => void startOver()}
                >
                  {uiString(chatLang, 'startOver')}
                </Button>
              )}
              <BuilderChatComposer
                value={input}
                onChange={setInput}
                onSend={(msg) => {
                  setInput('');
                  void sendChat(msg);
                }}
                disabled={loading || launching || state.phase === 'account_password'}
                placeholder={uiString(chatLang, 'inputPlaceholder')}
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
            {error && <p className="px-4 pb-3 text-sm text-red-600">{error}</p>}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{uiString(chatLang, 'collectedDetails')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {summary.map((row) => (
                <div key={row.label} className="flex justify-between gap-3 border-b border-gray-50 pb-2">
                  <span className="text-gray-500">{row.label}</span>
                  <span className="text-right font-medium text-gray-900">
                    {row.value || '—'}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
          {state.layout && (
            <LayoutPreview layout={state.layout} color={state.brandColor || '#2563EB'} />
          )}
          {screen === 'review' && (
            <Button className="w-full gap-2" onClick={launch} disabled={launching}>
              <Rocket className="h-4 w-4" />
              {uiString(chatLang, 'launch')}
            </Button>
          )}
          {state.phase !== 'review' && (
            <Button variant="outline" className="w-full" onClick={() => goToScreen('review')}>
              {uiString(chatLang, 'jumpReview')}
            </Button>
          )}
        </div>
      </div>

      {screen === 'review' && (
        <ReviewPanel
          lang={chatLang}
          state={state}
          onChange={updateState}
          onBack={() => goToScreen('chat')}
          onLaunch={launch}
          launching={launching}
          error={error}
        />
      )}
    </OnboardingShell>
  );
}

function ReviewPanel({
  lang,
  state,
  onChange,
  onBack,
  onLaunch,
  launching,
  error,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  onBack: () => void;
  onLaunch: () => void;
  launching: boolean;
  error: string | null;
}) {
  return (
    <Card className="mx-auto mt-6 max-w-3xl">
      <CardHeader>
        <CardTitle>{uiString(lang, 'reviewTitle')}</CardTitle>
        <p className="text-sm text-gray-600">{uiString(lang, 'reviewSubtitle')}</p>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">
          {uiString(lang, 'ownerEmail')}
          <Input
            type="email"
            className="mt-1"
            value={state.email || ''}
            onChange={(e) =>
              onChange({
                ...state,
                email: e.target.value,
                accessToken: undefined,
                backendCompanyId: undefined,
              })
            }
          />
        </label>
        <label className="text-sm">
          {uiString(lang, 'ownerPassword')}
          <Input
            type="password"
            className="mt-1"
            value={state.password || ''}
            onChange={(e) => onChange({ ...state, password: e.target.value, accessToken: undefined })}
          />
        </label>
        <label className="text-sm">
          {uiString(lang, 'companyName')}
          <Input
            className="mt-1"
            value={state.companyName || ''}
            onChange={(e) => onChange({ ...state, companyName: e.target.value })}
          />
        </label>
        <label className="text-sm">
          {uiString(lang, 'contactEmail')}
          <Input
            className="mt-1"
            value={state.contactEmail || state.email || ''}
            onChange={(e) => onChange({ ...state, contactEmail: e.target.value })}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          {uiString(lang, 'whatYouSell')}
          <Textarea
            className="mt-1"
            value={state.whatYouSell || ''}
            onChange={(e) => onChange({ ...state, whatYouSell: e.target.value, description: e.target.value })}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          {uiString(lang, 'address')}
          <Input
            className="mt-1"
            value={state.addressLine || ''}
            onChange={(e) => onChange({ ...state, addressLine: e.target.value })}
          />
        </label>
        <label className="text-sm">
          {uiString(lang, 'brandColor')}
          <Input
            className="mt-1"
            value={state.brandColor || '#2563EB'}
            onChange={(e) => onChange({ ...state, brandColor: e.target.value })}
          />
        </label>
        <label className="text-sm">
          {uiString(lang, 'layout')}
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            value={state.layout || 'modern'}
            onChange={(e) => onChange({ ...state, layout: e.target.value as StoreLayoutId })}
          >
            {LAYOUTS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        {formatPaidExtrasSummary(state) && (
          <div className="sm:col-span-2 whitespace-pre-wrap rounded-lg border border-indigo-100 bg-indigo-50/80 p-3 text-sm text-indigo-950">
            {formatPaidExtrasSummary(state)!.replace(/\*\*/g, '')}
          </div>
        )}
        <div className="sm:col-span-2 flex gap-3">
          <Button variant="outline" onClick={onBack}>
            {uiString(lang, 'backToChat')}
          </Button>
          <Button className="gap-2" onClick={onLaunch} disabled={launching}>
            {launching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            {uiString(lang, 'launch')}
          </Button>
        </div>
        {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}
      </CardContent>
    </Card>
  );
}

function LayoutPreview({ layout, color }: { layout: StoreLayoutId; color: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Layout preview</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            'rounded-xl border p-3',
            layout === 'minimal' && 'rounded-none',
            layout === 'bold' && 'shadow-lg'
          )}
        >
          <div className="mb-2 h-8 rounded-md" style={{ backgroundColor: color }} />
          <div
            className={cn(
              'grid gap-2',
              layout === 'classic' ? 'grid-cols-4' : layout === 'minimal' ? 'grid-cols-2' : 'grid-cols-3'
            )}
          >
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded bg-gray-100" />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StepDot({ state }: { state: string }) {
  if (state === 'done') {
    return <span className="h-2.5 w-2.5 rounded-full bg-green-500" />;
  }
  if (state === 'running') {
    return <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />;
  }
  return <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />;
}

function OnboardingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-8">
      {children}
    </div>
  );
}