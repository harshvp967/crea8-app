'use client';

import clsx from 'clsx';
import { HugeIcon } from '@gitroom/frontend/components/icons/hugeicons';
import { SegmentedControl } from '@gitroom/frontend/components/ui/segmented-control';
import { stkBadgeAcc, stkCard, stkPrimary } from '@gitroom/frontend/components/stalker/stalker.chrome';
import {
  PAID_TIERS,
  PLANS,
  planFeatureLines,
  type BillingPeriod,
  type PaidTier,
  type PlanConfig,
  type PlanTier,
} from '@gitroom/nestjs-libraries/database/prisma/subscriptions/billing.config';
import { isExactCurrentPlan } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/billing.view';

// planFeatureLines does not include this row. Show it only when the plan
// flag is on. A missing flag stays off. There is no per-plan image count.
function showsAiImages(plan: PlanConfig) {
  return (plan as { imageGenerator?: boolean }).imageGenerator === true;
}

function planLines(plan: PlanConfig) {
  // 10,000 webhooks is the plan table's "no real limit" value.
  const lines = planFeatureLines(plan).map((line) =>
    line === '10,000 webhooks' ? 'Unlimited webhooks' : line
  );
  if (!showsAiImages(plan)) {
    return lines;
  }
  const next = [...lines];
  const afterAiPost = next.indexOf('AI post');
  next.splice(afterAiPost === -1 ? next.length : afterAiPost + 1, 0, 'AI images');
  return next;
}

// The first plan lists everything. Each later plan lists only what it adds
// or raises over the plan before it, under "Everything in X, plus:".
export function cardLines(plan: PlanConfig, previous?: PlanConfig) {
  const lines = planLines(plan);
  if (!previous) {
    return { lead: '', lines };
  }
  const before = new Set(planLines(previous));
  return {
    lead: `Everything in ${previous.displayName}, plus:`,
    lines: lines.filter((line) => !before.has(line)),
  };
}

export function PricingSection({
  period,
  busy,
  allowTrial,
  trialDays,
  currentTier,
  currentPeriod,
  onPeriod,
  onChoose,
}: {
  period: BillingPeriod;
  busy: boolean;
  allowTrial: boolean;
  trialDays: number;
  currentTier?: PlanTier | null;
  currentPeriod?: BillingPeriod | null;
  onPeriod: (period: BillingPeriod) => void;
  onChoose: (tier: PaidTier) => void;
}) {
  return (
    <div data-billing-state="plan_picker" className="billing-plans flex w-full flex-col items-center gap-[20px]">
      <SegmentedControl
        className="settings-seg"
        variant="pill"
        aria-label="Monthly or yearly"
        value={period}
        onValueChange={(value) => {
          if (value === 'MONTHLY' || value === 'YEARLY') {
            onPeriod(value);
          }
        }}
        options={[
          { value: 'MONTHLY', label: 'Monthly' },
          { value: 'YEARLY', label: 'Yearly' },
        ]}
      />
      <div className="grid w-full grid-cols-1 items-stretch gap-[12px] c8-tablet:grid-cols-2 c8-desktop:grid-cols-4">
        {PAID_TIERS.map((tier, index) => {
          const plan = PLANS[tier];
          const card = cardLines(plan, index > 0 ? PLANS[PAID_TIERS[index - 1]] : undefined);
          const price = period === 'YEARLY' ? plan.yearPriceUsd : plan.monthPriceUsd;
          const recommended = tier === 'PRO';
          const isCurrent = isExactCurrentPlan({
            currentTier,
            currentPeriod,
            tier,
            period,
          });
          return (
            <article key={tier} data-plan={tier} className={clsx(stkCard, 'flex h-full flex-col gap-[14px]')}>
              <div className="flex min-h-[26px] flex-wrap items-center justify-between gap-[8px]">
                <h2 className="whitespace-normal">{plan.displayName}</h2>
                <span className={clsx(stkBadgeAcc, 'billing-recommend', !recommended && 'invisible')} aria-hidden={!recommended}>
                  Recommended
                </span>
              </div>
              <p className="m-0">
                <span className="lib-metric-value">${price}</span>
                <span className="lib-metric-label">{period === 'YEARLY' ? ' / year' : ' / month'}</span>
              </p>
              <button
                type="button"
                className={clsx(stkPrimary, 'w-full')}
                disabled={busy || isCurrent}
                onClick={() => {
                  if (!isCurrent) onChoose(tier);
                }}
              >
                {isCurrent
                  ? 'Current plan'
                  : busy
                    ? 'Loading…'
                    : allowTrial
                      ? `Start ${trialDays}-day trial`
                      : `Choose ${plan.displayName}`}
              </button>
              {card.lead ? <p className="m-0 text-[14px] font-[600]">{card.lead}</p> : null}
              <ul className="m-0 flex list-none flex-col gap-[8px] p-0">
                {card.lines.map((line) => (
                  <li key={line} className="flex items-start gap-[8px] text-[14px]">
                    <HugeIcon name="check" size={16} className="shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
