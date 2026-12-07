'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const SECRET_KEY = 'sitebuilder_platform_admin_secret';

type ChangeRequest = {
  id: string;
  createdAt: string;
  prompt: string;
  repo: string;
  status: string;
  agentUrl?: string;
  prUrl?: string;
  modelUsed?: string;
  error?: string;
};

export function PlatformChangeRequestsClient() {
  const [secret, setSecret] = useState('');
  const [savedSecret, setSavedSecret] = useState('');
  const [prompt, setPrompt] = useState('');
  const [repo, setRepo] = useState<'site-builder-testing' | 'site-builder-new'>(
    'site-builder-testing'
  );
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [cursorConfigured, setCursorConfigured] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem(SECRET_KEY);
    if (stored) {
      setSavedSecret(stored);
      setSecret(stored);
    }
  }, []);

  const headers = useCallback((): HeadersInit => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (savedSecret) h.Authorization = `Bearer ${savedSecret}`;
    return h;
  }, [savedSecret]);

  const load = useCallback(async () => {
    if (!savedSecret) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/platform/change-requests', { headers: headers() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load requests');
      setRequests(data.requests || []);
      setCursorConfigured(Boolean(data.cursorApiConfigured));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Load failed');
    } finally {
      setLoading(false);
    }
  }, [headers, savedSecret]);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 20000);
    return () => window.clearInterval(t);
  }, [load]);

  const saveSecret = () => {
    const trimmed = secret.trim();
    if (!trimmed) return;
    sessionStorage.setItem(SECRET_KEY, trimmed);
    setSavedSecret(trimmed);
  };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/platform/change-requests', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ prompt, repo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submit failed');
      setPrompt('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submit failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 pt-12">
      <div>
        <h1 className="text-2xl font-semibold">Request a change</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Platform admin only (Jody). Launches a Cursor Cloud Agent on a new branch and opens a PR.
          Site owners cannot access this page without the platform secret.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Platform admin secret</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <input
            type="password"
            className="min-w-[240px] flex-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            placeholder="PLATFORM_ADMIN_SECRET"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
          />
          <Button type="button" variant="outline" onClick={saveSecret}>
            Unlock
          </Button>
        </CardContent>
      </Card>

      {savedSecret && cursorConfigured === false && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          CURSOR_API_KEY is not configured on this deployment. Add it in Vercel to launch agents.
        </p>
      )}

      {savedSecret && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">New request</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              className="min-h-[120px] w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
              placeholder="Describe the change you want the cloud agent to make…"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <label className="flex flex-wrap items-center gap-2 text-sm">
              Target repo
              <select
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1"
                value={repo}
                onChange={(e) =>
                  setRepo(e.target.value as 'site-builder-testing' | 'site-builder-new')
                }
              >
                <option value="site-builder-testing">site-builder-testing (default)</option>
                <option value="site-builder-new">site-builder-new</option>
              </select>
            </label>
            <Button
              type="button"
              disabled={submitting || cursorConfigured === false || prompt.trim().length < 12}
              onClick={() => void submit()}
            >
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Launch cloud agent
            </Button>
          </CardContent>
        </Card>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {savedSecret && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Requests</CardTitle>
            <Button type="button" size="sm" variant="ghost" onClick={() => void load()}>
              <RefreshCw className="mr-1 h-4 w-4" /> Refresh
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading && requests.length === 0 && (
              <p className="text-sm text-[var(--muted)]">Loading…</p>
            )}
            {requests.length === 0 && !loading && (
              <p className="text-sm text-[var(--muted)]">No requests yet.</p>
            )}
            {requests.map((r) => (
              <div key={r.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
                <p className="text-xs text-[var(--muted)]">
                  {new Date(r.createdAt).toLocaleString()} · {r.repo} · {r.status}
                  {r.modelUsed ? ` · ${r.modelUsed}` : ''}
                </p>
                <p className="mt-2 whitespace-pre-wrap">{r.prompt}</p>
                {r.error && <p className="mt-2 text-red-600">{r.error}</p>}
                <div className="mt-2 flex flex-wrap gap-3">
                  {r.agentUrl && (
                    <a
                      href={r.agentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                    >
                      Agent <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {r.prUrl && (
                    <a
                      href={r.prUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                    >
                      Pull request <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}