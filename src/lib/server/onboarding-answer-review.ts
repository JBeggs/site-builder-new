import type { OnboardingState } from '@/lib/onboarding/types';
import type { AnswerFixProposal } from '@/lib/onboarding/onboarding-answer-review-types';
import { ruleBasedAnswerFixes } from '@/lib/onboarding/onboarding-answer-audit';
import { aiConfigured, chatCompletion } from './ai-client';
import { redactStateForAiPrompt } from '@/lib/onboarding/onboarding-chat-sanitize';
import { coerceAnswerReviewProposalValue } from '@/lib/onboarding/onboarding-answer-review-values';

export type AnswerReviewAiStatus = 'none' | 'ok' | 'failed';

export type AnswerReviewBuildResult = {
  proposals: AnswerFixProposal[];
  usedOwnerAiAllowance: boolean;
  aiStatus: AnswerReviewAiStatus;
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
  return (parsed.fixes || []).map((f, i) => ({
    id: `ai-${i}`,
    source: 'ai' as const,
    field: f.field,
    fieldLabel: f.fieldLabel,
    currentValue: coerceAnswerReviewProposalValue(f.currentValue, f.field),
    suggestedValue: coerceAnswerReviewProposalValue(f.suggestedValue, f.field),
    reason: f.reason || 'Suggested improvement',
  }));
}

export async function buildAnswerReviewProposals(
  state: OnboardingState
): Promise<AnswerReviewBuildResult> {
  const rules = ruleProposals(state);

  if (process.env.E2E_ANSWER_REVIEW_RULES_ONLY === '1' || !aiConfigured()) {
    return { proposals: rules, usedOwnerAiAllowance: false, aiStatus: 'none' };
  }

  const aiFixes = await aiAnswerProposals(state);
  return {
    proposals: mergeProposals(rules, aiFixes),
    usedOwnerAiAllowance: false,
    aiStatus: 'ok',
  };
}