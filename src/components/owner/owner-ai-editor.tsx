'use client';

import { useCallback, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BuilderChatComposer } from '@/components/chat/builder-chat-composer';
import { VoiceChatControls } from '@/components/chat/voice-chat-controls';
import { ChatQuickOptions } from '@/components/chat/chat-quick-options';
import type { OwnerChangeSet } from '@/lib/server/owner-change-schema';
import {
  OWNER_OPTIONS_HINT,
  OWNER_QUICK_ACTIONS,
} from '@/lib/owner/owner-editor-options';
import { auth } from '@/lib/api';
import { AiAllowanceBanner } from '@/components/owner/ai-allowance-banner';
import { AiUsageRingLive } from '@/components/ai/ai-usage-ring';
import { dispatchAiUsageRefresh } from '@/lib/ai/ai-usage-events';

type Msg = { role: 'user' | 'assistant'; content: string };

type QuickReply = { label: string; description?: string; message: string };

export function OwnerAiEditor({
  language = 'en',
  demoPreview = false,
  ownerHeaders,
}: {
  language?: string;
  demoPreview?: boolean;
  ownerHeaders?: () => Record<string, string>;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [changeSet, setChangeSet] = useState<OwnerChangeSet | null>(null);
  const [previewReply, setPreviewReply] = useState<string | null>(null);
  const [deploying, setDeploying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAssistant, setLastAssistant] = useState<string | undefined>();
  const [hint, setHint] = useState(OWNER_OPTIONS_HINT);
  const [allowanceBlock, setAllowanceBlock] = useState<{
    monthlyLimit: number;
    monthlyUsed: number;
    creditBalance: number;
    upgradeHint?: string;
  } | null>(null);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>(
    OWNER_QUICK_ACTIONS.map((a) => ({
      label: a.label,
      description: a.description,
      message: a.message,
    }))
  );

  const ownerOptionLabel = (a: QuickReply) =>
    a.description ? `${a.label} — ${a.description}` : a.label;

  const resolveOwnerPick = (displayLabel: string) =>
    quickReplies.find((a) => ownerOptionLabel(a) === displayLabel)?.message ||
    displayLabel;

  const headers = useCallback(() => {
    const base = ownerHeaders?.() ?? {};
    const h: Record<string, string> = { 'Content-Type': 'application/json', ...base };
    if (!h.Authorization || !h['X-Company-Id']) {
      const tokens = auth.getTokens();
      const companyId = localStorage.getItem('company_id');
      if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
      if (companyId) h['X-Company-Id'] = companyId;
    }
    return h;
  }, [ownerHeaders]);

  const runMessage = async (userMsg: string) => {
    if (!userMsg.trim() || loading) return;
    setInput('');
    setError(null);
    setChangeSet(null);
    const nextHistory = [...messages, { role: 'user' as const, content: userMsg }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await fetch('/api/owner/assistant', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ message: userMsg, language, history: messages }),
      });
      const data = await res.json();
      if (res.status === 402 && data.code === 'AI_ALLOWANCE_EXCEEDED') {
        setAllowanceBlock({
          monthlyLimit: data.usage.monthlyLimit,
          monthlyUsed: data.usage.monthlyUsed,
          creditBalance: data.usage.creditBalance,
          upgradeHint: data.upgradeHint,
        });
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setAllowanceBlock(null);
      setMessages([...nextHistory, { role: 'assistant', content: data.reply }]);
      setLastAssistant(data.reply);
      setPreviewReply(data.reply);
      setChangeSet(data.changeSet);
      if (data.hint) setHint(data.hint);
      if (data.quickReplies?.length) setQuickReplies(data.quickReplies);
      dispatchAiUsageRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const send = (message: string) => void runMessage(message);

  const apply = async () => {
    if (!changeSet) return;
    setDeploying(true);
    setError(null);
    try {
      const res = await fetch('/api/owner/apply', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ changeSet }),
      });
      const data = await res.json();
      if (res.status === 402 && data.code === 'AI_ALLOWANCE_EXCEEDED') {
        setAllowanceBlock({
          monthlyLimit: data.usage.monthlyLimit,
          monthlyUsed: data.usage.monthlyUsed,
          creditBalance: data.usage.creditBalance,
          upgradeHint: data.upgradeHint,
        });
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Apply failed');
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
      setError(e instanceof Error ? e.message : 'Apply failed');
    } finally {
      setDeploying(false);
    }
  };

  if (demoPreview) {
    return <OwnerAiEditorDemoPreview />;
  }

  return (
    <Card className="mx-auto max-w-3xl overflow-hidden">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-lg">AI site editor</CardTitle>
            <p className="text-sm text-[var(--muted)]">
              Update copy, colours, layout, products, or blog posts. Saved site data stays in English.
            </p>
          </div>
          <AiUsageRingLive language={language} size="sm" ownerHeaders={headers} className="shrink-0" />
        </div>
      </CardHeader>
      <CardContent className="space-y-0 p-0">
        {allowanceBlock && (
          <div className="px-4 pt-4">
            <AiAllowanceBanner usage={allowanceBlock} />
          </div>
        )}
        <ChatQuickOptions
          hint={hint}
          options={quickReplies.map((a) => ({
            label: ownerOptionLabel(a),
          }))}
          variant="cards"
          disabled={loading || deploying}
          onPick={(msg) => void runMessage(msg)}
          resolveMessage={resolveOwnerPick}
        />
        <div className="space-y-4 px-6 pb-6">
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--accent-soft)]/30 p-3 text-sm">
            {messages.length === 0 && (
              <p className="text-[var(--muted)]">{OWNER_OPTIONS_HINT}</p>
            )}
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
            placeholder="Or type your own request…"
            language={language}
            trailing={
              <>
                <VoiceChatControls
                  languageCode={language}
                  onTranscript={(t) => setInput((prev) => (prev ? `${prev} ${t}` : t))}
                  speakEnabled={speak}
                  onSpeakEnabledChange={setSpeak}
                  lastAssistantText={lastAssistant}
                />
                <Button type="submit" disabled={loading || !input.trim()}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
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
          {previewReply && !changeSet && (
            <p className="text-sm text-[var(--muted)]">{previewReply}</p>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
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
      <CardContent className="space-y-0 p-0">
        <ChatQuickOptions
          hint={OWNER_OPTIONS_HINT}
          options={OWNER_QUICK_ACTIONS.map((a) => ({
            label: a.description ? `${a.label} — ${a.description}` : a.label,
          }))}
          variant="cards"
          onPick={() => {}}
        />
        <div className="space-y-4 px-6 pb-6">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
            <p className="font-medium">Preview — Set brand colour to #059669</p>
            <div className="mt-3 flex gap-2">
              <Button type="button">Apply & deploy</Button>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}