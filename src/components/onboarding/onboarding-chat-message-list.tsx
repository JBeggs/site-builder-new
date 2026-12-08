'use client';

import { Loader2 } from 'lucide-react';
import type { ChatMessage } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { OnboardingPricingPlanCards } from '@/components/onboarding/onboarding-pricing-plan-cards';
import { cn } from '@/lib/utils';
import { displayUserChatContent } from '@/lib/onboarding/onboarding-user-message';
import { readOnboardingImageAttachment } from '@/lib/onboarding/onboarding-image-attachments';
import { imageUploadChatLabel } from '@/lib/onboarding/onboarding-image-upload-turn';
import type { OnboardingPhase } from '@/lib/onboarding/types';

export function OnboardingChatMessageList({
  messages,
  loading,
  brandImageWorking,
  chatLanguage,
  phase,
  className,
}: {
  messages: ChatMessage[];
  loading: boolean;
  brandImageWorking?: boolean;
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
      {(loading || brandImageWorking) && (
        <div
          className="flex items-center gap-2 text-sm text-[var(--muted)]"
          aria-live="polite"
          aria-busy="true"
        >
          <span className="flex gap-1">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:0ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:300ms]" />
          </span>
          <Loader2 className="h-4 w-4 animate-spin opacity-80 text-[var(--brand)]" />
          <span>
            {brandImageWorking
              ? uiString(chatLanguage, 'brandImageChatWorking')
              : 'Thinking…'}
          </span>
        </div>
      )}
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
  const attachmentSrc = message.imageAttachmentId
    ? readOnboardingImageAttachment(message.imageAttachmentId)
    : undefined;
  const visibleContent = isUser
    ? message.imageAttachmentKind
      ? imageUploadChatLabel(chatLanguage, message.imageAttachmentKind)
      : displayUserChatContent(message.content, chatLanguage, phase)
    : message.content;
  const paragraphs = formatAssistantParagraphs(visibleContent);
  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[min(92%,32rem)] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm',
          isUser
            ? 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--foreground)]'
            : 'border border-[var(--chip-border)] bg-[var(--accent-soft)] text-[var(--foreground)] dark:bg-[var(--surface-elevated)]'
        )}
      >
        {attachmentSrc ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- local data URL thumbnail */}
            <img
              src={attachmentSrc}
              alt=""
              className="h-14 w-14 shrink-0 rounded-md border border-[var(--border)] object-cover"
            />
            <p className="font-medium text-[var(--foreground)]">{paragraphs[0]}</p>
          </div>
        ) : (
          paragraphs.map((p, i) => (
            <p key={i} className={cn('whitespace-pre-wrap', i > 0 && 'mt-2')}>
              {p.replace(/\*\*/g, '')}
            </p>
          ))
        )}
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