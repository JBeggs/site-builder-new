'use client';

import { Loader2, Rocket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { OnboardingColorPicker } from '@/components/onboarding/onboarding-color-picker';
import { OnboardingLayoutPicker } from '@/components/onboarding/onboarding-layout-picker';
import { formatPaidExtrasSummary } from '@/lib/onboarding/onboarding-pricing';
import { FEATURE_CONSENT_CATALOG } from '@/lib/commerce/feature-consent';
import type { OnboardingState, PageContentKey } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { featureConsentExplanation } from '@/lib/i18n/feature-consent-copy';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { StoreLayoutId } from '@/lib/site-config';
import { cn } from '@/lib/utils';

export function OnboardingReviewPanel({
  lang,
  state,
  onChange,
  onBack,
  onLaunch,
  launching,
  error,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  onBack: () => void;
  onLaunch: () => void;
  launching: boolean;
  error: string | null;
}) {
  const page = (key: PageContentKey) => state.pageContent?.[key];
  const scripted = asScriptedChatLang(lang);

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black/40 backdrop-blur-sm p-4 pt-16">
      <Card className="mx-auto max-w-4xl border-[var(--border)] shadow-xl">
        <CardHeader className="border-b border-[var(--border)] bg-[var(--surface)]">
          <CardTitle className="text-xl">{uiString(lang, 'reviewTitle')}</CardTitle>
          <p className="text-sm text-[var(--muted)]">{uiString(lang, 'reviewSubtitle')}</p>
        </CardHeader>
        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="grid gap-4 lg:grid-cols-[1fr_200px]">
            <div className="space-y-4">
              <ReviewSection title={uiString(lang, 'reviewSectionBusiness')}>
                <Field label={uiString(lang, 'companyName')} value={state.companyName} onChange={(v) => onChange({ ...state, companyName: v })} />
                <Field label={uiString(lang, 'whatYouSell')} textarea value={state.whatYouSell} onChange={(v) => onChange({ ...state, whatYouSell: v, description: v })} />
                <Field label={uiString(lang, 'reviewIdealCustomers')} value={state.targetCustomers} onChange={(v) => onChange({ ...state, targetCustomers: v })} />
                <Field label={uiString(lang, 'reviewTone')} value={state.toneOfVoice} onChange={(v) => onChange({ ...state, toneOfVoice: v })} />
                <Field label={uiString(lang, 'reviewUnique')} textarea value={state.uniqueSellingPoints} onChange={(v) => onChange({ ...state, uniqueSellingPoints: v })} />
                <Field label={uiString(lang, 'reviewServiceArea')} value={state.serviceArea} onChange={(v) => onChange({ ...state, serviceArea: v })} />
                <Field label={uiString(lang, 'reviewHours')} value={state.openingHours} onChange={(v) => onChange({ ...state, openingHours: v })} />
                <Field label={uiString(lang, 'reviewPrimaryCta')} value={state.primaryCta} onChange={(v) => onChange({ ...state, primaryCta: v })} />
              </ReviewSection>

              <ReviewSection title={uiString(lang, 'reviewSectionBrand')}>
                <OnboardingColorPicker
                  state={state}
                  lang={lang}
                  onConfirm={({ primary, accent, paletteId }) => {
                    onChange({
                      ...state,
                      brandColor: primary,
                      secondaryColor: accent,
                      selectedPaletteId: paletteId,
                      brandColorsConfirmed: true,
                    });
                  }}
                />
                <OnboardingLayoutPicker
                  state={state}
                  lang={lang}
                  onConfirm={({ layout, headerVariant, footerVariant }) => {
                    onChange({
                      ...state,
                      layout,
                      headerVariant,
                      footerVariant,
                      layoutConfirmed: true,
                    });
                  }}
                />
              </ReviewSection>

              <ReviewSection title={uiString(lang, 'reviewSectionPages')}>
                {(['about', 'contact', 'shop'] as const).map((key) => (
                  <PageHeroEditor
                    key={key}
                    title={key}
                    hero={page(key)}
                    onChange={(hero) =>
                      onChange({
                        ...state,
                        pageContent: { ...state.pageContent, [key]: hero },
                        ...(key === 'about' && hero.intro ? { aboutContent: hero.intro } : {}),
                      })
                    }
                  />
                ))}
              </ReviewSection>

              <ReviewSection title={uiString(lang, 'reviewSectionLocation')}>
                <Field label={uiString(lang, 'address')} value={state.addressLine} onChange={(v) => onChange({ ...state, addressLine: v })} />
                <Field label={uiString(lang, 'contactEmail')} value={state.contactEmail || state.email} onChange={(v) => onChange({ ...state, contactEmail: v })} />
                <Field label={uiString(lang, 'reviewPhone')} value={state.contactPhone} onChange={(v) => onChange({ ...state, contactPhone: v })} />
              </ReviewSection>

              <ReviewSection title={uiString(lang, 'reviewSectionFeatures')}>
                <ul className="space-y-1 text-sm">
                  {FEATURE_CONSENT_CATALOG.filter((f) => {
                    if (f.commerceOnly && state.siteMode === 'news') return false;
                    if (f.newsOnly && state.siteMode !== 'news') return false;
                    return true;
                  }).map((f) => {
                    const accepted = state.featureConsent?.[f.id] === true;
                    const answered = state.featureConsent?.[f.id] !== undefined;
                    return (
                      <li key={f.id} className="flex justify-between gap-2">
                        <span>{featureConsentExplanation(scripted, f.id).title}</span>
                        <span className={accepted ? 'text-emerald-600' : 'text-[var(--muted)]'}>
                          {!answered
                            ? uiString(lang, 'featureStatusNotAsked')
                            : accepted
                              ? uiString(lang, 'featureStatusOn')
                              : uiString(lang, 'featureStatusOff')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </ReviewSection>

              <ReviewSection title="Plan & payments">
                <Field label={uiString(lang, 'ownerEmail')} value={state.email} onChange={(v) => onChange({ ...state, email: v, accessToken: undefined, backendCompanyId: undefined })} />
                <Field label={uiString(lang, 'ownerPassword')} password value={state.password} onChange={(v) => onChange({ ...state, password: v, accessToken: undefined })} />
                {formatPaidExtrasSummary(state) && (
                  <div className="whitespace-pre-wrap rounded-lg border border-indigo-100 bg-indigo-50/80 p-3 text-sm text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-100">
                    {formatPaidExtrasSummary(state)!.replace(/\*\*/g, '')}
                  </div>
                )}
              </ReviewSection>
            </div>
            <LivePreviewThumb state={state} />
          </div>

          <div className="flex flex-wrap gap-3 border-t border-[var(--border)] pt-4">
            <Button variant="outline" onClick={onBack}>
              {uiString(lang, 'backToChat')}
            </Button>
            <Button className="gap-2" onClick={onLaunch} disabled={launching}>
              {launching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
              {uiString(lang, 'launch')}
            </Button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function ReviewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">{title}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  textarea,
  password,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  textarea?: boolean;
  password?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="text-[var(--muted)]">{label}</span>
      {textarea ? (
        <Textarea className="mt-1" value={value || ''} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input
          className="mt-1"
          type={password ? 'password' : 'text'}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

function PageHeroEditor({
  title,
  hero,
  onChange,
}: {
  title: string;
  hero?: { title?: string; heading?: string; intro?: string };
  onChange: (hero: { title?: string; heading?: string; intro?: string }) => void;
}) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--border)] p-3">
      <p className="mb-2 text-xs font-semibold capitalize">{title} page</p>
      <Field label="Page title" value={hero?.title} onChange={(v) => onChange({ ...hero, title: v })} />
      <Field label="Hero heading" value={hero?.heading} onChange={(v) => onChange({ ...hero, heading: v })} />
      <Field label="Intro" textarea value={hero?.intro} onChange={(v) => onChange({ ...hero, intro: v })} />
    </div>
  );
}

function LivePreviewThumb({ state }: { state: OnboardingState }) {
  const layout = (state.layout || 'modern') as StoreLayoutId;
  const color = state.brandColor || '#4F46E5';
  return (
    <div className="hidden lg:block">
      <p className="mb-2 text-xs font-medium text-[var(--muted)]">Live preview</p>
      <div className="overflow-hidden rounded-xl border border-[var(--border)] shadow-md">
        <div className="px-2 py-1.5 text-[10px] font-semibold text-white" style={{ backgroundColor: color }}>
          {state.companyName || 'Site'}
        </div>
        <div className="space-y-2 p-2">
          <div className={cn('h-8 rounded', layout === 'minimal' && 'rounded-none')} style={{ backgroundColor: color + '44' }} />
          <div className={cn('grid gap-1', layout === 'classic' ? 'grid-cols-4' : 'grid-cols-2')}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-6 rounded bg-[var(--muted)]/20" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}