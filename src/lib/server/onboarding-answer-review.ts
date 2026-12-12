import type { OnboardingState } from '@/lib/onboarding/types';
import type { AnswerFixProposal } from '@/lib/onboarding/onboarding-answer-review-types';
import { ruleBasedAnswerFixes } from '@/lib/onboarding/onboarding-answer-audit';
import { contactIsPhoneOnly } from '@/lib/onboarding/onboarding-contact';
import { aiConfigured, chatCompletion } from './ai-client';
import { redactStateForAiPrompt } from '@/lib/onboarding/onboarding-chat-sanitize';
import { coerceAnswerReviewProposalValue } from '@/lib/onboarding/onboarding-answer-review-values';
import { answerReviewFieldLabel } from '@/lib/onboarding/answer-review-copy';
import { isKnownAnswerReviewField } from '@/lib/onboarding/answer-review-fields';

export type AnswerReviewAiStatus = 'none' | 'ok' | 'failed';

export type AnswerReviewBuildResult = {
  proposals: AnswerFixProposal[];
  usedOwnerAiAllowance: boolean;
  aiStatus: AnswerReviewAiStatus;
  /** Present when proposals were dropped (superuser debug). */
  debugNotes?: string[];
};

function mergeProposals(...lists: AnswerFixProposal[][]): AnswerFixProposal[] {
  const seen = new Set<string>();
  const out: AnswerFixProposal[] = [];
  for (const list of lists) {
    for (const p of list) {
      const key = `${p.field}:${p.currentValue}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...p, id: `fix-${out.length + 1}` });
    }
  }
  return out;
}

function ruleProposals(state: OnboardingState): AnswerFixProposal[] {
  return ruleBasedAnswerFixes(state);
}

async function aiAnswerProposals(state: OnboardingState): Promise<AnswerFixProposal[]> {
  const system = `You review onboarding form answers for a South African small-business site builder.
Return JSON: { "fixes": [ { "field", "fieldLabel", "currentValue", "suggestedValue", "reason" } ] }
Only propose fixes you are confident about: typos, wrong field content (e.g. password text in name), invalid emails/phones/URLs, inconsistencies, missing required page copy.
Never suggest adding or changing contactEmail when the owner chose phone-only contact (contactPhone set, contactEmail empty).
Do not propose changing password. Max 8 fixes. Field paths: companyName, email, contactEmail, contactPhone, social.instagram, pageContent.about, featureConsent keys.`;

  const { content } = await chatCompletion({
    system,
    messages: [
      {
        role: 'user',
        content: JSON.stringify(redactStateForAiPrompt(state), null, 2),
      },
    ],
    jsonMode: true,
  });

  const parsed = JSON.parse(content) as {
    fixes?: {
      field: string;
      fieldLabel: string;
      currentValue: string;
      suggestedValue: string;
      reason: string;
    }[];
  };
  const lang = state.chatLanguage;
  return (parsed.fixes || [])
    .filter((f) => isKnownAnswerReviewField(f.field))
    .map((f, i) => ({
      id: `ai-${i}`,
      source: 'ai' as const,
      field: f.field,
      fieldLabel: f.fieldLabel?.trim() || answerReviewFieldLabel(lang, f.field),
      currentValue: coerceAnswerReviewProposalValue(f.currentValue, f.field),
      suggestedValue: coerceAnswerReviewProposalValue(f.suggestedValue, f.field),
      reason: f.reason || 'Suggested improvement',
    }));
}

function dropContactEmailProposalsWhenPhoneOnly(
  state: OnboardingState,
  proposals: AnswerFixProposal[]
): { proposals: AnswerFixProposal[]; debugNotes: string[] } {
  if (!contactIsPhoneOnly(state)) {
    return { proposals, debugNotes: [] };
  }
  const dropped = proposals.filter((p) => p.field === 'contactEmail');
  if (!dropped.length) {
    return { proposals, debugNotes: [] };
  }
  const note = `Dropped ${dropped.length} contactEmail proposal(s): phone-only contact choice.`;
  return {
    proposals: proposals.filter((p) => p.field !== 'contactEmail'),
    debugNotes: [note],
  };
}

export async function buildAnswerReviewProposals(
  state: OnboardingState
): Promise<AnswerReviewBuildResult> {
  if (!aiConfigured()) {
    throw new Error('Answer review requires AI configuration (AI_API_KEY is not set).');
  }

  const rules = ruleProposals(state);
  const aiFixes = await aiAnswerProposals(state);
  const merged = mergeProposals(rules, aiFixes);
  const filtered = dropContactEmailProposalsWhenPhoneOnly(state, merged);
  if (filtered.debugNotes.length) {
    console.info('[answer-review]', filtered.debugNotes.join(' '));
  }
  return {
    proposals: filtered.proposals,
    usedOwnerAiAllowance: false,
    aiStatus: 'ok',
    debugNotes: filtered.debugNotes.length ? filtered.debugNotes : undefined,
  };
}