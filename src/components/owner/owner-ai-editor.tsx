'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BuilderChatComposer } from '@/components/chat/builder-chat-composer';
import { VoiceChatControls } from '@/components/chat/voice-chat-controls';
import type { OwnerChangeSet } from '@/lib/server/owner-change-schema';
import { OWNER_OPTIONS_HINT } from '@/lib/owner/owner-editor-options';
import { OWNER_EDITOR_TABS, type OwnerEditorTabId } from '@/lib/owner/owner-editor-tabs';
import {
  isOwnerSessionExpiredError,
  ownerAuthHeaders,
  ownerFetch,
  ownerLoginUrlWithNext,
} from '@/lib/owner/owner-fetch';
import { AiAllowanceBanner } from '@/components/owner/ai-allowance-banner';
import { AiUsageRingLive } from '@/components/ai/ai-usage-ring';
import { dispatchAiUsageRefresh } from '@/lib/ai/ai-usage-events';
import { OwnerEditorDirectControls } from '@/components/owner/owner-editor-direct-controls';
import {
  ownerFetchErrorMessage,
  ownerFetchNetworkErrorMessage,
} from '@/lib/owner/owner-api-response';
import { cn } from '@/lib/utils';

type Msg = { role: 'user' | 'assistant'; content: string };

export function OwnerAiEditor({
  language = 'en',
  demoPreview = false,
  ownerHeaders,
}: {
  language?: string;
  demoPreview?: boolean;
  ownerHeaders?: () => Record<string, string>;
}) {
  const [activeTab, setActiveTab] = useState<OwnerEditorTabId>('brand');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [changeSet, setChangeSet] = useState<OwnerChangeSet | null>(null);
  const [deploying, setDeploying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [lastAssistant, setLastAssistant] = useState<string | undefined>();
  const [allowanceBlock, setAllowanceBlock] = useState<{
    monthlyLimit: number;
    monthlyUsed: number;
    creditBalance: number;
    upgradeHint?: string;
  } | null>(null);

  const headers = useCallback(() => {
    const base = ownerHeaders?.() ?? ownerAuthHeaders({ 'Content-Type': 'application/json' });
    if (!base.Authorization) {
      return ownerAuthHeaders({ 'Content-Type': 'application/json' });
    }
    return base;
  }, [ownerHeaders]);

  const runMessage = async (userMsg: string) => {
    if (!userMsg.trim() || loading) return;
    setInput('');
    setError(null);
    setSessionExpired(false);
    setChangeSet(null);
    const nextHistory = [...messages, { role: 'user' as const, content: userMsg }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await ownerFetch('/api/owner/assistant', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          message: userMsg,
          language,
          history: messages,
          editorTab: activeTab,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        code?: string;
        usage?: { monthlyLimit: number; monthlyUsed: number; creditBalance: number };
        upgradeHint?: string;
        reply?: string;
        changeSet?: OwnerChangeSet | null;
      };
      if (res.status === 402 && data.code === 'AI_ALLOWANCE_EXCEEDED' && data.usage) {
        setAllowanceBlock({
          monthlyLimit: data.usage.monthlyLimit,
          monthlyUsed: data.usage.monthlyUsed,
          creditBalance: data.usage.creditBalance,
          upgradeHint: data.upgradeHint,
        });
        return;
      }
      if (!res.ok) {
        setError(ownerFetchErrorMessage(res.status, '/api/owner/assistant/', data));
        if (res.status === 401) setSessionExpired(true);
        return;
      }
      setAllowanceBlock(null);
      setMessages([...nextHistory, { role: 'assistant', content: data.reply || '' }]);
      setLastAssistant(data.reply);
      setChangeSet(data.changeSet ?? null);
      dispatchAiUsageRefresh();
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        setSessionExpired(true);
        return;
      }
      setError(ownerFetchNetworkErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const send = (message: string) => void runMessage(message);

  const apply = async () => {
    if (!changeSet) return;
    setDeploying(true);
    setError(null);
    setSessionExpired(false);
    try {
      const res = await ownerFetch('/api/owner/apply', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ changeSet }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        code?: string;
        usage?: { monthlyLimit: number; monthlyUsed: number; creditBalance: number };
        upgradeHint?: string;
        configVersion?: number;
      };
      if (res.status === 402 && data.code === 'AI_ALLOWANCE_EXCEEDED' && data.usage) {
        setAllowanceBlock({
          monthlyLimit: data.usage.monthlyLimit,
          monthlyUsed: data.usage.monthlyUsed,
          creditBalance: data.usage.creditBalance,
          upgradeHint: data.upgradeHint,
        });
        return;
      }
      if (!res.ok) {
        setError(ownerFetchErrorMessage(res.status, '/api/owner/apply/', data));
        if (res.status === 401) setSessionExpired(true);
        return;
      }
      const version = data.configVersion;
      for (let i = 0; i < 40; i += 1) {
        const v = await fetch(`/api/site-version?version=${version}`);
        const check = await v.json();
        if (check.live) {
          window.location.reload();
          return;
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
      setError('Deploy is still in progress — refresh in a minute.');
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        setSessionExpired(true);
        return;
      }
      setError(ownerFetchNetworkErrorMessage(e));
    } finally {
      setDeploying(false);
    }
  };

  if (demoPreview) {
    return <OwnerAiEditorDemoPreview />;
  }

  const tabPlaceholder =
  OWNER_EDITOR_TABS.find((t) => t.id === activeTab)?.label ?? 'this section';

  return (
    <Card className="mx-auto max-w-3xl overflow-hidden">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-lg">AI site editor</CardTitle>
          <AiUsageRingLive language={language} size="sm" ownerHeaders={headers} className="shrink-0" />
        </div>
        <p className="text-sm text-[var(--muted)]">
          Use the tabs for direct controls, or describe changes in plain language below.
        </p>
      </CardHeader>
      <CardContent className="space-y-4 px-4 pb-6 sm:px-6">
        {sessionExpired ? (
          <p
            role="alert"
            className="rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-50"
          >
            Your session expired — sign in again.{' '}
            <Link
              href={ownerLoginUrlWithNext()}
              className="font-medium text-[var(--accent)] underline underline-offset-2"
            >
              Sign in
            </Link>
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
        {allowanceBlock ? <AiAllowanceBanner usage={allowanceBlock} /> : null}

        <nav
          className="flex gap-1 overflow-x-auto border-b border-[var(--border)] pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Editor sections"
        >
          {OWNER_EDITOR_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'shrink-0 rounded-t-lg px-3 py-2 text-sm font-medium',
                activeTab === tab.id
                  ? 'border border-b-0 border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <OwnerEditorDirectControls
          activeTab={activeTab}
          headers={headers}
          onQuickAction={send}
          onError={setError}
          onSessionExpired={setSessionExpired}
        />

        <div className="space-y-3 border-t border-[var(--border)] pt-4">
          <p className="text-sm text-[var(--muted)]">
            AI request for <span className="font-medium text-[var(--foreground)]">{tabPlaceholder}</span>
            . Changes that need a deploy show a preview before you apply.
          </p>
          <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--accent-soft)]/30 p-3 text-sm">
            {messages.length === 0 && <p className="text-[var(--muted)]">{OWNER_OPTIONS_HINT}</p>}
            {messages.map((m, i) => (
              <p
                key={i}
                className={
                  m.role === 'user'
                    ? 'whitespace-pre-wrap text-right text-[var(--accent)]'
                    : 'whitespace-pre-wrap text-[var(--foreground)]'
                }
              >
                {m.content}
              </p>
            ))}
          </div>
          <BuilderChatComposer
            value={input}
            onChange={setInput}
            onSend={send}
            disabled={loading || deploying}
            placeholder={`Ask AI about ${tabPlaceholder.toLowerCase()}…`}
            language={language}
            trailing={
              <>
                <VoiceChatControls
                  languageCode={language}
                  composerValue={input}
                  onComposerChange={setInput}
                  speakEnabled={speak}
                  onSpeakEnabledChange={setSpeak}
                  lastAssistantText={lastAssistant}
                />
                <Button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label={loading ? 'Sending AI request' : 'Send AI message'}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden />
                  )}
                </Button>
              </>
            }
          />
          {changeSet && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm dark:bg-amber-950/40">
              <p className="font-medium text-amber-900 dark:text-amber-100">
                Preview — {changeSet.summary}
              </p>
              <pre className="mt-2 max-h-40 overflow-auto text-xs text-amber-950 dark:text-amber-50">
                {JSON.stringify(changeSet, null, 2)}
              </pre>
              <div className="mt-3 flex gap-2">
                <Button onClick={apply} disabled={deploying}>
                  {deploying ? 'Deploying…' : 'Apply & deploy'}
                </Button>
                <Button variant="outline" onClick={() => setChangeSet(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function OwnerAiEditorDemoPreview() {
  return (
    <Card className="mx-auto max-w-3xl overflow-hidden">
      <CardHeader>
        <CardTitle className="text-lg">AI site editor</CardTitle>
      </CardHeader>
      <CardContent className="px-6 pb-6 text-sm text-[var(--muted)]">
        Editor preview — open the owner dashboard to use tabs and AI requests.
      </CardContent>
    </Card>
  );
}