'use client';

import { useCallback, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { VoiceChatControls } from '@/components/chat/voice-chat-controls';
import type { OwnerChangeSet } from '@/lib/server/owner-change-schema';
import { auth } from '@/lib/api';

type Msg = { role: 'user' | 'assistant'; content: string };

export function OwnerAiEditor({
  language = 'en',
  demoPreview = false,
}: {
  language?: string;
  demoPreview?: boolean;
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

  const headers = useCallback(() => {
    const tokens = auth.getTokens();
    const companyId = localStorage.getItem('company_id');
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
    if (companyId) h['X-Company-Id'] = companyId;
    return h;
  }, []);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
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
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setMessages([...nextHistory, { role: 'assistant', content: data.reply }]);
      setLastAssistant(data.reply);
      setPreviewReply(data.reply);
      setChangeSet(data.changeSet);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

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
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <CardTitle className="text-lg">AI site editor</CardTitle>
        <p className="text-sm text-gray-600">
          Ask in plain language to update copy, colours, layout, products, or blog posts. Site data is saved in English.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border bg-gray-50 p-3 text-sm">
          {messages.length === 0 && (
            <p className="text-gray-500">Try: &quot;Set brand colour to #059669&quot; or &quot;Add blog post: Summer sale: Big discounts this week&quot;</p>
          )}
          {messages.map((m, i) => (
            <p key={i} className={m.role === 'user' ? 'text-right text-indigo-700' : 'text-gray-800'}>
              {m.content}
            </p>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe the change…"
            disabled={loading || deploying}
          />
          <VoiceChatControls
            languageCode={language}
            onTranscript={(t) => setInput((prev) => (prev ? `${prev} ${t}` : t))}
            speakEnabled={speak}
            onSpeakEnabledChange={setSpeak}
            lastAssistantText={lastAssistant}
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
        {changeSet && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="font-medium text-amber-900">Preview — {changeSet.summary}</p>
            <pre className="mt-2 max-h-40 overflow-auto text-xs text-amber-950">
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
        {previewReply && !changeSet && <p className="text-sm text-gray-600">{previewReply}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </CardContent>
    </Card>
  );
}

function OwnerAiEditorDemoPreview() {
  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <CardTitle className="text-lg">AI site editor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-600">Try: Set brand colour to #059669</p>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-medium text-amber-900">Preview — Set brand colour to #059669</p>
          <pre className="mt-2 text-xs text-amber-950">{`{
  "summary": "Set brand colour to #059669",
  "siteConfig": { "brandColor": "#059669" }
}`}</pre>
          <div className="mt-3 flex gap-2">
            <Button type="button">Apply & deploy</Button>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}