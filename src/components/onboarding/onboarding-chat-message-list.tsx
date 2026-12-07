'use client';

import { Loader2 } from 'lucide-react';
import type { ChatMessage } from '@/lib/onboarding/types';
import { OnboardingPricingPlanCards } from '@/components/onboarding/onboarding-pricing-plan-cards';
import { cn } from '@/lib/utils';
import { displayUserChatContent } from '@/lib/onboarding/onboarding-user-message';
import type { OnboardingPhase } from '@/lib/onboarding/types';

export function OnboardingChatMessageList({
  messages,
  loading,
  bottomRef,
  chatLanguage,
  phase,
  className,
}: {
  messages: ChatMessage[];
  loading: boolean;
  bottomRef: React.RefObject<HTMLDivElement | null>;
  chatLanguage?: string;
  phase?: OnboardingPhase;
  /** When nested in a parent scroll container, omit overflow here. */
  className?: string;
}) {
  return (
    <div className={cn('space-y-4 px-4 py-4', className)}>
      {messages.map((m) => (
        <MessageBubble
          key={m.id}
          role={m.role}
          message={m}
          chatLanguage={chatLanguage}
          phase={phase}
        />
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

function MessageBubble({
  role,
  message,
  chatLanguage,
  phase,
}: {
  role: string;
  message: ChatMessage;
  chatLanguage?: string;
  phase?: OnboardingPhase;
}) {
  const isUser = role === 'user';
  const visibleContent = isUser
    ? displayUserChatContent(message.content, chatLanguage, phase)
    : message.content;
  const paragraphs = formatAssistantParagraphs(visibleContent);
  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[min(92%,32rem)] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm',
          isUser
            ? 'border border-slate-200/80 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100'
            : 'border border-indigo-100/90 bg-gradient-to-br from-indigo-50 via-white to-slate-50 text-[var(--foreground)] shadow-sm dark:border-indigo-900/40 dark:from-indigo-950/50 dark:via-[var(--surface)] dark:to-slate-950/40'
        )}
      >
        {paragraphs.map((p, i) => (
          <p key={i} className={cn('whitespace-pre-wrap', i > 0 && 'mt-2')}>
            {p.replace(/\*\*/g, '')}
          </p>
        ))}
        {!isUser && message.embedPricingPlans && (
          <OnboardingPricingPlanCards
            language={chatLanguage}
            plans={message.pricingPlans}
            lead={message.pricingPlansLead}
          />
        )}
      </div>
    </div>
  );
}

function formatAssistantParagraphs(content: string): string[] {
  const trimmed = content.trim();
  if (!trimmed) return [''];
  return trimmed.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
}