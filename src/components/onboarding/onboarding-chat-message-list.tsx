'use client';

import { Loader2 } from 'lucide-react';
import type { ChatMessage } from '@/lib/onboarding/types';
import { cn } from '@/lib/utils';

export function OnboardingChatMessageList({
  messages,
  loading,
  bottomRef,
}: {
  messages: ChatMessage[];
  loading: boolean;
  bottomRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="flex-1 space-y-4 overflow-y-auto scroll-smooth px-4 py-4">
      {messages.map((m) => (
        <MessageBubble key={m.id} role={m.role} content={m.content} />
      ))}
      {loading && (
        <div
          className="flex items-center gap-2 text-sm text-[var(--muted)]"
          aria-live="polite"
        >
          <span className="flex gap-1">
            <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:0ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:300ms]" />
          </span>
          <Loader2 className="h-4 w-4 animate-spin opacity-70" />
          <span>Thinking…</span>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}

function MessageBubble({ role, content }: { role: string; content: string }) {
  const isUser = role === 'user';
  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[min(85%,28rem)] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm',
          isUser
            ? 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]'
            : 'border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 to-white/90 text-[var(--foreground)] dark:border-indigo-900/50 dark:from-indigo-950/40 dark:to-[var(--surface)]'
        )}
      >
        <p className="whitespace-pre-wrap">{content.replace(/\*\*/g, '')}</p>
      </div>
    </div>
  );
}