'use client';

import { ReactNode } from 'react';
import { BillingButton, BillingHeading } from '@gitroom/frontend/components/billing/billing.shell';
import { BillingOverview, BillingPlanCard, isExactCurrentPlan } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/billing.view';
import { creditCapacity, usagePair, type PlanTier } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/billing.config';
import { HugeIcon } from '@gitroom/frontend/components/icons/hugeicons';
import type { HugeIconName } from '@gitroom/frontend/components/icons/hugeicons/paths';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { AccountBillingSkeleton } from '@gitroom/frontend/components/ui/skeleton';

export function BillingBanner({
  state,
  title,
  children,
}: {
  state: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section data-billing-state={state} className="rounded-[8px] border border-newBorder p-[14px]">
      <BillingHeading as="h3">{title}</BillingHeading>
      {children ? <div className="mt-[6px] text-textItemBlur">{children}</div> : null}
    </section>
  );
}

export function PlanPicker({
  plans,
  period,
  trialDays,
  allowTrial,
  busy,
  currentTier,
  currentPeriod,
  onPeriod,
  onSelect,
}: {
  plans: BillingPlanCard[];
  period: 'MONTHLY' | 'YEARLY';
  trialDays: number;
  allowTrial: boolean;
  busy: boolean;
  currentTier?: PlanTier | null;
  currentPeriod?: 'MONTHLY' | 'YEARLY' | null;
  onPeriod: (period: 'MONTHLY' | 'YEARLY') => void;
  onSelect: (plan: BillingPlanCard) => void;
}) {
  return (
    <section data-billing-state="plan_picker" className="flex flex-col gap-[12px]">
      <BillingHeading as="h1">Choose a plan</BillingHeading>
      <div className="flex gap-[8px]">
        <BillingButton kind={period === 'MONTHLY' ? 'primary' : 'secondary'} onClick={() => onPeriod('MONTHLY')}>
          Monthly
        </BillingButton>
        <BillingButton kind={period === 'YEARLY' ? 'primary' : 'secondary'} onClick={() => onPeriod('YEARLY')}>
          Yearly
        </BillingButton>
      </div>
      <div className="grid gap-[12px] md:grid-cols-2">
        {plans.map((plan) => {
          const isCurrent = isExactCurrentPlan({
            currentTier,
            currentPeriod,
            tier: plan.tier,
            period,
          });
          return (
            <article key={plan.tier} className="rounded-[8px] border border-newBorder p-[14px] flex flex-col gap-[8px]">
              <BillingHeading as="h2">{plan.displayName}</BillingHeading>
              <p className="m-0 text-[20px]">
                ${period === 'YEARLY' ? plan.yearPriceUsd : plan.monthPriceUsd}
                <span className="text-[14px] text-textItemBlur">{period === 'YEARLY' ? ' / year' : ' / month'}</span>
              </p>
              <ul className="m-0 pl-[18px] text-textItemBlur">
                <li>{plan.channels} channels</li>
                <li>{plan.teamMemberLimit == null ? 'Unlimited team members' : `${plan.teamMemberLimit} team member`}</li>
                <li>{plan.monthlyCredits} credits refill monthly</li>
                <li>{plan.stalkerKeywords} Stalker keywords</li>
              </ul>
              <BillingButton
                kind="primary"
                disabled={busy || isCurrent}
                onClick={() => {
                  if (!isCurrent) onSelect(plan);
                }}
              >
                {isCurrent
                  ? 'Current plan'
                  : busy
                    ? 'Loading…'
                    : allowTrial
                      ? `Start ${trialDays}-day trial`
                      : `Choose ${plan.displayName}`}
              </BillingButton>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function CheckoutStatus({
  state,
  onRetry,
  compact = false,
}: {
  state: 'success' | 'failure' | 'pending';
  onRetry?: () => void;
  compact?: boolean;
}) {
  const title =
    state === 'success'
      ? 'Checkout complete'
      : state === 'failure'
        ? 'Checkout was not completed'
        : 'Waiting for checkout';
  const copy = state === 'failure' ? 'No charge was made.' : '';
  return (
    <div className={state === 'failure' || compact ? 'flex w-full justify-center' : 'flex min-h-[50vh] w-full items-center justify-center px-[16px] py-[40px]'}>
      <section
        data-billing-state={state === 'success' ? 'checkout_success' : state === 'failure' ? 'checkout_failure' : 'checkout_pending'}
        className="settings-section account-bill-card flex w-full max-w-[440px] flex-col items-center gap-[12px] text-center"
      >
        <h2 className="account-bill-title">{title}</h2>
        {copy ? <p className="m-0">{copy}</p> : null}
        {onRetry ? (
          <button type="button" className="bg-btnPrimary" onClick={onRetry}>
            {state === 'success' ? 'Continue' : 'Try again'}
          </button>
        ) : null}
      </section>
    </div>
  );
}

const accessUntil = (cancelAt: string | null) =>
  cancelAt ? cancelAt.slice(0, 10) : 'the end of this period';

export function StatusBanners({ overview }: { overview: BillingOverview }) {
  const sub = overview.subscription;
  return (
    <>
      {sub.status === 'trialing' ? (
        <BillingBanner state="trial_active" title="Trial is active">
          {overview.trialDays}-day trial on {sub.displayName}
          {sub.currentPeriodEnd ? `. Renews ${sub.currentPeriodEnd.slice(0, 10)}` : ''}.
        </BillingBanner>
      ) : null}
      {sub.status === 'trial_ended' ? (
        <BillingBanner state="trial_ended" title="Trial ended">
          Choose a plan to keep posting. A second trial is not available.
        </BillingBanner>
      ) : null}
      {sub.status === 'past_due' ? (
        <BillingBanner state="past_due" title="Payment past due">
          Update the payment method to keep this subscription.
        </BillingBanner>
      ) : null}
      {sub.status === 'on_hold' ? (
        <BillingBanner state="past_due" title="Subscription on hold">
          The last payment did not go through. Open the billing portal to fix it.
        </BillingBanner>
      ) : null}
      {sub.status === 'cancelled' ? (
        <BillingBanner state="cancelled" title="Subscription cancelled">
          Paid features are off until you subscribe again.
        </BillingBanner>
      ) : null}
      {sub.status === 'cancel_scheduled' ? (
        <BillingBanner state="cancelled" title="Cancellation scheduled">
          Access continues until {accessUntil(sub.cancelAt)}.
        </BillingBanner>
      ) : null}
      {sub.pendingDisplayName ? (
        <BillingBanner state="downgrade_pending" title="Downgrade pending">
          {sub.displayName} stays in place until the next renewal, then the plan changes to {sub.pendingDisplayName}
          {sub.pendingPeriod ? ` (${sub.pendingPeriod.toLowerCase()})` : ''}.
        </BillingBanner>
      ) : null}
      {overview.grandfathered ? (
        <BillingBanner state="grandfathered" title="Agency is included">
          This workspace stays on Agency. There is nothing to pay.
        </BillingBanner>
      ) : null}
    </>
  );
}

export function CreditsMeter({ overview }: { overview: BillingOverview }) {
  const { monthlyRemaining, monthlyAllowance, packRemaining, total } = overview.credits;
  const width = monthlyAllowance > 0 ? Math.min(100, Math.round((monthlyRemaining / monthlyAllowance) * 100)) : 0;
  return (
    <section data-billing-state="credits_meter" className="rounded-[8px] border border-newBorder p-[14px] flex flex-col gap-[8px]">
      <BillingHeading as="h2">Credits</BillingHeading>
      <p className="m-0">
        {total} available ({monthlyRemaining} monthly, {packRemaining} pack)
      </p>
      <div className="h-[8px] rounded-[8px] bg-newBorder overflow-hidden">
        <div className="h-full" style={{ width: `${width}%`, background: '#00D9FF' }} />
      </div>
      {total <= 0 ? (
        <p className="m-0" data-billing-state="credits_empty">
          You are out of credits.
        </p>
      ) : null}
      {overview.history.length ? (
        <ul className="m-0 pl-[18px]">
          {overview.history.slice(0, 8).map((entry) => (
            <li key={entry.id}>
              {entry.amount > 0 ? '+' : ''}
              {entry.amount} {entry.bucket.toLowerCase()} · {entry.reason}
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-textItemBlur">No credit history yet.</p>
      )}
    </section>
  );
}

export function CreditPacks({
  packs,
  busy,
  error,
  onBuy,
  compact = false,
  locked = false,
}: {
  packs: BillingOverview['packs'];
  busy: string | null;
  error: string;
  onBuy: (key: BillingOverview['packs'][number]['key']) => void;
  compact?: boolean;
  locked?: boolean;
}) {
  const label = (pack: BillingOverview['packs'][number]) => {
    if (busy === pack.key) {
      return 'Opening checkout…';
    }
    return `${pack.credits} credits · $${pack.usd}`;
  };
  const packLabel = (pack: BillingOverview['packs'][number]) =>
    locked ? (
      <>
        <span className="billing-pack-size">{pack.credits} credits</span>
        <span>Available after trial</span>
      </>
    ) : (
      label(pack)
    );
  const buttons = packs.map((pack) =>
    compact ? (
      <button
        key={pack.key}
        type="button"
        className="account-chip billing-pack"
        disabled={locked || busy === pack.key}
        onClick={locked ? undefined : () => onBuy(pack.key)}
      >
        {packLabel(pack)}
      </button>
    ) : (
      <BillingButton key={pack.key} className="billing-pack" kind="primary" disabled={locked || busy === pack.key} onClick={locked ? undefined : () => onBuy(pack.key)}>
        {packLabel(pack)}
      </BillingButton>
    )
  );
  if (compact) {
    return (
      <section data-billing-state="credit_packs" className="settings-section account-bill-card flex flex-col gap-[12px]">
        <h2 className="account-bill-title">Credit packs</h2>
        {error ? <p data-billing-state="credit_pack_error" className="account-bill-empty">{error}</p> : null}
        <div className="account-bill-packs">{buttons}</div>
      </section>
    );
  }
  return (
    <section data-billing-state="credit_packs" className="rounded-[8px] border border-newBorder p-[14px] flex flex-col gap-[8px]">
      <BillingHeading as="h2">Credit packs</BillingHeading>
      {error ? <p data-billing-state="credit_pack_error" className="m-0">{error}</p> : null}
      <div className="flex flex-wrap gap-[8px]">
        {buttons}
      </div>
    </section>
  );
}

export function InvoiceList({
  invoices,
  rows = false,
}: {
  invoices: BillingOverview['invoices'];
  rows?: boolean;
}) {
  if (rows) {
    return (
      <section data-billing-state="invoices" className="settings-section account-bill-card">
        <h2 className="account-bill-title">Invoices</h2>
        {invoices.length === 0 ? (
          <p data-billing-state="invoices_empty" className="account-bill-empty">No invoices yet.</p>
        ) : (
          <ul className="account-bill-lines">
            {sortedInvoices(invoices).map((invoice) => (
              <li key={invoice.id}>
                <span>{invoiceDate(invoice.createdAt)}</span>
                <span className="settings-pill">{invoiceStatus(invoice.status)}</span>
                <strong>{invoiceAmount(invoice.amount, invoice.currency)}</strong>
                {invoice.url ? (
                  <a className="settings-pill billing-invoice" href={invoice.url} target="_blank" rel="noreferrer">
                    PDF
                  </a>
                ) : (
                  <span aria-hidden />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }
  return (
    <section data-billing-state="invoices" className="rounded-[8px] border border-newBorder p-[14px] flex flex-col gap-[8px]">
      <BillingHeading as="h2">Invoices</BillingHeading>
      {invoices.length === 0 ? (
        <p data-billing-state="invoices_empty" className="m-0 text-textItemBlur">No invoices yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-[8px] p-0">
          {sortedInvoices(invoices).map((invoice) => (
            <li key={invoice.id} className="flex flex-wrap items-center gap-[8px]">
              <span>{invoiceDate(invoice.createdAt)}</span>
              <span className="settings-pill">{invoiceStatus(invoice.status)}</span>
              <strong>{invoiceAmount(invoice.amount, invoice.currency)}</strong>
              {invoice.url ? (
                <a className="settings-pill billing-invoice" href={invoice.url} target="_blank" rel="noreferrer">View</a>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function BillingSettings({
  overview,
  busy,
  onPortal,
  onCancel,
  onResume,
  onChangePlan,
}: {
  overview: BillingOverview;
  busy: boolean;
  onPortal: () => void;
  onCancel: (feedback: string) => void;
  onResume: () => void;
  onChangePlan: () => void;
}) {
  const sub = overview.subscription;
  return (
    <section data-billing-state="billing_settings" className="rounded-[8px] border border-newBorder p-[14px] flex flex-col gap-[8px]">
      <BillingHeading as="h1">Billing</BillingHeading>
      <p className="m-0">
        Current plan: {sub.displayName}
        {sub.period ? ` · ${sub.period.toLowerCase()}` : ''} · {sub.status.replace('_', ' ')}
      </p>
      <div className="flex flex-wrap gap-[8px]">
        {!overview.grandfathered && sub.identifier ? (
          <BillingButton kind="primary" disabled={busy} onClick={onPortal}>{busy ? 'Loading…' : 'Manage payment method'}</BillingButton>
        ) : null}
        {!overview.grandfathered && sub.status !== 'none' && sub.status !== 'cancelled' && sub.status !== 'trial_ended' ? (
          <BillingButton disabled={busy} onClick={onChangePlan}>{busy ? 'Loading…' : 'Change plan'}</BillingButton>
        ) : null}
        {sub.status === 'cancel_scheduled' ? (
          <BillingButton kind="primary" disabled={busy} onClick={onResume}>
            <KeepSubscriptionLabel busy={busy} />
          </BillingButton>
        ) : null}
      </div>
      {!overview.grandfathered && sub.status !== 'cancelled' && sub.status !== 'cancel_scheduled' && sub.status !== 'none' && sub.status !== 'trial_ended' ? (
        <BillingButton className="billing-cancel" kind="danger" disabled={busy} onClick={() => onCancel('')}>{busy ? 'Loading…' : 'Cancel subscription'}</BillingButton>
      ) : null}
    </section>
  );
}

export function UpgradeModal({
  open,
  title,
  detail,
  busy,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  detail: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) {
    return null;
  }
  return (
    <div data-billing-state="upgrade_modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[16px]">
      <div className="w-full max-w-[420px] rounded-[8px] border border-newBorder bg-newBgColorInner p-[16px] flex flex-col gap-[10px]">
        <BillingHeading as="h2">{title}</BillingHeading>
        <p className="m-0">{detail}</p>
        <div className="flex gap-[8px]">
          <BillingButton kind="primary" disabled={busy} onClick={onConfirm}>{busy ? 'Loading…' : 'Continue'}</BillingButton>
          <BillingButton disabled={busy} onClick={onClose}>Close</BillingButton>
        </div>
      </div>
    </div>
  );
}

const sortedInvoices = (invoices: BillingOverview['invoices']) =>
  [...invoices].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));

// Payment providers send lowercase states such as succeeded or
// requires_payment_method. Show one short, capitalised word or phrase.
const INVOICE_STATUS: Record<string, string> = {
  succeeded: 'Paid',
  paid: 'Paid',
  processing: 'Processing',
  failed: 'Failed',
  refunded: 'Refunded',
  partially_refunded: 'Partly refunded',
  canceled: 'Canceled',
  cancelled: 'Canceled',
  requires_payment_method: 'Payment needed',
};

const invoiceStatus = (status: string) => {
  const normalized = status.trim().toLowerCase();
  if (INVOICE_STATUS[normalized]) return INVOICE_STATUS[normalized];
  const words = normalized.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const invoiceDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const invoiceAmount = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
};

const PLAN_TILES: { icon: HugeIconName; tile: string; label: string; stalker?: boolean }[] = [
  { icon: 'calendar', tile: 'is-schedule', label: 'Schedule' },
  { icon: 'eye', tile: 'is-stalker', label: 'Stalker', stalker: true },
  { icon: 'link', tile: 'is-link', label: 'Link-in-Bio' },
  { icon: 'sparkles', tile: 'is-cyan', label: 'Agent' },
  { icon: 'media', tile: 'is-warn', label: 'Media' },
  { icon: 'users', tile: 'is-team', label: 'Team' },
];

const USAGE_ROWS: {
  key: keyof BillingOverview['usage'];
  label: string;
  icon: HugeIconName;
  tile: string;
  stalker?: boolean;
}[] = [
  { key: 'channels', label: 'Channels', icon: 'plug', tile: 'is-schedule' },
  { key: 'teamMembers', label: 'Team members', icon: 'users', tile: 'is-team' },
  { key: 'keywords', label: 'Stalker keywords', icon: 'search', tile: 'is-stalker', stalker: true },
  { key: 'stalkerChecks', label: 'Stalker checks', icon: 'eye', tile: 'is-stalker', stalker: true },
  { key: 'webhooks', label: 'Webhooks', icon: 'link', tile: 'is-link' },
  { key: 'posts', label: 'Posts', icon: 'calendar', tile: 'is-schedule' },
];

function usageLine(
  key: keyof BillingOverview['usage'],
  used: number,
  limit: number | null
) {
  // Posts above 10,000 a month and 10,000 webhook endpoints are the
  // "no real limit" values in the plan table.
  if (
    limit == null ||
    (key === 'posts' && limit > 10000) ||
    (key === 'webhooks' && limit >= 10000)
  ) {
    return { text: 'Unlimited', hit: false };
  }
  return {
    text: usagePair(used, limit),
    hit: used >= limit,
  };
}

const ACTION_ROWS: Record<string, { label: string; icon: HugeIconName; tile: string }> = {
  ai_post: { label: 'AI post', icon: 'sparkles', tile: 'is-cyan' },
  x_post: { label: 'X post', icon: 'calendar', tile: 'is-schedule' },
  x_post_with_link: { label: 'X post with link', icon: 'link', tile: 'is-link' },
  ai_image: { label: 'AI image', icon: 'ai-image', tile: 'is-warn' },
  stalker_search: { label: 'Stalker search', icon: 'eye', tile: 'is-stalker' },
};

export function CancelStrip({
  until,
  busy,
  onResume,
}: {
  until: string;
  busy: boolean;
  onResume: () => void;
}) {
  return (
    <section data-billing-state="cancelled" className="settings-section account-bill-card flex flex-wrap items-center justify-between gap-[12px]">
      <p className="account-bill-title m-0 text-[16px]">Access continues until {until}</p>
      <button type="button" className="bg-btnPrimary" disabled={busy} onClick={onResume}>
        <KeepSubscriptionLabel busy={busy} />
      </button>
    </section>
  );
}

export function formatBillingDay(value: unknown) {
  if (typeof value !== 'string') return '';
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return '';
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const planStatusLabel = (status: string) => {
  switch (status) {
    case 'active':
      return 'Active';
    case 'trialing':
      return 'Trial';
    case 'trial_ended':
      return 'Trial ended';
    case 'past_due':
      return 'Past due';
    case 'on_hold':
      return 'On hold';
    case 'cancelled':
      return 'Cancelled';
    case 'cancel_scheduled':
      return 'Cancellation scheduled';
    default:
      return '';
  }
};

function planTiming(sub: BillingOverview['subscription']) {
  const record = sub as BillingOverview['subscription'] & {
    renewsAt?: string | null;
    expiresAt?: string | null;
    renewal?: string | null;
  };
  const status = typeof record.status === 'string' ? record.status : '';
  const expires = status === 'cancel_scheduled' || status === 'cancelled' || status === 'trial_ended';
  const raw = expires
    ? record.expiresAt || record.cancelAt || record.currentPeriodEnd
    : record.renewsAt || record.renewal || record.currentPeriodEnd;
  const day = formatBillingDay(raw);
  return {
    status: planStatusLabel(status),
    when: day ? (expires ? `Expires ${day}` : `Renews ${day}`) : '',
  };
}

export function AccountPlanCard({
  overview,
  busy,
  onPortal,
  onCancel,
  onChangePlan,
}: {
  overview: BillingOverview;
  busy: boolean;
  onPortal: () => void;
  onCancel: (feedback: string) => void;
  onChangePlan: () => void;
}) {
  const { stalkerEnabled } = useVariables();
  const sub = overview.subscription;
  const plan = overview.plans.find((item) => item.tier === sub.tier);
  const yearly = sub.period === 'YEARLY';
  const price = plan ? (yearly ? plan.yearPriceUsd : plan.monthPriceUsd) : null;
  const periodLabel = sub.period === 'YEARLY' ? 'Yearly' : sub.period === 'MONTHLY' ? 'Monthly' : '';
  const canChange =
    !overview.grandfathered &&
    sub.status !== 'none' &&
    sub.status !== 'cancelled' &&
    sub.status !== 'trial_ended';
  const canPay = !overview.grandfathered && !!sub.identifier;
  const canCancel =
    !overview.grandfathered &&
    sub.status !== 'cancelled' &&
    sub.status !== 'cancel_scheduled' &&
    sub.status !== 'none' &&
    sub.status !== 'trial_ended';
  const timing = planTiming(sub);

  return (
    <section data-billing-state="billing_settings" className="settings-section account-bill-card">
      <div className="account-bill-head">
        <h2 className="account-bill-title">{sub.displayName}</h2>
        {periodLabel ? <span className="settings-pill">{periodLabel}</span> : null}
      </div>
      {price != null ? (
        <p className="account-bill-price">
          ${price}
          <span>{yearly ? '/yr' : '/mo'}</span>
        </p>
      ) : null}
      {timing.status || timing.when ? (
        <p className="account-bill-meta">
          {timing.status ? <span className="settings-pill">{timing.status}</span> : null}
          {timing.when ? <span>{timing.when}</span> : null}
        </p>
      ) : null}
      <div className="account-bill-tiles" aria-hidden>
        {PLAN_TILES.filter((item) => !item.stalker || stalkerEnabled).map((item) => (
          <span key={item.label} className={`c8-side-tile ${item.tile}`} title={item.label}>
            <HugeIcon name={item.icon} size={16} />
          </span>
        ))}
      </div>
      <div className="account-bill-actions-list">
        {USAGE_ROWS.filter((item) => !item.stalker || stalkerEnabled).map((item) => {
          const slot = overview.usage[item.key];
          const line = usageLine(item.key, slot.used, slot.limit);
          return (
            <div className="account-bill-row" key={item.key} data-usage={item.key}>
              <span className={`c8-side-tile ${item.tile}`} aria-hidden>
                <HugeIcon name={item.icon} size={15} />
              </span>
              <span>{item.label}</span>
              <strong>{line.text}</strong>
              {line.hit && canChange ? (
                <button
                  type="button"
                  className="account-chip"
                  disabled={busy}
                  onClick={onChangePlan}
                >
                  Change plan
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="account-bill-actions">
        {canChange ? (
          <button type="button" className="bg-btnPrimary" disabled={busy} onClick={onChangePlan}>
            {busy ? 'Loading…' : 'Change plan'}
          </button>
        ) : null}
        {canPay ? (
          <button type="button" className="rounded-full" disabled={busy} onClick={onPortal}>
            {busy ? 'Loading…' : 'Manage payment method'}
          </button>
        ) : null}
      </div>
      {canCancel ? (
        <BillingButton className="billing-cancel" kind="danger" disabled={busy} onClick={() => onCancel('')}>{busy ? 'Loading…' : 'Cancel subscription'}</BillingButton>
      ) : null}
    </section>
  );
}

export function AccountCreditsCard({ overview }: { overview: BillingOverview }) {
  const user = useUser();
  const { total, monthlyAllowance, packRemaining } = overview.credits;
  const capacity = creditCapacity(monthlyAllowance, packRemaining);
  const used = Math.max(0, capacity - total);
  const actions = user?.credits?.actions ?? [];
  const segments = actions.filter((action) => action.credits > 0);
  return (
    <section data-billing-state="credits_meter" className="settings-section account-bill-card">
      <h2 className="account-bill-title">Credits</h2>
      <p className="account-bill-price">
        {total.toLocaleString('en-US')}
        <span>
          left of {capacity.toLocaleString('en-US')} · {used.toLocaleString('en-US')} used
        </span>
        {packRemaining > 0 ? (
          <span>includes {packRemaining.toLocaleString('en-US')} credits from pack</span>
        ) : null}
      </p>
      <div className="account-bill-meter" aria-hidden>
        {capacity > 0
          ? segments.map((action) => {
              const row = ACTION_ROWS[action.key] || {
                label: action.key,
                icon: 'sparkles' as HugeIconName,
                tile: 'is-cyan',
              };
              return (
                <span
                  key={action.key}
                  className={`c8-side-tile ${row.tile}`}
                  style={{ width: `${(action.credits / capacity) * 100}%` }}
                />
              );
            })
          : null}
      </div>
      <div className="account-bill-actions-list">
        {actions.map((action) => {
          const row = ACTION_ROWS[action.key] || {
            label: action.key,
            icon: 'sparkles' as HugeIconName,
            tile: 'is-cyan',
          };
          return (
            <div className="account-bill-row" key={action.key}>
              <span className={`c8-side-tile ${row.tile}`} aria-hidden>
                <HugeIcon name={row.icon} size={15} />
              </span>
              <span>{row.label}</span>
              <strong>{action.credits.toLocaleString('en-US')}</strong>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function KeepSubscriptionLabel({ busy }: { busy: boolean }) {
  return (
    <span className="billing-keep-label">
      <span>{busy ? 'Loading…' : 'Keep subscription'}</span>
      <span className="billing-keep-sizer" aria-hidden="true">
        Keep subscription
      </span>
    </span>
  );
}

export function AccountBillingPlaceholder() {
  return <AccountBillingSkeleton />;
}

const NEW_FREE_PAYWALL_TITLE = 'Subscribe to crea8.one';
const RETURNING_PAYWALL_TITLE = 'Subscribe to keep using crea8.one';

export function paywallHeading(input: {
  status?: BillingOverview['subscription']['status'] | null;
  allowTrial?: boolean;
}) {
  if (input.status) {
    return input.status === 'none' ? NEW_FREE_PAYWALL_TITLE : RETURNING_PAYWALL_TITLE;
  }
  return input.allowTrial ? NEW_FREE_PAYWALL_TITLE : RETURNING_PAYWALL_TITLE;
}

export function Paywall({
  children,
  title = RETURNING_PAYWALL_TITLE,
}: {
  children: ReactNode;
  title?: string;
}) {
  return (
    <section data-billing-state="paywall" className="link-screen billing-paywall flex w-full flex-col items-center gap-[28px] px-[16px] pb-[24px] pt-[36px] c8-tablet:px-[32px] c8-desktop:px-[40px]">
      <h1 className="stk-title m-0 w-full text-center">{title}</h1>
      {children}
    </section>
  );
}

export function LockedFeature({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <div data-billing-state="locked_feature" className="rounded-[8px] border border-newBorder p-[10px]">
      <strong>{title}</strong>
      <p className="m-0 text-textItemBlur">{detail}</p>
      <a href="/account?section=billing">View plans</a>
    </div>
  );
}
