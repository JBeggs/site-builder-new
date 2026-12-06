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
  clearOnboardingProgress,
  loadOnboardingProgress,
  saveOnboardingProgress,
  type OnboardingScreen,
} from '@/lib/onboarding/onboarding-persist';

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

export function OnboardingApp() {
  const initial = restoredProgress();
  const [screen, setScreen] = useState<Screen>(() => {
    if (progressDemoActive()) return 'progress';
    const s = initial?.screen;
    return s && s !== 'progress' ? s : 'chat';
  });
  const [messages, setMessages] = useState<ChatMessage[]>(() => initial?.messages || []);
  const [state, setState] = useState<OnboardingState>(() => {
    if (!initial?.state) return emptyOnboardingState();
    return { ...emptyOnboardingState(), ...initial.state, products: initial.state.products || [] };
  });
  const [launchErrorCode, setLaunchErrorCode] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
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
  const [expectedVersion, setExpectedVersion] = useState<number | null>(() =>
    progressDemoActive() ? 1234567890 : null
  );
  const bottomRef = useRef<HTMLDivElement>(null);
  const booted = useRef(Boolean(initial?.messages?.length));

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

  const startOver = useCallback(() => {
    clearOnboardingProgress();
    setState(emptyOnboardingState());
    setMessages([]);
    setScreen('chat');
    setQuickReplies([]);
    setError(null);
    setLaunchErrorCode(null);
    booted.current = false;
  }, []);

  const sendChat = useCallback(
    async (text: string) => {
      if (!text.trim() || loading) return;
      setError(null);
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content: text.trim(),
        createdAt: Date.now(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      saveOnboardingProgress({ state, messages: nextMessages, screen });
      setInput('');
      setLoading(true);
      try {
        const res = await fetch('/api/onboarding/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: nextMessages, state }),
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
        setQuickReplies(data.quickReplies || []);
        setScreen(nextScreen);
        saveOnboardingProgress({
          state: data.state,
          messages: withAssistant,
          screen: nextScreen,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Chat failed');
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, screen, state]
  );

  useEffect(() => {
    if (booted.current || progressDemoActive()) return;
    booted.current = true;
    void sendChat('Hello, I want to build my company website.');
  }, [sendChat]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const summary = useMemo(
    () => [
      { label: 'Company', value: state.companyName },
      { label: 'Offer', value: state.whatYouSell },
      { label: 'Email', value: state.contactEmail || state.email },
      { label: 'Phone', value: state.contactPhone },
      { label: 'Address', value: state.addressLine },
      { label: 'Brand colour', value: state.brandColor },
      { label: 'Layout', value: state.layout },
      { label: 'Products', value: String(state.products.length) },
    ],
    [state]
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
      clearOnboardingProgress();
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
                <Button variant="outline" className="w-full" onClick={() => setScreen('review')}>
                  Fix password or change email
                </Button>
              </div>
            )}
            {launchErrorCode === 'email_not_verified' && (
              <div className="flex flex-col gap-2">
                <Button className="w-full" onClick={launch} disabled={launching}>
                  I verified my email — retry launch
                </Button>
                <Button variant="outline" className="w-full" onClick={() => setScreen('review')}>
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
        <Card className="flex h-[min(80vh,760px)] flex-col overflow-hidden">
          <CardHeader className="border-b bg-gradient-to-r from-indigo-50 to-white">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-5 w-5 text-indigo-600" />
                  Site setup assistant
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Answer one question at a time — I&apos;ll handle design ideas and product suggestions.
                </p>
              </div>
              <Button type="button" variant="ghost" size="sm" className="shrink-0 text-xs" onClick={startOver}>
                Start over
              </Button>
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
                      ? 'bg-gray-100 text-gray-900'
                      : 'ml-auto bg-indigo-600 text-white'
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
            {quickReplies.length > 0 && (
              <div className="flex flex-wrap gap-2 px-4 pb-2">
                {quickReplies.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendChat(q)}
                    className="rounded-full border px-3 py-1 text-xs hover:bg-gray-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            <form
              className="flex gap-2 border-t p-4"
              onSubmit={(e) => {
                e.preventDefault();
                sendChat(input);
              }}
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your answer…"
                disabled={loading || launching}
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
            {error && <p className="px-4 pb-3 text-sm text-red-600">{error}</p>}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Collected details</CardTitle>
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
              Launch my site
            </Button>
          )}
          {state.phase !== 'review' && (
            <Button variant="outline" className="w-full" onClick={() => setScreen('review')}>
              Jump to review
            </Button>
          )}
        </div>
      </div>

      {screen === 'review' && (
        <ReviewPanel
          state={state}
          onChange={updateState}
          onBack={() => {
            setScreen('chat');
            saveOnboardingProgress({ state, messages, screen: 'chat' });
          }}
          onLaunch={launch}
          launching={launching}
          error={error}
        />
      )}
    </OnboardingShell>
  );
}

function ReviewPanel({
  state,
  onChange,
  onBack,
  onLaunch,
  launching,
  error,
}: {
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
        <CardTitle>Final review</CardTitle>
        <p className="text-sm text-gray-600">Edit anything before we publish to your live site.</p>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">
          Owner account email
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
          Owner password
          <Input
            type="password"
            className="mt-1"
            value={state.password || ''}
            onChange={(e) => onChange({ ...state, password: e.target.value, accessToken: undefined })}
          />
        </label>
        <label className="text-sm">
          Company name
          <Input
            className="mt-1"
            value={state.companyName || ''}
            onChange={(e) => onChange({ ...state, companyName: e.target.value })}
          />
        </label>
        <label className="text-sm">
          Contact email
          <Input
            className="mt-1"
            value={state.contactEmail || state.email || ''}
            onChange={(e) => onChange({ ...state, contactEmail: e.target.value })}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          What you sell
          <Textarea
            className="mt-1"
            value={state.whatYouSell || ''}
            onChange={(e) => onChange({ ...state, whatYouSell: e.target.value, description: e.target.value })}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Address
          <Input
            className="mt-1"
            value={state.addressLine || ''}
            onChange={(e) => onChange({ ...state, addressLine: e.target.value })}
          />
        </label>
        <label className="text-sm">
          Brand colour
          <Input
            className="mt-1"
            value={state.brandColor || '#2563EB'}
            onChange={(e) => onChange({ ...state, brandColor: e.target.value })}
          />
        </label>
        <label className="text-sm">
          Layout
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
        <div className="sm:col-span-2 flex gap-3">
          <Button variant="outline" onClick={onBack}>
            Back to chat
          </Button>
          <Button className="gap-2" onClick={onLaunch} disabled={launching}>
            {launching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            Launch my site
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white px-4 py-8">
      {children}
    </div>
  );
}